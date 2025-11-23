"""
Rutas para gestión de productos.
Incluye productos, variantes y lotes.
"""

from flask import Blueprint, request
from datetime import datetime, timedelta
from app import db
from app.models.producto import Producto, Categoria, ProductoVariante, ProductoLote
from app.utils.decorators import admin_required, empleado_required, get_current_user
from app.utils.responses import success_response, error_response, paginated_response

bp = Blueprint('productos', __name__, url_prefix='/api/productos')

@bp.route('', methods=['GET'])
@empleado_required
def listar_productos():
    """
    Lista todos los productos con filtros.
    
    Query params:
    - page: número de página
    - per_page: items por página
    - buscar: término de búsqueda
    - id_categoria: filtrar por categoría
    - bajo_stock: mostrar solo productos con stock bajo (true/false)
    - activo: filtrar por estado
    """
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        buscar = request.args.get('buscar', '', type=str)
        id_categoria = request.args.get('id_categoria', type=int)
        bajo_stock = request.args.get('bajo_stock', 'false', type=str)
        filtro_activo = request.args.get('activo', 'true', type=str)
        
        # Query base
        query = Producto.query
        
        # Filtro de búsqueda
        if buscar:
            query = query.filter(
                (Producto.nombre_producto.like(f'%{buscar}%')) |
                (Producto.codigo_producto.like(f'%{buscar}%'))
            )
        
        # Filtro por categoría
        if id_categoria:
            query = query.filter_by(id_categoria=id_categoria)
        
        # Filtro de stock bajo
        if bajo_stock.lower() == 'true':
            query = query.filter(Producto.stock_actual <= Producto.stock_minimo)
        
        # Filtro de activo
        if filtro_activo.lower() == 'true':
            query = query.filter_by(activo=True)
        elif filtro_activo.lower() == 'false':
            query = query.filter_by(activo=False)
        
        # Ordenar por nombre
        query = query.order_by(Producto.nombre_producto)
        
        # Paginar
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        productos = [p.to_dict(include_variantes=True) for p in pagination.items]
        
        return paginated_response(
            items=productos,
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} productos encontrados'
        )
        
    except Exception as e:
        return error_response('Error al listar productos', error=str(e), status=500)

@bp.route('/bajo-stock', methods=['GET'])
@empleado_required
def productos_bajo_stock():
    """
    Obtiene productos con stock bajo o agotado.
    """
    try:
        productos = Producto.query.filter(
            Producto.stock_actual <= Producto.stock_minimo,
            Producto.activo == True
        ).order_by(Producto.stock_actual).all()
        
        return success_response(
            data=[p.to_dict() for p in productos],
            message=f'{len(productos)} productos con stock bajo'
        )
        
    except Exception as e:
        return error_response('Error al obtener productos', error=str(e), status=500)

@bp.route('/proximos-vencer', methods=['GET'])
@empleado_required
def productos_proximos_vencer():
    """
    Obtiene lotes de productos próximos a vencer (30 días).
    """
    try:
        fecha_limite = datetime.now().date() + timedelta(days=30)
        
        lotes = ProductoLote.query.filter(
            ProductoLote.fecha_vencimiento <= fecha_limite,
            ProductoLote.fecha_vencimiento >= datetime.now().date(),
            ProductoLote.cantidad_actual > 0,
            ProductoLote.activo == True
        ).order_by(ProductoLote.fecha_vencimiento).all()
        
        resultado = []
        for lote in lotes:
            lote_dict = lote.to_dict()
            lote_dict['producto'] = lote.producto.to_dict()
            if lote.variante:
                lote_dict['variante'] = lote.variante.to_dict()
            resultado.append(lote_dict)
        
        return success_response(
            data=resultado,
            message=f'{len(resultado)} lotes próximos a vencer'
        )
        
    except Exception as e:
        return error_response('Error al obtener lotes', error=str(e), status=500)

@bp.route('/<int:id_producto>', methods=['GET'])
@empleado_required
def obtener_producto(id_producto):
    """
    Obtiene un producto por su ID con todas sus variantes y lotes.
    """
    try:
        producto = Producto.query.get(id_producto)
        
        if not producto:
            return error_response('Producto no encontrado', status=404)
        
        return success_response(
            data=producto.to_dict(include_variantes=True, include_lotes=True),
            message='Producto encontrado'
        )
        
    except Exception as e:
        return error_response('Error al obtener producto', error=str(e), status=500)

