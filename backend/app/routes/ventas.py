"""
Rutas para gestión de ventas y devoluciones.
Incluye métodos de pago y control de inventario FIFO.
"""

from flask import Blueprint, request
from datetime import datetime
from sqlalchemy import and_
from app import db
from app.models.venta import Venta, DetalleVenta, Devolucion, DetalleDevolucion
from app.models.cliente import Cliente
from app.models.producto import Producto, ProductoVariante, ProductoLote
from app.utils.decorators import admin_required, empleado_required, get_current_user
from app.utils.responses import success_response, error_response, paginated_response
from app.models.caja import CierreCaja

bp = Blueprint('ventas', __name__, url_prefix='/api/ventas')

@bp.route('', methods=['GET'])
@empleado_required
def listar_ventas():
    """
    Lista todas las ventas con filtros.
    
    Query params:
    - page: número de página
    - per_page: items por página
    - fecha_desde: filtrar desde fecha (YYYY-MM-DD)
    - fecha_hasta: filtrar hasta fecha (YYYY-MM-DD)
    - id_cliente: filtrar por cliente
    - metodo_pago: filtrar por método de pago
    """
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        fecha_desde = request.args.get('fecha_desde', type=str)
        fecha_hasta = request.args.get('fecha_hasta', type=str)
        id_cliente = request.args.get('id_cliente', type=int)
        metodo_pago = request.args.get('metodo_pago', type=str)
        
        query = Venta.query.filter_by(activo=True)
        
        # Filtros de fecha
        if fecha_desde:
            try:
                fecha_inicio = datetime.strptime(fecha_desde, '%Y-%m-%d')
                query = query.filter(Venta.fecha_venta >= fecha_inicio)
            except ValueError:
                return error_response('Formato de fecha_desde inválido', status=400)
        
        if fecha_hasta:
            try:
                fecha_fin = datetime.strptime(fecha_hasta, '%Y-%m-%d')
                fecha_fin = fecha_fin.replace(hour=23, minute=59, second=59)
                query = query.filter(Venta.fecha_venta <= fecha_fin)
            except ValueError:
                return error_response('Formato de fecha_hasta inválido', status=400)
        
        # Filtro por cliente
        if id_cliente:
            query = query.filter_by(id_cliente=id_cliente)
        
        # Filtro por método de pago
        if metodo_pago:
            query = query.filter_by(metodo_pago=metodo_pago)
        
        # Ordenar por fecha descendente
        query = query.order_by(Venta.fecha_venta.desc())
        
        # Paginar
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        ventas = [v.to_dict(include_detalles=False) for v in pagination.items]
        
        return paginated_response(
            items=ventas,
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} ventas encontradas'
        )
        
    except Exception as e:
        return error_response('Error al listar ventas', error=str(e), status=500)

@bp.route('/<int:id_venta>', methods=['GET'])
@empleado_required
def obtener_venta(id_venta):
    """
    Obtiene una venta por su ID con todos sus detalles.
    """
    try:
        venta = Venta.query.get(id_venta)
        
        if not venta:
            return error_response('Venta no encontrada', status=404)
        
        return success_response(
            data=venta.to_dict(include_detalles=True),
            message='Venta encontrada'
        )
        
    except Exception as e:
        return error_response('Error al obtener venta', error=str(e), status=500)

