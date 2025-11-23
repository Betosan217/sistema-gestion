"""
Rutas para gestión de clientes.
"""

from flask import Blueprint, request
from datetime import datetime
from app import db
from app.models.cliente import Cliente
from app.utils.decorators import admin_required, empleado_required, get_current_user
from app.utils.responses import success_response, error_response, paginated_response

bp = Blueprint('clientes', __name__, url_prefix='/api/clientes')

@bp.route('', methods=['GET'])
@empleado_required
def listar_clientes():
    """Lista todos los clientes con paginación y filtros."""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        buscar = request.args.get('buscar', '', type=str)
        filtro_activo = request.args.get('activo', 'true', type=str)
        
        query = Cliente.query
        
        if buscar:
            query = query.filter(
                (Cliente.nombres.like(f'%{buscar}%')) |
                (Cliente.apellidos.like(f'%{buscar}%')) |
                (Cliente.codigo_cliente.like(f'%{buscar}%')) |
                (Cliente.nit.like(f'%{buscar}%'))
            )
        
        if filtro_activo.lower() == 'true':
            query = query.filter_by(activo=True)
        
        query = query.order_by(Cliente.nombres)
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        return paginated_response(
            items=[c.to_dict() for c in pagination.items],
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} clientes encontrados'
        )
    except Exception as e:
        return error_response('Error al listar clientes', error=str(e), status=500)

@bp.route('/todos', methods=['GET'])
@empleado_required
def listar_todos_clientes():
    """Lista todos los clientes activos sin paginación."""
    try:
        clientes = Cliente.query.filter_by(activo=True).order_by(Cliente.nombres).all()
        return success_response(
            data=[c.to_dict() for c in clientes],
            message=f'{len(clientes)} clientes encontrados'
        )
    except Exception as e:
        return error_response('Error al listar clientes', error=str(e), status=500)

@bp.route('/<int:id_cliente>', methods=['GET'])
@empleado_required
def obtener_cliente(id_cliente):
    """Obtiene un cliente por su ID."""
    try:
        cliente = Cliente.query.get(id_cliente)
        if not cliente:
            return error_response('Cliente no encontrado', status=404)
        return success_response(data=cliente.to_dict(), message='Cliente encontrado')
    except Exception as e:
        return error_response('Error al obtener cliente', error=str(e), status=500)

@bp.route('', methods=['POST'])
@empleado_required
def crear_cliente():
    """
    Crea un nuevo cliente.
    Body: {nombres, apellidos, nit?, dpi?, telefono?, email?, direccion?}
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        if not data.get('nombres') or not data.get('apellidos'):
            return error_response('Nombres y apellidos son requeridos', status=400)
        
        codigo = Cliente.generar_codigo()
        
        nuevo_cliente = Cliente(
            codigo_cliente=codigo,
            nombres=data['nombres'],
            apellidos=data['apellidos'],
            nit=data.get('nit'),
            dpi=data.get('dpi'),
            telefono=data.get('telefono'),
            email=data.get('email'),
            direccion=data.get('direccion'),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nuevo_cliente)
        db.session.commit()
        
        return success_response(
            data=nuevo_cliente.to_dict(),
            message='Cliente creado exitosamente',
            status=201
        )
    except Exception as e:
        db.session.rollback()
        return error_response('Error al crear cliente', error=str(e), status=500)

@bp.route('/<int:id_cliente>', methods=['PUT'])
@empleado_required
def actualizar_cliente(id_cliente):
    """Actualiza un cliente existente."""
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        cliente = Cliente.query.get(id_cliente)
        if not cliente:
            return error_response('Cliente no encontrado', status=404)
        
        if 'nombres' in data:
            cliente.nombres = data['nombres']
        if 'apellidos' in data:
            cliente.apellidos = data['apellidos']
        if 'nit' in data:
            cliente.nit = data['nit']
        if 'dpi' in data:
            cliente.dpi = data['dpi']
        if 'telefono' in data:
            cliente.telefono = data['telefono']
        if 'email' in data:
            cliente.email = data['email']
        if 'direccion' in data:
            cliente.direccion = data['direccion']
        
        cliente.fecha_modificacion = datetime.utcnow()
        cliente.usuario_modificacion = current_user.nombre_usuario
        db.session.commit()
        
        return success_response(
            data=cliente.to_dict(),
            message='Cliente actualizado exitosamente'
        )
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar cliente', error=str(e), status=500)

@bp.route('/<int:id_cliente>', methods=['DELETE'])
@admin_required
def eliminar_cliente(id_cliente):
    """Elimina (desactiva) un cliente."""
    try:
        current_user = get_current_user()
        cliente = Cliente.query.get(id_cliente)
        
        if not cliente:
            return error_response('Cliente no encontrado', status=404)
        
        cliente.activo = False
        cliente.fecha_eliminacion = datetime.utcnow()
        cliente.usuario_modificacion = current_user.nombre_usuario
        db.session.commit()
        
        return success_response(message='Cliente eliminado exitosamente')
    except Exception as e:
        db.session.rollback()
        return error_response('Error al eliminar cliente', error=str(e), status=500)