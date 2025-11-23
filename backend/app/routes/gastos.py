"""
Rutas para gestión de gastos operativos.
"""

from flask import Blueprint, request
from datetime import datetime
from app import db
from app.models.gasto import GastoOperativo
from app.utils.decorators import admin_required, empleado_required, get_current_user
from app.utils.responses import success_response, error_response, paginated_response

bp = Blueprint('gastos', __name__, url_prefix='/api/gastos')

@bp.route('', methods=['GET'])
@empleado_required
def listar_gastos():
    """
    Lista todos los gastos con filtros.
    
    Query params:
    - page: número de página
    - per_page: items por página
    - fecha_desde: filtrar desde fecha (YYYY-MM-DD)
    - fecha_hasta: filtrar hasta fecha (YYYY-MM-DD)
    - categoria: filtrar por categoría
    """
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        fecha_desde = request.args.get('fecha_desde', type=str)
        fecha_hasta = request.args.get('fecha_hasta', type=str)
        categoria = request.args.get('categoria', type=str)
        
        query = GastoOperativo.query.filter_by(activo=True)
        
        # Filtros de fecha
        if fecha_desde:
            try:
                fecha_inicio = datetime.strptime(fecha_desde, '%Y-%m-%d')
                query = query.filter(GastoOperativo.fecha_gasto >= fecha_inicio)
            except ValueError:
                return error_response('Formato de fecha_desde inválido', status=400)
        
        if fecha_hasta:
            try:
                fecha_fin = datetime.strptime(fecha_hasta, '%Y-%m-%d')
                fecha_fin = fecha_fin.replace(hour=23, minute=59, second=59)
                query = query.filter(GastoOperativo.fecha_gasto <= fecha_fin)
            except ValueError:
                return error_response('Formato de fecha_hasta inválido', status=400)
        
        # Filtro por categoría
        if categoria:
            query = query.filter_by(categoria=categoria)
        
        # Ordenar por fecha descendente
        query = query.order_by(GastoOperativo.fecha_gasto.desc())
        
        # Paginar
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        gastos = [g.to_dict() for g in pagination.items]
        
        return paginated_response(
            items=gastos,
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} gastos encontrados'
        )
        
    except Exception as e:
        return error_response('Error al listar gastos', error=str(e), status=500)

@bp.route('/<int:id_gasto>', methods=['GET'])
@empleado_required
def obtener_gasto(id_gasto):
    """
    Obtiene un gasto por su ID.
    """
    try:
        gasto = GastoOperativo.query.get(id_gasto)
        
        if not gasto:
            return error_response('Gasto no encontrado', status=404)
        
        return success_response(
            data=gasto.to_dict(),
            message='Gasto encontrado'
        )
        
    except Exception as e:
        return error_response('Error al obtener gasto', error=str(e), status=500)

