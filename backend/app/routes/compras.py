"""
Rutas para gestión de compras a proveedores.
Incluye registro de compras con detalles y actualización automática de inventario.
"""

from flask import Blueprint, request
from datetime import datetime
from app import db
from app.models.compra import Compra, DetalleCompra
from app.models.proveedor import Proveedor
from app.models.producto import Producto, ProductoVariante, ProductoLote
from app.utils.decorators import admin_required, empleado_required, get_current_user
from app.utils.responses import success_response, error_response, paginated_response

bp = Blueprint('compras', __name__, url_prefix='/api/compras')

@bp.route('', methods=['GET'])
@empleado_required
def listar_compras():
    """
    Lista todas las compras con filtros.
    
    Query params:
    - page: número de página
    - per_page: items por página
    - fecha_desde: filtrar desde fecha (YYYY-MM-DD)
    - fecha_hasta: filtrar hasta fecha (YYYY-MM-DD)
    - id_proveedor: filtrar por proveedor
    """
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        fecha_desde = request.args.get('fecha_desde', type=str)
        fecha_hasta = request.args.get('fecha_hasta', type=str)
        id_proveedor = request.args.get('id_proveedor', type=int)
        
        query = Compra.query.filter_by(activo=True)
        
        # Filtros de fecha
        if fecha_desde:
            try:
                fecha_inicio = datetime.strptime(fecha_desde, '%Y-%m-%d')
                query = query.filter(Compra.fecha_compra >= fecha_inicio)
            except ValueError:
                return error_response('Formato de fecha_desde inválido', status=400)
        
        if fecha_hasta:
            try:
                fecha_fin = datetime.strptime(fecha_hasta, '%Y-%m-%d')
                # Agregar 23:59:59 para incluir todo el día
                fecha_fin = fecha_fin.replace(hour=23, minute=59, second=59)
                query = query.filter(Compra.fecha_compra <= fecha_fin)
            except ValueError:
                return error_response('Formato de fecha_hasta inválido', status=400)
        
        # Filtro por proveedor
        if id_proveedor:
            query = query.filter_by(id_proveedor=id_proveedor)
        
        # Ordenar por fecha descendente (más recientes primero)
        query = query.order_by(Compra.fecha_compra.desc())
        
        # Paginar
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        compras = [c.to_dict(include_detalles=False) for c in pagination.items]
        
        return paginated_response(
            items=compras,
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} compras encontradas'
        )
        
    except Exception as e:
        return error_response('Error al listar compras', error=str(e), status=500)

@bp.route('/<int:id_compra>', methods=['GET'])
@empleado_required
def obtener_compra(id_compra):
    """
    Obtiene una compra por su ID con todos sus detalles.
    """
    try:
        compra = Compra.query.get(id_compra)
        
        if not compra:
            return error_response('Compra no encontrada', status=404)
        
        return success_response(
            data=compra.to_dict(include_detalles=True),
            message='Compra encontrada'
        )
        
    except Exception as e:
        return error_response('Error al obtener compra', error=str(e), status=500)

