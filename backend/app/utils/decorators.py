"""
Decoradores para proteger rutas con autenticación JWT.
"""

from functools import wraps
from flask import request
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from app.models.usuario import Usuario
from app.utils.responses import error_response

def get_current_user():
    """
    Obtiene el usuario actual desde el JWT.
    
    Returns:
        Usuario: Objeto del usuario autenticado
    """
    try:
        verify_jwt_in_request()
        user_id = get_jwt_identity()
        # Convertir a int si viene como string
        if isinstance(user_id, str):
            user_id = int(user_id)
        return Usuario.query.get(user_id)
    except Exception as e:
        print(f"❌ Error al obtener usuario: {str(e)}")
        return None

def login_required(f):
    """
    Decorador para rutas que requieren autenticación.
    Permite acceso a cualquier usuario autenticado.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            
            if not user_id:
                return error_response('Token inválido', status=401)
            
            user = Usuario.query.get(user_id)
            
            if not user:
                return error_response('Usuario no encontrado', status=401)
            
            if not user.activo:
                return error_response('Usuario inactivo', status=403)
            
            return f(*args, **kwargs)
            
        except Exception as e:
            print(f"❌ Error en login_required: {str(e)}")
            return error_response('Token inválido o expirado', status=401)
    
    return decorated_function

def empleado_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            
            # Convertir a int si viene como string
            if isinstance(user_id, str):
                user_id = int(user_id)
            
            if not user_id:
                return error_response('Token inválido', status=401)
            
            user = Usuario.query.get(user_id)
            
            if not user:
                return error_response('Usuario no encontrado', status=401)
            
            if not user.activo:
                return error_response('Usuario inactivo', status=403)
            
            if user.id_rol not in [1, 2]:
                return error_response('Acceso denegado', status=403)
            
            return f(*args, **kwargs)
            
        except Exception as e:
            print(f"❌ Error en empleado_required: {str(e)}")
            return error_response('Token inválido o expirado', status=401)
    
    return decorated_function

def admin_required(f):
    """
    Decorador para rutas que requieren rol Administrador.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            
            if not user_id:
                return error_response('Token inválido', status=401)
            
            user = Usuario.query.get(user_id)
            
            if not user:
                return error_response('Usuario no encontrado', status=401)
            
            if not user.activo:
                return error_response('Usuario inactivo', status=403)
            
            # Verificar que sea Admin (id_rol 1)
            if user.id_rol != 1:
                return error_response('Acceso denegado. Se requiere rol Administrador', status=403)
            
            return f(*args, **kwargs)
            
        except Exception as e:
            print(f"❌ Error en admin_required: {str(e)}")
            return error_response('Token inválido o expirado', status=401)
    
    return decorated_function