"""
Utilidades para formatear respuestas HTTP de manera consistente.
"""

from flask import jsonify

def success_response(data=None, message='Operación exitosa', status=200):
    """
    Respuesta exitosa estándar.
    
    Args:
        data: Datos a retornar
        message: Mensaje descriptivo
        status: Código HTTP
    """
    response = {
        'success': True,
        'message': message
    }
    
    if data is not None:
        response['data'] = data
    
    return jsonify(response), status

def error_response(message='Ha ocurrido un error', error=None, status=400):
    """
    Respuesta de error estándar.
    
    Args:
        message: Mensaje descriptivo del error
        error: Detalle técnico del error (opcional)
        status: Código HTTP
    """
    response = {
        'success': False,
        'message': message
    }
    
    if error is not None:
        response['error'] = str(error)
    
    return jsonify(response), status

def paginated_response(items, page, per_page, total, message='Datos obtenidos'):
    """
    Respuesta paginada estándar.
    
    Args:
        items: Lista de items de la página actual
        page: Número de página actual
        per_page: Items por página
        total: Total de items
        message: Mensaje descriptivo
    """
    return jsonify({
        'success': True,
        'message': message,
        'data': items,
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total': total,
            'pages': (total + per_page - 1) // per_page  # Redondeo hacia arriba
        }
    }), 200