@bp.route('', methods=['POST'])
@empleado_required
def crear_compra():
    """
    Crea una nueva compra con sus detalles.
    Actualiza automáticamente el inventario y crea lotes si es necesario.
    
    Body JSON:
    {
        "id_proveedor": 1,
        "observaciones": "Compra mensual",
        "detalles": [
            {
                "id_producto": 1,
                "id_variante": null,
                "cantidad": 50,
                "precio_unitario": 5.00,
                "lote": {
                    "fecha_fabricacion": "2024-01-15",
                    "fecha_vencimiento": "2025-01-15"
                }
            }
        ]
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar datos requeridos
        if not data.get('id_proveedor'):
            return error_response('El proveedor es requerido', status=400)
        
        if not data.get('detalles') or len(data['detalles']) == 0:
            return error_response('Debe agregar al menos un producto', status=400)
        
        # Validar proveedor
        proveedor = Proveedor.query.get(data['id_proveedor'])
        if not proveedor or not proveedor.activo:
            return error_response('Proveedor no válido', status=400)
        
        # Generar número de compra
        numero_compra = Compra.generar_numero_compra()
        
        # Calcular total
        total_compra = 0
        detalles_validados = []
        
        for detalle in data['detalles']:
            # Validar producto
            if not detalle.get('id_producto') or not detalle.get('cantidad') or not detalle.get('precio_unitario'):
                return error_response('Datos incompletos en los detalles', status=400)
            
            producto = Producto.query.get(detalle['id_producto'])
            if not producto or not producto.activo:
                return error_response(f'Producto con ID {detalle["id_producto"]} no válido', status=400)
            
            # Validar variante si aplica
            id_variante = detalle.get('id_variante')
            if producto.tiene_variantes:
                if not id_variante:
                    return error_response(f'El producto {producto.nombre_producto} requiere especificar una variante', status=400)
                
                variante = ProductoVariante.query.get(id_variante)
                if not variante or variante.id_producto != producto.id_producto:
                    return error_response(f'Variante no válida para el producto {producto.nombre_producto}', status=400)
            
            # Validar cantidad y precio
            cantidad = int(detalle['cantidad'])
            precio_unitario = float(detalle['precio_unitario'])
            
            if cantidad <= 0:
                return error_response('La cantidad debe ser mayor a 0', status=400)
            
            if precio_unitario < 0:
                return error_response('El precio no puede ser negativo', status=400)
            
            subtotal = cantidad * precio_unitario
            total_compra += subtotal
            
            # Validar lote si el producto lo requiere
            info_lote = None
            if producto.requiere_lote:
                if not detalle.get('lote'):
                    return error_response(f'El producto {producto.nombre_producto} requiere información de lote', status=400)
                
                lote_data = detalle['lote']
                
                # Validar fecha de vencimiento si el producto la requiere
                if producto.requiere_vencimiento:
                    if not lote_data.get('fecha_vencimiento'):
                        return error_response(f'El producto {producto.nombre_producto} requiere fecha de vencimiento', status=400)
                    
                    try:
                        fecha_vencimiento = datetime.strptime(lote_data['fecha_vencimiento'], '%Y-%m-%d').date()
                        if fecha_vencimiento <= datetime.now().date():
                            return error_response('La fecha de vencimiento debe ser futura', status=400)
                    except ValueError:
                        return error_response('Formato de fecha de vencimiento inválido', status=400)
                else:
                    fecha_vencimiento = None
                
                # Validar fecha de fabricación
                fecha_fabricacion = None
                if lote_data.get('fecha_fabricacion'):
                    try:
                        fecha_fabricacion = datetime.strptime(lote_data['fecha_fabricacion'], '%Y-%m-%d').date()
                    except ValueError:
                        return error_response('Formato de fecha de fabricación inválido', status=400)
                
                info_lote = {
                    'fecha_fabricacion': fecha_fabricacion,
                    'fecha_vencimiento': fecha_vencimiento
                }
            
            detalles_validados.append({
                'producto': producto,
                'id_variante': id_variante,
                'cantidad': cantidad,
                'precio_unitario': precio_unitario,
                'subtotal': subtotal,
                'info_lote': info_lote
            })
        
        # Crear la compra
        nueva_compra = Compra(
            numero_compra=numero_compra,
            id_proveedor=data['id_proveedor'],
            id_usuario=current_user.id_usuario,
            total_compra=total_compra,
            observaciones=data.get('observaciones'),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nueva_compra)
        db.session.flush()  # Para obtener el id_compra
        
        # Crear detalles de compra y actualizar inventario
        for detalle in detalles_validados:
            producto = detalle['producto']
            id_variante = detalle['id_variante']
            cantidad = detalle['cantidad']
            
            # Crear lote si es necesario
            id_lote = None
            if producto.requiere_lote and detalle['info_lote']:
                numero_lote = ProductoLote.generar_numero_lote(producto.id_producto)
                
                nuevo_lote = ProductoLote(
                    id_producto=producto.id_producto,
                    id_variante=id_variante,
                    numero_lote=numero_lote,
                    fecha_fabricacion=detalle['info_lote']['fecha_fabricacion'],
                    fecha_vencimiento=detalle['info_lote']['fecha_vencimiento'],
                    cantidad_inicial=cantidad,
                    cantidad_actual=cantidad,
                    usuario_creacion=current_user.nombre_usuario
                )
                
                db.session.add(nuevo_lote)
                db.session.flush()
                id_lote = nuevo_lote.id_lote
            
            # Crear detalle de compra
            detalle_compra = DetalleCompra(
                id_compra=nueva_compra.id_compra,
                id_producto=producto.id_producto,
                id_variante=id_variante,
                id_lote=id_lote,
                cantidad=cantidad,
                precio_unitario=detalle['precio_unitario'],
                subtotal=detalle['subtotal'],
                usuario_creacion=current_user.nombre_usuario
            )
            
            db.session.add(detalle_compra)
            
            # Actualizar stock
            if id_variante:
                variante = ProductoVariante.query.get(id_variante)
                variante.stock_actual += cantidad
            else:
                producto.stock_actual += cantidad
        
        db.session.commit()
        
        return success_response(
            data=nueva_compra.to_dict(include_detalles=True),
            message='Compra registrada exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al registrar compra', error=str(e), status=500)

@bp.route('/<int:id_compra>', methods=['PUT'])
@admin_required
def actualizar_compra(id_compra):
    """
    Actualiza observaciones de una compra.
    No permite modificar productos ni cantidades (por auditoría).
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        compra = Compra.query.get(id_compra)
        
        if not compra:
            return error_response('Compra no encontrada', status=404)
        
        # Solo permitir actualizar observaciones
        if 'observaciones' in data:
            compra.observaciones = data['observaciones']
        
        compra.fecha_modificacion = datetime.utcnow()
        compra.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            data=compra.to_dict(include_detalles=True),
            message='Compra actualizada exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar compra', error=str(e), status=500)