@bp.route('', methods=['POST'])
@empleado_required
def crear_gasto():
    """
    Crea un nuevo gasto operativo.
    
    Body JSON:
    {
        "concepto": "Pago de luz",
        "categoria": "servicios",
        "monto": 150.00,
        "observaciones": "Factura #12345"
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar datos requeridos
        if not data.get('concepto'):
            return error_response('El concepto es requerido', status=400)
        
        if not data.get('categoria'):
            return error_response('La categoría es requerida', status=400)
        
        if not data.get('monto'):
            return error_response('El monto es requerido', status=400)
        
        # Validar monto
        monto = float(data['monto'])
        if monto <= 0:
            return error_response('El monto debe ser mayor a 0', status=400)
        
        # Validar categoría
        categorias_validas = ['servicios', 'limpieza', 'mantenimiento', 'transporte', 'otros']
        if data['categoria'] not in categorias_validas:
            return error_response(f'Categoría inválida. Use: {", ".join(categorias_validas)}', status=400)
        
        # Generar número de gasto
        numero_gasto = GastoOperativo.generar_numero_gasto()
        
        # Crear gasto
        nuevo_gasto = GastoOperativo(
            numero_gasto=numero_gasto,
            id_usuario=current_user.id_usuario,
            concepto=data['concepto'],
            categoria=data['categoria'],
            monto=monto,
            observaciones=data.get('observaciones'),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nuevo_gasto)
        db.session.commit()
        
        return success_response(
            data=nuevo_gasto.to_dict(),
            message='Gasto registrado exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al registrar gasto', error=str(e), status=500)

@bp.route('/<int:id_gasto>', methods=['PUT'])
@admin_required
def actualizar_gasto(id_gasto):
    """
    Actualiza un gasto existente (solo admin).
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        gasto = GastoOperativo.query.get(id_gasto)
        
        if not gasto:
            return error_response('Gasto no encontrado', status=404)
        
        # Actualizar campos permitidos
        if 'concepto' in data:
            gasto.concepto = data['concepto']
        
        if 'categoria' in data:
            categorias_validas = ['servicios', 'limpieza', 'mantenimiento', 'transporte', 'otros']
            if data['categoria'] not in categorias_validas:
                return error_response(f'Categoría inválida. Use: {", ".join(categorias_validas)}', status=400)
            gasto.categoria = data['categoria']
        
        if 'monto' in data:
            monto = float(data['monto'])
            if monto <= 0:
                return error_response('El monto debe ser mayor a 0', status=400)
            gasto.monto = monto
        
        if 'observaciones' in data:
            gasto.observaciones = data['observaciones']
        
        gasto.fecha_modificacion = datetime.utcnow()
        gasto.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            data=gasto.to_dict(),
            message='Gasto actualizado exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar gasto', error=str(e), status=500)

@bp.route('/<int:id_gasto>', methods=['DELETE'])
@admin_required
def eliminar_gasto(id_gasto):
    """
    Elimina (desactiva) un gasto (solo admin).
    """
    try:
        current_user = get_current_user()
        
        gasto = GastoOperativo.query.get(id_gasto)
        
        if not gasto:
            return error_response('Gasto no encontrado', status=404)
        
        gasto.activo = False
        gasto.fecha_eliminacion = datetime.utcnow()
        gasto.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            message='Gasto eliminado exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al eliminar gasto', error=str(e), status=500)

@bp.route('/dia/<string:fecha>', methods=['GET'])
@empleado_required
def gastos_del_dia(fecha):
    """
    Obtiene todos los gastos de un día específico.
    
    Params:
    - fecha: formato YYYY-MM-DD
    """
    try:
        fecha_obj = datetime.strptime(fecha, '%Y-%m-%d')
        fecha_inicio = fecha_obj.replace(hour=0, minute=0, second=0, microsecond=0)
        fecha_fin = fecha_obj.replace(hour=23, minute=59, second=59, microsecond=999999)
        
        gastos = GastoOperativo.query.filter(
            GastoOperativo.fecha_gasto >= fecha_inicio,
            GastoOperativo.fecha_gasto <= fecha_fin,
            GastoOperativo.activo == True
        ).order_by(GastoOperativo.fecha_gasto).all()
        
        total_gastos = sum(float(g.monto) for g in gastos)
        
        return success_response(
            data={
                'gastos': [g.to_dict() for g in gastos],
                'cantidad': len(gastos),
                'total': total_gastos
            },
            message=f'{len(gastos)} gastos encontrados para el día {fecha}'
        )
        
    except ValueError:
        return error_response('Formato de fecha inválido. Use YYYY-MM-DD', status=400)
    except Exception as e:
        return error_response('Error al obtener gastos', error=str(e), status=500)

@bp.route('/categorias', methods=['GET'])
@empleado_required
def listar_categorias():
    """
    Obtiene la lista de categorías válidas.
    """
    categorias = [
        {'value': 'servicios', 'label': 'Servicios (Luz, Agua, Internet)'},
        {'value': 'limpieza', 'label': 'Limpieza (Jabón, Desinfectante)'},
        {'value': 'mantenimiento', 'label': 'Mantenimiento (Reparaciones)'},
        {'value': 'transporte', 'label': 'Transporte (Gasolina, Bus)'},
        {'value': 'otros', 'label': 'Otros'}
    ]
    
    return success_response(
        data=categorias,
        message='Categorías obtenidas'
    )