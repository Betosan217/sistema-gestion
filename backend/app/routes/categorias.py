"""
Rutas para gestión de categorías de productos.
"""

from flask import Blueprint, request
from datetime import datetime
from app import db
from app.models.producto import Categoria
from app.utils.decorators import admin_required, empleado_required, get_current_user
from app.utils.responses import success_response, error_response, paginated_response

bp = Blueprint('categorias', __name__, url_prefix='/api/categorias')

@bp.route('', methods=['GET'])
@empleado_required
def listar_categorias():
    """
    Lista todas las categorías activas.
    
    Query params:
    - page: número de página (default: 1)
    - per_page: items por página (default: 10)
    - buscar: término de búsqueda
    - activo: filtrar por estado (true/false)
    """
    try:
        # Obtener parámetros de consulta
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        buscar = request.args.get('buscar', '', type=str)
        filtro_activo = request.args.get('activo', 'true', type=str)
        
        # Construir query base
        query = Categoria.query
        
        # Aplicar filtro de búsqueda
        if buscar:
            query = query.filter(
                (Categoria.nombre_categoria.like(f'%{buscar}%')) |
                (Categoria.codigo_categoria.like(f'%{buscar}%'))
            )
        
        # Aplicar filtro de activo
        if filtro_activo.lower() == 'true':
            query = query.filter_by(activo=True)
        elif filtro_activo.lower() == 'false':
            query = query.filter_by(activo=False)
        
        # Ordenar por nombre
        query = query.order_by(Categoria.nombre_categoria)
        
        # Paginar resultados
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        categorias = [cat.to_dict() for cat in pagination.items]
        
        return paginated_response(
            items=categorias,
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} categorías encontradas'
        )
        
    except Exception as e:
        return error_response('Error al listar categorías', error=str(e), status=500)

@bp.route('/todas', methods=['GET'])
@empleado_required
def listar_todas_categorias():
    """
    Lista todas las categorías activas sin paginación.
    Útil para llenar dropdowns/selects.
    """
    try:
        categorias = Categoria.query.filter_by(activo=True).order_by(Categoria.nombre_categoria).all()
        
        return success_response(
            data=[cat.to_dict() for cat in categorias],
            message=f'{len(categorias)} categorías encontradas'
        )
        
    except Exception as e:
        return error_response('Error al listar categorías', error=str(e), status=500)

@bp.route('/<int:id_categoria>', methods=['GET'])
@empleado_required
def obtener_categoria(id_categoria):
    """
    Obtiene una categoría por su ID.
    """
    try:
        categoria = Categoria.query.get(id_categoria)
        
        if not categoria:
            return error_response('Categoría no encontrada', status=404)
        
        return success_response(
            data=categoria.to_dict(),
            message='Categoría encontrada'
        )
        
    except Exception as e:
        return error_response('Error al obtener categoría', error=str(e), status=500)

@bp.route('', methods=['POST'])
@admin_required
def crear_categoria():
    """
    Crea una nueva categoría.
    
    Body JSON:
    {
        "nombre_categoria": "Bebidas",
        "descripcion": "Bebidas alcohólicas y no alcohólicas"
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar datos requeridos
        if not data.get('nombre_categoria'):
            return error_response('El nombre de la categoría es requerido', status=400)
        
        # Verificar si ya existe una categoría con ese nombre
        categoria_existente = Categoria.query.filter_by(
            nombre_categoria=data['nombre_categoria'],
            activo=True
        ).first()
        
        if categoria_existente:
            return error_response('Ya existe una categoría con ese nombre', status=400)
        
        # Generar código automático
        codigo = Categoria.generar_codigo()
        
        # Crear nueva categoría
        nueva_categoria = Categoria(
            codigo_categoria=codigo,
            nombre_categoria=data['nombre_categoria'],
            descripcion=data.get('descripcion'),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nueva_categoria)
        db.session.commit()
        
        return success_response(
            data=nueva_categoria.to_dict(),
            message='Categoría creada exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al crear categoría', error=str(e), status=500)

@bp.route('/<int:id_categoria>', methods=['PUT'])
@admin_required
def actualizar_categoria(id_categoria):
    """
    Actualiza una categoría existente.
    
    Body JSON:
    {
        "nombre_categoria": "Bebidas Frías",
        "descripcion": "Bebidas refrescantes"
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        categoria = Categoria.query.get(id_categoria)
        
        if not categoria:
            return error_response('Categoría no encontrada', status=404)
        
        # Verificar si el nuevo nombre ya existe en otra categoría
        if 'nombre_categoria' in data:
            categoria_existente = Categoria.query.filter(
                Categoria.nombre_categoria == data['nombre_categoria'],
                Categoria.id_categoria != id_categoria,
                Categoria.activo == True
            ).first()
            
            if categoria_existente:
                return error_response('Ya existe otra categoría con ese nombre', status=400)
            
            categoria.nombre_categoria = data['nombre_categoria']
        
        if 'descripcion' in data:
            categoria.descripcion = data['descripcion']
        
        categoria.fecha_modificacion = datetime.utcnow()
        categoria.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            data=categoria.to_dict(),
            message='Categoría actualizada exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar categoría', error=str(e), status=500)

@bp.route('/<int:id_categoria>', methods=['DELETE'])
@admin_required
def eliminar_categoria(id_categoria):
    """
    Elimina (desactiva) una categoría.
    No se puede eliminar si tiene productos asociados.
    """
    try:
        current_user = get_current_user()
        
        categoria = Categoria.query.get(id_categoria)
        
        if not categoria:
            return error_response('Categoría no encontrada', status=404)
        
        # Verificar si tiene productos asociados
        if categoria.productos:
            productos_activos = [p for p in categoria.productos if p.activo]
            if productos_activos:
                return error_response(
                    f'No se puede eliminar. La categoría tiene {len(productos_activos)} productos asociados',
                    status=400
                )
        
        categoria.activo = False
        categoria.fecha_eliminacion = datetime.utcnow()
        categoria.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            message='Categoría eliminada exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al eliminar categoría', error=str(e), status=500)

@bp.route('/<int:id_categoria>/productos', methods=['GET'])
@empleado_required
def obtener_productos_categoria(id_categoria):
    """
    Obtiene todos los productos de una categoría.
    """
    try:
        categoria = Categoria.query.get(id_categoria)
        
        if not categoria:
            return error_response('Categoría no encontrada', status=404)
        
        productos = [p.to_dict() for p in categoria.productos if p.activo]
        
        return success_response(
            data={
                'categoria': categoria.to_dict(),
                'productos': productos,
                'total_productos': len(productos)
            },
            message=f'{len(productos)} productos encontrados en la categoría'
        )
        
    except Exception as e:
        return error_response('Error al obtener productos', error=str(e), status=500)