@bp.route('', methods=['POST'])
@admin_required
def crear_producto():
    """
    Crea un nuevo producto.
    
    Body JSON:
    {
        "nombre_producto": "Coca Cola 600ml",
        "descripcion": "Bebida gaseosa",
        "id_categoria": 1,
        "precio_compra": 5.00,
        "precio_venta": 8.00,
        "stock_minimo": 10,
        "tiene_variantes": false,
        "requiere_lote": true,
        "requiere_vencimiento": true
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar datos requeridos
        campos_requeridos = ['nombre_producto', 'id_categoria', 'precio_compra', 'precio_venta']
        for campo in campos_requeridos:
            if campo not in data:
                return error_response(f'El campo {campo} es requerido', status=400)
        
        # Validar categoría
        categoria = Categoria.query.get(data['id_categoria'])
        if not categoria or not categoria.activo:
            return error_response('Categoría no válida', status=400)
        
        # Validar precios
        if float(data['precio_compra']) < 0 or float(data['precio_venta']) < 0:
            return error_response('Los precios deben ser positivos', status=400)
        
        if float(data['precio_venta']) < float(data['precio_compra']):
            return error_response('El precio de venta no puede ser menor al precio de compra', status=400)
        
        # Generar código
        codigo = Producto.generar_codigo()
        
        # Crear producto
        nuevo_producto = Producto(
            codigo_producto=codigo,
            nombre_producto=data['nombre_producto'],
            descripcion=data.get('descripcion'),
            id_categoria=data['id_categoria'],
            precio_compra=data['precio_compra'],
            precio_venta=data['precio_venta'],
            stock_minimo=data.get('stock_minimo', 0),
            tiene_variantes=data.get('tiene_variantes', False),
            requiere_lote=data.get('requiere_lote', False),
            requiere_vencimiento=data.get('requiere_vencimiento', False),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nuevo_producto)
        db.session.commit()
        
        return success_response(
            data=nuevo_producto.to_dict(),
            message='Producto creado exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al crear producto', error=str(e), status=500)

@bp.route('/<int:id_producto>', methods=['PUT'])
@admin_required
def actualizar_producto(id_producto):
    """
    Actualiza un producto existente.
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        producto = Producto.query.get(id_producto)
        
        if not producto:
            return error_response('Producto no encontrado', status=404)
        
        # Actualizar campos permitidos
        if 'nombre_producto' in data:
            producto.nombre_producto = data['nombre_producto']
        
        if 'descripcion' in data:
            producto.descripcion = data['descripcion']
        
        if 'id_categoria' in data:
            categoria = Categoria.query.get(data['id_categoria'])
            if not categoria or not categoria.activo:
                return error_response('Categoría no válida', status=400)
            producto.id_categoria = data['id_categoria']
        
        if 'precio_compra' in data:
            if float(data['precio_compra']) < 0:
                return error_response('El precio de compra debe ser positivo', status=400)
            producto.precio_compra = data['precio_compra']
        
        if 'precio_venta' in data:
            if float(data['precio_venta']) < 0:
                return error_response('El precio de venta debe ser positivo', status=400)
            producto.precio_venta = data['precio_venta']
        
        if 'stock_minimo' in data:
            producto.stock_minimo = data['stock_minimo']
        
        producto.fecha_modificacion = datetime.utcnow()
        producto.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            data=producto.to_dict(),
            message='Producto actualizado exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar producto', error=str(e), status=500)

@bp.route('/<int:id_producto>', methods=['DELETE'])
@admin_required
def eliminar_producto(id_producto):
    """
    Elimina (desactiva) un producto.
    """
    try:
        current_user = get_current_user()
        
        producto = Producto.query.get(id_producto)
        
        if not producto:
            return error_response('Producto no encontrado', status=404)
        
        producto.activo = False
        producto.fecha_eliminacion = datetime.utcnow()
        producto.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            message='Producto eliminado exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al eliminar producto', error=str(e), status=500)
# =============================================
# RUTAS DE VARIANTES DE PRODUCTOS
# =============================================

@bp.route('/<int:id_producto>/variantes', methods=['GET'])
@empleado_required
def listar_variantes(id_producto):
    """
    Lista todas las variantes de un producto.
    """
    try:
        producto = Producto.query.get(id_producto)
        
        if not producto:
            return error_response('Producto no encontrado', status=404)
        
        if not producto.tiene_variantes:
            return error_response('Este producto no maneja variantes', status=400)
        
        variantes = [v.to_dict() for v in producto.variantes if v.activo]
        
        return success_response(
            data=variantes,
            message=f'{len(variantes)} variantes encontradas'
        )
        
    except Exception as e:
        return error_response('Error al listar variantes', error=str(e), status=500)

