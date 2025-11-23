"""
Rutas para gestión de proveedores.
"""

from flask import Blueprint, request
from datetime import datetime
from app import db
from app.models.proveedor import Proveedor
from app.utils.decorators import admin_required, empleado_required, get_current_user
from app.utils.responses import success_response, error_response, paginated_response

bp = Blueprint('proveedores', __name__, url_prefix='/api/proveedores')

@bp.route('', methods=['GET'])
@empleado_required
def listar_proveedores():
    """Lista todos los proveedores con paginación."""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        buscar = request.args.get('buscar', '', type=str)
        filtro_activo = request.args.get('activo', 'true', type=str)
        
        query = Proveedor.query
        
        if buscar:
            query = query.filter(
                (Proveedor.nombre_empresa.like(f'%{buscar}%')) |
                (Proveedor.codigo_proveedor.like(f'%{buscar}%')) |
                (Proveedor.nit.like(f'%{buscar}%'))
            )
        
        if filtro_activo.lower() == 'true':
            query = query.filter_by(activo=True)
        
        query = query.order_by(Proveedor.nombre_empresa)
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        return paginated_response(
            items=[p.to_dict() for p in pagination.items],
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} proveedores encontrados'
        )
    except Exception as e:
        return error_response('Error al listar proveedores', error=str(e), status=500)

@bp.route('/todos', methods=['GET'])
@empleado_required
def listar_todos_proveedores():
    """Lista todos los proveedores activos sin paginación."""
    try:
        proveedores = Proveedor.query.filter_by(activo=True).order_by(Proveedor.nombre_empresa).all()
        return success_response(
            data=[p.to_dict() for p in proveedores],
            message=f'{len(proveedores)} proveedores encontrados'
        )
    except Exception as e:
        return error_response('Error al listar proveedores', error=str(e), status=500)

@bp.route('/<int:id_proveedor>', methods=['GET'])
@empleado_required
def obtener_proveedor(id_proveedor):
    """Obtiene un proveedor por su ID."""
    try:
        proveedor = Proveedor.query.get(id_proveedor)
        if not proveedor:
            return error_response('Proveedor no encontrado', status=404)
        return success_response(data=proveedor.to_dict(), message='Proveedor encontrado')
    except Exception as e:
        return error_response('Error al obtener proveedor', error=str(e), status=500)

@bp.route('', methods=['POST'])
@admin_required
def crear_proveedor():
    """
    Crea un nuevo proveedor.
    Body: {nombre_empresa, nombre_contacto?, nit?, telefono?, email?, direccion?}
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        if not data.get('nombre_empresa'):
            return error_response('El nombre de la empresa es requerido', status=400)
        
        codigo = Proveedor.generar_codigo()
        
        nuevo_proveedor = Proveedor(
            codigo_proveedor=codigo,
            nombre_empresa=data['nombre_empresa'],
            nombre_contacto=data.get('nombre_contacto'),
            nit=data.get('nit'),
            telefono=data.get('telefono'),
            email=data.get('email'),
            direccion=data.get('direccion'),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nuevo_proveedor)
        db.session.commit()
        
        return success_response(
            data=nuevo_proveedor.to_dict(),
            message='Proveedor creado exitosamente',
            status=201
        )
    except Exception as e:
        db.session.rollback()
        return error_response('Error al crear proveedor', error=str(e), status=500)

@bp.route('/<int:id_proveedor>', methods=['PUT'])
@admin_required
def actualizar_proveedor(id_proveedor):
    """Actualiza un proveedor existente."""
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        proveedor = Proveedor.query.get(id_proveedor)
        if not proveedor:
            return error_response('Proveedor no encontrado', status=404)
        
        if 'nombre_empresa' in data:
            proveedor.nombre_empresa = data['nombre_empresa']
        if 'nombre_contacto' in data:
            proveedor.nombre_contacto = data['nombre_contacto']
        if 'nit' in data:
            proveedor.nit = data['nit']
        if 'telefono' in data:
            proveedor.telefono = data['telefono']
        if 'email' in data:
            proveedor.email = data['email']
        if 'direccion' in data:
            proveedor.direccion = data['direccion']
        
        proveedor.fecha_modificacion = datetime.utcnow()
        proveedor.usuario_modificacion = current_user.nombre_usuario
        db.session.commit()
        
        return success_response(
            data=proveedor.to_dict(),
            message='Proveedor actualizado exitosamente'
        )
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar proveedor', error=str(e), status=500)

@bp.route('/<int:id_proveedor>', methods=['DELETE'])
@admin_required
def eliminar_proveedor(id_proveedor):
    """Elimina (desactiva) un proveedor."""
    try:
        current_user = get_current_user()
        proveedor = Proveedor.query.get(id_proveedor)
        
        if not proveedor:
            return error_response('Proveedor no encontrado', status=404)
        
        proveedor.activo = False
        proveedor.fecha_eliminacion = datetime.utcnow()
        proveedor.usuario_modificacion = current_user.nombre_usuario
        db.session.commit()
        
        return success_response(message='Proveedor eliminado exitosamente')
    except Exception as e:
        db.session.rollback()
        return error_response('Error al eliminar proveedor', error=str(e), status=500)