"""
Rutas para gestión de empleados.
"""

from flask import Blueprint, request
from datetime import datetime
from app import db
from app.models.empleado import Empleado
from app.models.usuario import Usuario
from app.utils.decorators import admin_required, get_current_user
from app.utils.responses import success_response, error_response, paginated_response

bp = Blueprint('empleados', __name__, url_prefix='/api/empleados')

@bp.route('', methods=['GET'])
@admin_required
def listar_empleados():
    """Lista todos los empleados."""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        buscar = request.args.get('buscar', '', type=str)
        filtro_activo = request.args.get('activo', 'true', type=str)
        
        query = Empleado.query
        
        if buscar:
            query = query.filter(
                (Empleado.nombres.like(f'%{buscar}%')) |
                (Empleado.apellidos.like(f'%{buscar}%')) |
                (Empleado.codigo_empleado.like(f'%{buscar}%')) |
                (Empleado.dpi.like(f'%{buscar}%'))
            )
        
        if filtro_activo.lower() == 'true':
            query = query.filter_by(activo=True)
        
        query = query.order_by(Empleado.nombres)
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        # Solo admin puede ver salarios
        incluir_salario = True
        
        return paginated_response(
            items=[e.to_dict(include_salario=incluir_salario) for e in pagination.items],
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} empleados encontrados'
        )
    except Exception as e:
        return error_response('Error al listar empleados', error=str(e), status=500)

@bp.route('/<int:id_empleado>', methods=['GET'])
@admin_required
def obtener_empleado(id_empleado):
    """Obtiene un empleado por su ID."""
    try:
        empleado = Empleado.query.get(id_empleado)
        if not empleado:
            return error_response('Empleado no encontrado', status=404)
        return success_response(
            data=empleado.to_dict(include_salario=True),
            message='Empleado encontrado'
        )
    except Exception as e:
        return error_response('Error al obtener empleado', error=str(e), status=500)

@bp.route('', methods=['POST'])
@admin_required
def crear_empleado():
    """
    Crea un nuevo empleado.
    Body: {nombres, apellidos, dpi, telefono?, email?, direccion?, puesto?, salario?, fecha_contratacion?}
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        campos_requeridos = ['nombres', 'apellidos', 'dpi']
        for campo in campos_requeridos:
            if not data.get(campo):
                return error_response(f'El campo {campo} es requerido', status=400)
        
        # Verificar DPI único
        if Empleado.query.filter_by(dpi=data['dpi']).first():
            return error_response('Ya existe un empleado con ese DPI', status=400)
        
        codigo = Empleado.generar_codigo()
        
        # Convertir fecha si viene
        fecha_contratacion = None
        if data.get('fecha_contratacion'):
            try:
                fecha_contratacion = datetime.strptime(data['fecha_contratacion'], '%Y-%m-%d').date()
            except ValueError:
                return error_response('Formato de fecha inválido', status=400)
        
        nuevo_empleado = Empleado(
            codigo_empleado=codigo,
            nombres=data['nombres'],
            apellidos=data['apellidos'],
            dpi=data['dpi'],
            telefono=data.get('telefono'),
            email=data.get('email'),
            direccion=data.get('direccion'),
            puesto=data.get('puesto'),
            salario=data.get('salario'),
            fecha_contratacion=fecha_contratacion,
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nuevo_empleado)
        db.session.commit()
        
        return success_response(
            data=nuevo_empleado.to_dict(include_salario=True),
            message='Empleado creado exitosamente',
            status=201
        )
    except Exception as e:
        db.session.rollback()
        return error_response('Error al crear empleado', error=str(e), status=500)

@bp.route('/<int:id_empleado>', methods=['PUT'])
@admin_required
def actualizar_empleado(id_empleado):
    """Actualiza un empleado existente."""
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        empleado = Empleado.query.get(id_empleado)
        if not empleado:
            return error_response('Empleado no encontrado', status=404)
        
        if 'nombres' in data:
            empleado.nombres = data['nombres']
        if 'apellidos' in data:
            empleado.apellidos = data['apellidos']
        if 'dpi' in data:
            # Verificar que no exista otro empleado con ese DPI
            otro = Empleado.query.filter(
                Empleado.dpi == data['dpi'],
                Empleado.id_empleado != id_empleado
            ).first()
            if otro:
                return error_response('Ya existe otro empleado con ese DPI', status=400)
            empleado.dpi = data['dpi']
        if 'telefono' in data:
            empleado.telefono = data['telefono']
        if 'email' in data:
            empleado.email = data['email']
        if 'direccion' in data:
            empleado.direccion = data['direccion']
        if 'puesto' in data:
            empleado.puesto = data['puesto']
        if 'salario' in data:
            empleado.salario = data['salario']
        if 'fecha_contratacion' in data:
            try:
                empleado.fecha_contratacion = datetime.strptime(data['fecha_contratacion'], '%Y-%m-%d').date()
            except ValueError:
                return error_response('Formato de fecha inválido', status=400)
        
        empleado.fecha_modificacion = datetime.utcnow()
        empleado.usuario_modificacion = current_user.nombre_usuario
        db.session.commit()
        
        return success_response(
            data=empleado.to_dict(include_salario=True),
            message='Empleado actualizado exitosamente'
        )
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar empleado', error=str(e), status=500)

@bp.route('/<int:id_empleado>', methods=['DELETE'])
@admin_required
def eliminar_empleado(id_empleado):
    """Elimina (desactiva) un empleado."""
    try:
        current_user = get_current_user()
        empleado = Empleado.query.get(id_empleado)
        
        if not empleado:
            return error_response('Empleado no encontrado', status=404)
        
        # Si tiene usuario asociado, también desactivarlo
        if empleado.id_usuario:
            usuario = Usuario.query.get(empleado.id_usuario)
            if usuario:
                usuario.activo = False
        
        empleado.activo = False
        empleado.fecha_eliminacion = datetime.utcnow()
        empleado.usuario_modificacion = current_user.nombre_usuario
        db.session.commit()
        
        return success_response(message='Empleado eliminado exitosamente')
    except Exception as e:
        db.session.rollback()
        return error_response('Error al eliminar empleado', error=str(e), status=500)