@bp.route('', methods=['POST'])
@empleado_required
def crear_venta():
    """
    Crea una nueva venta con sus detalles.
    Descuenta automáticamente del inventario usando FIFO para lotes.
    
    Body JSON:
    {
        "id_cliente": 1,  // opcional
        "metodo_pago": "efectivo",  // efectivo, tarjeta, transferencia
        "referencia_pago": "AUTH-123456",  // para tarjeta/transferencia
        "observaciones": "Venta contado",
        "detalles": [
            {
                "id_producto": 1,
                "id_variante": null,
                "cantidad": 5,
                "precio_unitario": 8.00,
                "descuento": 0
            }
        ]
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        hoy_inicio = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        
        caja_abierta = CierreCaja.query.filter(
            and_(
                CierreCaja.fecha_apertura >= hoy_inicio,
                CierreCaja.activo == True,
                CierreCaja.fecha_cierre == None
            )
        ).first()
        
        if not caja_abierta:
            return error_response(
                'No hay caja abierta. Debe abrir la caja antes de registrar ventas',
                status=400)
        # Validar método de pago
        metodos_validos = ['efectivo', 'tarjeta', 'transferencia']
        if not data.get('metodo_pago') or data['metodo_pago'] not in metodos_validos:
            return error_response(f'Método de pago debe ser uno de: {", ".join(metodos_validos)}', status=400)
        
        # Validar referencia para pagos no efectivo
        if data['metodo_pago'] in ['tarjeta', 'transferencia']:
            if not data.get('referencia_pago'):
                return error_response(f'Se requiere número de {"autorización" if data["metodo_pago"] == "tarjeta" else "transacción"}', status=400)
        
        # Validar cliente si se proporciona
        if data.get('id_cliente'):
            cliente = Cliente.query.get(data['id_cliente'])
            if not cliente or not cliente.activo:
                return error_response('Cliente no válido', status=400)
        
        # Validar detalles
        if not data.get('detalles') or len(data['detalles']) == 0:
            return error_response('Debe agregar al menos un producto', status=400)
        
        # Calcular total y validar stock
        subtotal = 0
        total_descuento = 0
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
            variante = None
            if producto.tiene_variantes:
                if not id_variante:
                    return error_response(f'El producto {producto.nombre_producto} requiere especificar una variante', status=400)
                
                variante = ProductoVariante.query.get(id_variante)
                if not variante or variante.id_producto != producto.id_producto:
                    return error_response(f'Variante no válida para el producto {producto.nombre_producto}', status=400)
            
            # Validar cantidad
            cantidad = int(detalle['cantidad'])
            if cantidad <= 0:
                return error_response('La cantidad debe ser mayor a 0', status=400)
            
            # Verificar stock disponible
            stock_disponible = variante.stock_actual if variante else producto.stock_actual
            if cantidad > stock_disponible:
                nombre = f"{producto.nombre_producto} ({variante.nombre_variante})" if variante else producto.nombre_producto
                return error_response(f'Stock insuficiente para {nombre}. Disponible: {stock_disponible}', status=400)
            
            # Validar precio
            precio_unitario = float(detalle['precio_unitario'])
            if precio_unitario < 0:
                return error_response('El precio no puede ser negativo', status=400)
            
            # Calcular descuento
            descuento = float(detalle.get('descuento', 0))
            if descuento < 0:
                return error_response('El descuento no puede ser negativo', status=400)
            
            subtotal_item = (cantidad * precio_unitario) - descuento
            if subtotal_item < 0:
                return error_response('El descuento no puede ser mayor al subtotal', status=400)
            
            subtotal += subtotal_item
            total_descuento += descuento
            
            # Obtener lotes disponibles si el producto los requiere (FIFO)
            lotes_usar = []
            if producto.requiere_lote:
                cantidad_restante = cantidad
                
                query_lotes = ProductoLote.query.filter(
                    ProductoLote.id_producto == producto.id_producto,
                    ProductoLote.cantidad_actual > 0,
                    ProductoLote.activo == True
                )
                
                if variante:
                    query_lotes = query_lotes.filter_by(id_variante=variante.id_variante)
                
                # FIFO: ordenar por fecha de vencimiento (los que vencen primero salen primero)
                lotes_disponibles = query_lotes.order_by(
                    ProductoLote.fecha_vencimiento.asc().nullslast()
                ).all()
                
                for lote in lotes_disponibles:
                    if cantidad_restante <= 0:
                        break
                    
                    cantidad_del_lote = min(cantidad_restante, lote.cantidad_actual)
                    lotes_usar.append({
                        'lote': lote,
                        'cantidad': cantidad_del_lote
                    })
                    cantidad_restante -= cantidad_del_lote
                
                if cantidad_restante > 0:
                    return error_response(
                        f'No hay suficientes lotes disponibles para {producto.nombre_producto}',
                        status=400
                    )
            
            detalles_validados.append({
                'producto': producto,
                'variante': variante,
                'id_variante': id_variante,
                'cantidad': cantidad,
                'precio_unitario': precio_unitario,
                'descuento': descuento,
                'subtotal': subtotal_item,
                'lotes_usar': lotes_usar
            })
        
        # Generar número de venta
        numero_venta = Venta.generar_numero_venta()
        
        # Crear la venta
        nueva_venta = Venta(
            numero_venta=numero_venta,
            id_cliente=data.get('id_cliente'),
            id_usuario=current_user.id_usuario,
            subtotal=subtotal + total_descuento,
            descuento=total_descuento,
            total_venta=subtotal,
            metodo_pago=data['metodo_pago'],
            referencia_pago=data.get('referencia_pago'),
            observaciones=data.get('observaciones'),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nueva_venta)
        db.session.flush()
        
        # Crear detalles y actualizar inventario
        for detalle in detalles_validados:
            producto = detalle['producto']
            variante = detalle['variante']
            cantidad = detalle['cantidad']
            
            # Si usa lotes, crear un detalle por cada lote
            if detalle['lotes_usar']:
                for lote_info in detalle['lotes_usar']:
                    lote = lote_info['lote']
                    cantidad_lote = lote_info['cantidad']
                    
                    # Calcular subtotal proporcional
                    subtotal_proporcional = (cantidad_lote / cantidad) * detalle['subtotal']
                    
                    detalle_venta = DetalleVenta(
                        id_venta=nueva_venta.id_venta,
                        id_producto=producto.id_producto,
                        id_variante=detalle['id_variante'],
                        id_lote=lote.id_lote,
                        cantidad=cantidad_lote,
                        precio_unitario=detalle['precio_unitario'],
                        descuento=detalle['descuento'] * (cantidad_lote / cantidad),
                        subtotal=subtotal_proporcional,
                        usuario_creacion=current_user.nombre_usuario
                    )
                    
                    db.session.add(detalle_venta)
                    
                    # Descontar del lote
                    lote.cantidad_actual -= cantidad_lote
            else:
                # Sin lotes, crear un solo detalle
                detalle_venta = DetalleVenta(
                    id_venta=nueva_venta.id_venta,
                    id_producto=producto.id_producto,
                    id_variante=detalle['id_variante'],
                    id_lote=None,
                    cantidad=cantidad,
                    precio_unitario=detalle['precio_unitario'],
                    descuento=detalle['descuento'],
                    subtotal=detalle['subtotal'],
                    usuario_creacion=current_user.nombre_usuario
                )
                
                db.session.add(detalle_venta)
            
            # Actualizar stock del producto o variante
            if variante:
                variante.stock_actual -= cantidad
            else:
                producto.stock_actual -= cantidad
        
        db.session.commit()
        venta_creada = Venta.query.options(
            db.joinedload(Venta.usuario),
            db.joinedload(Venta.cliente),
            db.joinedload(Venta.detalles).joinedload(DetalleVenta.producto)
        ).get(nueva_venta.id_venta)
        return success_response(
            data=nueva_venta.to_dict(include_detalles=True),
            message='Venta registrada exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error completo al crear venta: {e}")
        import traceback
        traceback.print_exc()
        return error_response('Error al registrar venta', error=str(e), status=500)

@bp.route('/<int:id_venta>', methods=['DELETE'])
@admin_required
def anular_venta(id_venta):
    """
    Anula una venta (eliminación lógica).
    NO revierte el inventario automáticamente (usar devolución para eso).
    """
    try:
        current_user = get_current_user()
        
        venta = Venta.query.get(id_venta)
        
        if not venta:
            return error_response('Venta no encontrada', status=404)
        
        # Verificar que no sea muy antigua
        dias_antiguedad = (datetime.utcnow() - venta.fecha_venta).days
        if dias_antiguedad > 7:
            return error_response('No se puede anular una venta de más de 7 días', status=400)
        
        # Verificar que no tenga devoluciones
        if venta.devoluciones:
            return error_response('No se puede anular una venta que tiene devoluciones', status=400)
        
        venta.activo = False
        venta.fecha_eliminacion = datetime.utcnow()
        venta.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            message='Venta anulada. NOTA: Para recuperar inventario, registre una devolución'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al anular venta', error=str(e), status=500)

# =============================================
# RUTAS DE DEVOLUCIONES
# =============================================

@bp.route('/<int:id_venta>/devoluciones', methods=['GET'])
@empleado_required
def listar_devoluciones_venta(id_venta):
    """
    Lista todas las devoluciones de una venta específica.
    """
    try:
        venta = Venta.query.get(id_venta)
        
        if not venta:
            return error_response('Venta no encontrada', status=404)
        
        devoluciones = [d.to_dict(include_detalles=True) for d in venta.devoluciones if d.activo]
        
        return success_response(
            data=devoluciones,
            message=f'{len(devoluciones)} devoluciones encontradas'
        )
        
    except Exception as e:
        return error_response('Error al listar devoluciones', error=str(e), status=500)

@bp.route('/<int:id_venta>/devoluciones', methods=['POST'])
@empleado_required
def crear_devolucion(id_venta):
    """
    Crea una devolución de productos de una venta.
    Incrementa el stock automáticamente.
    
    Body JSON:
    {
        "motivo": "Producto defectuoso",
        "detalles": [
            {
                "id_detalle_venta": 1,
                "cantidad_devuelta": 2
            }
        ]
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar venta
        venta = Venta.query.get(id_venta)
        if not venta or not venta.activo:
            return error_response('Venta no encontrada o anulada', status=404)
        
        # Validar que no sea muy antigua (30 días para devoluciones)
        dias_antiguedad = (datetime.utcnow() - venta.fecha_venta).days
        if dias_antiguedad > 30:
            return error_response('No se pueden hacer devoluciones de ventas de más de 30 días', status=400)
        
        # Validar motivo
        if not data.get('motivo'):
            return error_response('El motivo de la devolución es requerido', status=400)
        
        # Validar detalles
        if not data.get('detalles') or len(data['detalles']) == 0:
            return error_response('Debe especificar al menos un producto a devolver', status=400)
        
        total_devolucion = 0
        detalles_validados = []
        
        for detalle in data['detalles']:
            if not detalle.get('id_detalle_venta') or not detalle.get('cantidad_devuelta'):
                return error_response('Datos incompletos en los detalles', status=400)
            
            # Obtener detalle de venta
            detalle_venta = DetalleVenta.query.get(detalle['id_detalle_venta'])
            if not detalle_venta or detalle_venta.id_venta != id_venta:
                return error_response(f'Detalle de venta {detalle["id_detalle_venta"]} no válido', status=400)
            
            cantidad_devuelta = int(detalle['cantidad_devuelta'])
            
            # Validar cantidad
            if cantidad_devuelta <= 0:
                return error_response('La cantidad a devolver debe ser mayor a 0', status=400)
            
            if cantidad_devuelta > detalle_venta.cantidad:
                return error_response(
                    f'No se puede devolver más de lo vendido. Vendido: {detalle_venta.cantidad}',
                    status=400
                )
            
            # Verificar si ya hay devoluciones previas de este detalle
            devoluciones_previas = db.session.query(
                db.func.sum(DetalleDevolucion.cantidad_devuelta)
            ).join(Devolucion).filter(
                DetalleDevolucion.id_detalle_venta == detalle_venta.id_detalle_venta,
                Devolucion.activo == True
            ).scalar() or 0
            
            if (devoluciones_previas + cantidad_devuelta) > detalle_venta.cantidad:
                return error_response(
                    f'Cantidad total a devolver excede lo vendido. Ya devuelto: {devoluciones_previas}',
                    status=400
                )
            
            # Calcular subtotal proporcional
            precio_unitario = float(detalle_venta.precio_unitario)
            descuento_proporcional = (cantidad_devuelta / detalle_venta.cantidad) * float(detalle_venta.descuento)
            subtotal = (cantidad_devuelta * precio_unitario) - descuento_proporcional
            
            total_devolucion += subtotal
            
            detalles_validados.append({
                'detalle_venta': detalle_venta,
                'cantidad_devuelta': cantidad_devuelta,
                'subtotal': subtotal
            })
        
        # Generar número de devolución
        numero_devolucion = Devolucion.generar_numero_devolucion()
        
        # Crear devolución
        nueva_devolucion = Devolucion(
            numero_devolucion=numero_devolucion,
            id_venta=id_venta,
            id_usuario=current_user.id_usuario,
            motivo=data['motivo'],
            total_devolucion=total_devolucion,
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nueva_devolucion)
        db.session.flush()
        
        # Crear detalles de devolución y actualizar inventario
        for detalle in detalles_validados:
            detalle_venta = detalle['detalle_venta']
            cantidad_devuelta = detalle['cantidad_devuelta']
            
            # Crear detalle de devolución
            detalle_devolucion = DetalleDevolucion(
                id_devolucion=nueva_devolucion.id_devolucion,
                id_detalle_venta=detalle_venta.id_detalle_venta,
                cantidad_devuelta=cantidad_devuelta,
                subtotal=detalle['subtotal'],
                usuario_creacion=current_user.nombre_usuario
            )
            
            db.session.add(detalle_devolucion)
            
            # Devolver al inventario
            producto = detalle_venta.producto
            
            # Si tiene lote, devolver al lote
            if detalle_venta.id_lote:
                lote = detalle_venta.lote
                lote.cantidad_actual += cantidad_devuelta
            
            # Actualizar stock del producto o variante
            if detalle_venta.id_variante:
                variante = detalle_venta.variante
                variante.stock_actual += cantidad_devuelta
            else:
                producto.stock_actual += cantidad_devuelta
        
        db.session.commit()
        
        return success_response(
            data=nueva_devolucion.to_dict(include_detalles=True),
            message='Devolución registrada exitosamente. El inventario ha sido actualizado',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al registrar devolución', error=str(e), status=500)

@bp.route('/devoluciones', methods=['GET'])
@empleado_required
def listar_todas_devoluciones():
    """
    Lista todas las devoluciones del sistema.
    """
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        
        query = Devolucion.query.filter_by(activo=True).order_by(Devolucion.fecha_devolucion.desc())
        
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        devoluciones = [d.to_dict(include_detalles=False) for d in pagination.items]
        
        return paginated_response(
            items=devoluciones,
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} devoluciones encontradas'
        )
        
    except Exception as e:
        return error_response('Error al listar devoluciones', error=str(e), status=500)

@bp.route('/estadisticas', methods=['GET'])
@empleado_required
def estadisticas_ventas():
    """
    Obtiene estadísticas de ventas.
    
    Query params:
    - fecha_desde: filtrar desde fecha
    - fecha_hasta: filtrar hasta fecha
    """
    try:
        fecha_desde = request.args.get('fecha_desde', type=str)
        fecha_hasta = request.args.get('fecha_hasta', type=str)
        
        query = Venta.query.filter_by(activo=True)
        
        if fecha_desde:
            fecha_inicio = datetime.strptime(fecha_desde, '%Y-%m-%d')
            query = query.filter(Venta.fecha_venta >= fecha_inicio)
        
        if fecha_hasta:
            fecha_fin = datetime.strptime(fecha_hasta, '%Y-%m-%d')
            fecha_fin = fecha_fin.replace(hour=23, minute=59, second=59)
            query = query.filter(Venta.fecha_venta <= fecha_fin)
        
        ventas = query.all()
        
        # Calcular estadísticas
        total_ventas = len(ventas)
        monto_total = sum(float(v.total_venta) for v in ventas)
        
        # Por método de pago
        metodos_pago = {}
        for venta in ventas:
            if venta.metodo_pago not in metodos_pago:
                metodos_pago[venta.metodo_pago] = {
                    'cantidad': 0,
                    'monto': 0
                }
            metodos_pago[venta.metodo_pago]['cantidad'] += 1
            metodos_pago[venta.metodo_pago]['monto'] += float(venta.total_venta)
        
        return success_response(
            data={
                'total_ventas': total_ventas,
                'monto_total': monto_total,
                'promedio_venta': monto_total / total_ventas if total_ventas > 0 else 0,
                'por_metodo_pago': metodos_pago
            },
            message='Estadísticas calculadas'
        )
        
    except Exception as e:
        return error_response('Error al calcular estadísticas', error=str(e), status=500)