@bp.route('/<int:id_producto>/variantes', methods=['POST'])
@admin_required
def crear_variante(id_producto):
    """
    Crea una nueva variante para un producto.
    
    Body JSON:
    {
        "nombre_variante": "Talla M",
        "precio_adicional": 5.00
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        producto = Producto.query.get(id_producto)
        
        if not producto:
            return error_response('Producto no encontrado', status=404)
        
        if not producto.tiene_variantes:
            return error_response('Este producto no está configurado para tener variantes', status=400)
        
        if not data.get('nombre_variante'):
            return error_response('El nombre de la variante es requerido', status=400)
        
        # Verificar si ya existe una variante con ese nombre para este producto
        variante_existente = ProductoVariante.query.filter_by(
            id_producto=id_producto,
            nombre_variante=data['nombre_variante']
        ).first()
        
        if variante_existente:
            return error_response('Ya existe una variante con ese nombre', status=400)
        
        # Generar código
        codigo = ProductoVariante.generar_codigo(id_producto, data['nombre_variante'])
        
        # Crear variante
        nueva_variante = ProductoVariante(
            id_producto=id_producto,
            nombre_variante=data['nombre_variante'],
            codigo_variante=codigo,
            precio_adicional=data.get('precio_adicional', 0),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nueva_variante)
        db.session.commit()
        
        return success_response(
            data=nueva_variante.to_dict(),
            message='Variante creada exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al crear variante', error=str(e), status=500)

@bp.route('/variantes/<int:id_variante>', methods=['PUT'])
@admin_required
def actualizar_variante(id_variante):
    """
    Actualiza una variante existente.
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        variante = ProductoVariante.query.get(id_variante)
        
        if not variante:
            return error_response('Variante no encontrada', status=404)
        
        if 'nombre_variante' in data:
            # Verificar que no exista otra variante con ese nombre
            variante_existente = ProductoVariante.query.filter(
                ProductoVariante.id_producto == variante.id_producto,
                ProductoVariante.nombre_variante == data['nombre_variante'],
                ProductoVariante.id_variante != id_variante
            ).first()
            
            if variante_existente:
                return error_response('Ya existe otra variante con ese nombre', status=400)
            
            variante.nombre_variante = data['nombre_variante']
        
        if 'precio_adicional' in data:
            variante.precio_adicional = data['precio_adicional']
        
        variante.fecha_modificacion = datetime.utcnow()
        variante.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            data=variante.to_dict(),
            message='Variante actualizada exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar variante', error=str(e), status=500)

@bp.route('/variantes/<int:id_variante>', methods=['DELETE'])
@admin_required
def eliminar_variante(id_variante):
    """
    Elimina (desactiva) una variante.
    """
    try:
        current_user = get_current_user()
        
        variante = ProductoVariante.query.get(id_variante)
        
        if not variante:
            return error_response('Variante no encontrada', status=404)
        
        # Verificar si tiene stock
        if variante.stock_actual > 0:
            return error_response(
                f'No se puede eliminar. La variante tiene {variante.stock_actual} unidades en stock',
                status=400
            )
        
        variante.activo = False
        variante.fecha_modificacion = datetime.utcnow()
        variante.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            message='Variante eliminada exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al eliminar variante', error=str(e), status=500)

# =============================================
# RUTAS DE LOTES DE PRODUCTOS
# =============================================

@bp.route('/<int:id_producto>/lotes', methods=['GET'])
@empleado_required
def listar_lotes(id_producto):
    """
    Lista todos los lotes de un producto.
    
    Query params:
    - con_stock: mostrar solo lotes con stock (true/false)
    """
    try:
        con_stock = request.args.get('con_stock', 'false', type=str)
        
        producto = Producto.query.get(id_producto)
        
        if not producto:
            return error_response('Producto no encontrado', status=404)
        
        if not producto.requiere_lote:
            return error_response('Este producto no maneja lotes', status=400)
        
        query = ProductoLote.query.filter_by(id_producto=id_producto, activo=True)
        
        if con_stock.lower() == 'true':
            query = query.filter(ProductoLote.cantidad_actual > 0)
        
        lotes = query.order_by(ProductoLote.fecha_vencimiento).all()
        
        resultado = []
        for lote in lotes:
            lote_dict = lote.to_dict()
            if lote.variante:
                lote_dict['variante'] = lote.variante.to_dict()
            resultado.append(lote_dict)
        
        return success_response(
            data=resultado,
            message=f'{len(resultado)} lotes encontrados'
        )
        
    except Exception as e:
        return error_response('Error al listar lotes', error=str(e), status=500)