@bp.route('/<int:id_compra>', methods=['DELETE'])
@admin_required
def anular_compra(id_compra):
    """
    Anula una compra (eliminación lógica).
    NO revierte el inventario por auditoría.
    """
    try:
        current_user = get_current_user()
        
        compra = Compra.query.get(id_compra)
        
        if not compra:
            return error_response('Compra no encontrada', status=404)
        
        # Verificar que no sea muy antigua (opcional, por seguridad)
        dias_antiguedad = (datetime.utcnow() - compra.fecha_compra).days
        if dias_antiguedad > 30:
            return error_response('No se puede anular una compra de más de 30 días', status=400)
        
        compra.activo = False
        compra.fecha_eliminacion = datetime.utcnow()
        compra.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            message='Compra anulada exitosamente. NOTA: El inventario NO fue revertido por auditoría'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al anular compra', error=str(e), status=500)

@bp.route('/estadisticas', methods=['GET'])
@empleado_required
def estadisticas_compras():
    """
    Obtiene estadísticas de compras.
    
    Query params:
    - fecha_desde: filtrar desde fecha
    - fecha_hasta: filtrar hasta fecha
    """
    try:
        fecha_desde = request.args.get('fecha_desde', type=str)
        fecha_hasta = request.args.get('fecha_hasta', type=str)
        
        query = Compra.query.filter_by(activo=True)
        
        if fecha_desde:
            fecha_inicio = datetime.strptime(fecha_desde, '%Y-%m-%d')
            query = query.filter(Compra.fecha_compra >= fecha_inicio)
        
        if fecha_hasta:
            fecha_fin = datetime.strptime(fecha_hasta, '%Y-%m-%d')
            fecha_fin = fecha_fin.replace(hour=23, minute=59, second=59)
            query = query.filter(Compra.fecha_compra <= fecha_fin)
        
        compras = query.all()
        
        # Calcular estadísticas
        total_compras = len(compras)
        monto_total = sum(float(c.total_compra) for c in compras)
        
        # Agrupar por proveedor
        proveedores_stats = {}
        for compra in compras:
            if compra.id_proveedor not in proveedores_stats:
                proveedores_stats[compra.id_proveedor] = {
                    'proveedor': compra.proveedor.nombre_empresa,
                    'cantidad_compras': 0,
                    'monto_total': 0
                }
            proveedores_stats[compra.id_proveedor]['cantidad_compras'] += 1
            proveedores_stats[compra.id_proveedor]['monto_total'] += float(compra.total_compra)
        
        return success_response(
            data={
                'total_compras': total_compras,
                'monto_total': monto_total,
                'promedio_compra': monto_total / total_compras if total_compras > 0 else 0,
                'por_proveedor': list(proveedores_stats.values())
            },
            message='Estadísticas calculadas'
        )
        
    except Exception as e:
        return error_response('Error al calcular estadísticas', error=str(e), status=500)