@bp.route('/<int:id_producto>/lotes', methods=['POST'])
@admin_required
def crear_lote(id_producto):
    """
    Crea un nuevo lote para un producto.
    
    Body JSON:
    {
        "id_variante": 1,  // opcional, solo si el producto tiene variantes
        "fecha_fabricacion": "2024-01-15",
        "fecha_vencimiento": "2025-01-15",
        "cantidad_inicial": 100
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        producto = Producto.query.get(id_producto)
        
        if not producto:
            return error_response('Producto no encontrado', status=404)
        
        if not producto.requiere_lote:
            return error_response('Este producto no está configurado para manejar lotes', status=400)
        
        # Validar cantidad
        if not data.get('cantidad_inicial') or int(data['cantidad_inicial']) <= 0:
            return error_response('La cantidad inicial debe ser mayor a 0', status=400)
        
        # Validar variante si el producto la requiere
        id_variante = data.get('id_variante')
        if producto.tiene_variantes:
            if not id_variante:
                return error_response('Debe especificar la variante del producto', status=400)
            
            variante = ProductoVariante.query.get(id_variante)
            if not variante or variante.id_producto != id_producto:
                return error_response('Variante no válida', status=400)
        
        # Validar fechas si requiere vencimiento
        fecha_fabricacion = None
        fecha_vencimiento = None
        
        if producto.requiere_vencimiento:
            if not data.get('fecha_vencimiento'):
                return error_response('Debe especificar la fecha de vencimiento', status=400)
            
            try:
                fecha_vencimiento = datetime.strptime(data['fecha_vencimiento'], '%Y-%m-%d').date()
            except ValueError:
                return error_response('Formato de fecha de vencimiento inválido (use YYYY-MM-DD)', status=400)
            
            if fecha_vencimiento <= datetime.now().date():
                return error_response('La fecha de vencimiento debe ser futura', status=400)
        
        if data.get('fecha_fabricacion'):
            try:
                fecha_fabricacion = datetime.strptime(data['fecha_fabricacion'], '%Y-%m-%d').date()
            except ValueError:
                return error_response('Formato de fecha de fabricación inválido (use YYYY-MM-DD)', status=400)
        
        # Generar número de lote
        numero_lote = ProductoLote.generar_numero_lote(id_producto)
        
        # Crear lote
        nuevo_lote = ProductoLote(
            id_producto=id_producto,
            id_variante=id_variante,
            numero_lote=numero_lote,
            fecha_fabricacion=fecha_fabricacion,
            fecha_vencimiento=fecha_vencimiento,
            cantidad_inicial=data['cantidad_inicial'],
            cantidad_actual=data['cantidad_inicial'],
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nuevo_lote)
        
        # Actualizar stock del producto o variante
        if id_variante:
            variante = ProductoVariante.query.get(id_variante)
            variante.stock_actual += int(data['cantidad_inicial'])
        else:
            producto.stock_actual += int(data['cantidad_inicial'])
        
        db.session.commit()
        
        return success_response(
            data=nuevo_lote.to_dict(),
            message='Lote creado exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al crear lote', error=str(e), status=500)

@bp.route('/lotes/<int:id_lote>', methods=['GET'])
@empleado_required
def obtener_lote(id_lote):
    """
    Obtiene información detallada de un lote.
    """
    try:
        lote = ProductoLote.query.get(id_lote)
        
        if not lote:
            return error_response('Lote no encontrado', status=404)
        
        lote_dict = lote.to_dict()
        lote_dict['producto'] = lote.producto.to_dict()
        
        if lote.variante:
            lote_dict['variante'] = lote.variante.to_dict()
        
        return success_response(
            data=lote_dict,
            message='Lote encontrado'
        )
        
    except Exception as e:
        return error_response('Error al obtener lote', error=str(e), status=500)

@bp.route('/lotes/<int:id_lote>', methods=['PUT'])
@admin_required
def actualizar_lote(id_lote):
    """
    Actualiza información de un lote.
    Solo permite actualizar fechas, no cantidades (eso se hace con movimientos).
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        lote = ProductoLote.query.get(id_lote)
        
        if not lote:
            return error_response('Lote no encontrado', status=404)
        
        if 'fecha_fabricacion' in data:
            try:
                lote.fecha_fabricacion = datetime.strptime(data['fecha_fabricacion'], '%Y-%m-%d').date()
            except ValueError:
                return error_response('Formato de fecha inválido', status=400)
        
        if 'fecha_vencimiento' in data:
            try:
                fecha_vencimiento = datetime.strptime(data['fecha_vencimiento'], '%Y-%m-%d').date()
                if fecha_vencimiento <= datetime.now().date():
                    return error_response('La fecha de vencimiento debe ser futura', status=400)
                lote.fecha_vencimiento = fecha_vencimiento
            except ValueError:
                return error_response('Formato de fecha inválido', status=400)
        
        lote.fecha_modificacion = datetime.utcnow()
        lote.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            data=lote.to_dict(),
            message='Lote actualizado exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar lote', error=str(e), status=500)