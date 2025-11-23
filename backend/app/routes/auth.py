"""
Rutas de autenticación: login, registro, perfil.
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, get_jwt_identity
from datetime import datetime
from app import db
from app.models.usuario import Usuario, Rol
from app.utils.decorators import login_required, admin_required, get_current_user
from app.utils.responses import success_response, error_response

bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@bp.route('/login', methods=['POST'])
def login():
    """
    Endpoint de inicio de sesión.
    
    Body JSON:
    {
        "nombre_usuario": "admin",
        "password": "admin123"
    }
    
    Retorna:
    {
        "success": true,
        "message": "Inicio de sesión exitoso",
        "data": {
            "token": "...",
            "usuario": {...}
        }
    }
    """
    try:
        data = request.get_json()
        
        # Validar datos requeridos
        if not data or not data.get('nombre_usuario') or not data.get('password'):
            return error_response('Usuario y contraseña son requeridos', status=400)
        
        nombre_usuario = data.get('nombre_usuario')
        password = data.get('password')
        
        # Buscar usuario
        usuario = Usuario.query.filter_by(nombre_usuario=nombre_usuario).first()
        
        if not usuario:
            return error_response('Usuario o contraseña incorrectos', status=401)
        
        # Verificar si está activo
        if not usuario.activo:
            return error_response('Usuario inactivo. Contacte al administrador', status=403)
        
        # Verificar contraseña
        if not usuario.check_password(password):
            return error_response('Usuario o contraseña incorrectos', status=401)
        
        # Actualizar último acceso
        usuario.ultimo_acceso = datetime.utcnow()
        db.session.commit()
        
        # ✅ CORRECCIÓN CRÍTICA: Pasar solo el ID, NO el objeto Usuario
        # ❌ ANTES: token = create_access_token(identity=usuario)
        # ✅ AHORA: token = create_access_token(identity=usuario.id_usuario)
        token = create_access_token(identity=str(usuario.id_usuario))
        
        print(f"✅ Login exitoso - Usuario: {usuario.nombre_usuario} (ID: {usuario.id_usuario})")
        
        return success_response(
            data={
                'token': token,
                'usuario': usuario.to_dict()
            },
            message='Inicio de sesión exitoso'
        )
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error en login: {str(e)}")
        return error_response('Error al iniciar sesión', error=str(e), status=500)

@bp.route('/register', methods=['POST'])
@admin_required
def register():
    """
    Endpoint de registro de nuevos usuarios.
    Solo accesible por Administradores.
    
    Body JSON:
    {
        "nombre_usuario": "empleado1",
        "email": "empleado1@ejemplo.com",
        "password": "password123",
        "nombres": "Juan",
        "apellidos": "Pérez",
        "id_rol": 2
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar datos requeridos
        campos_requeridos = ['nombre_usuario', 'email', 'password', 'nombres', 'apellidos', 'id_rol']
        for campo in campos_requeridos:
            if not data.get(campo):
                return error_response(f'El campo {campo} es requerido', status=400)
        
        # Verificar si el usuario ya existe
        if Usuario.query.filter_by(nombre_usuario=data['nombre_usuario']).first():
            return error_response('El nombre de usuario ya existe', status=400)
        
        if Usuario.query.filter_by(email=data['email']).first():
            return error_response('El email ya está registrado', status=400)
        
        # Verificar que el rol existe
        rol = Rol.query.get(data['id_rol'])
        if not rol:
            return error_response('Rol no válido', status=400)
        
        # Crear nuevo usuario
        nuevo_usuario = Usuario(
            nombre_usuario=data['nombre_usuario'],
            email=data['email'],
            nombres=data['nombres'],
            apellidos=data['apellidos'],
            id_rol=data['id_rol'],
            usuario_creacion=current_user.nombre_usuario
        )
        
        # Encriptar contraseña
        nuevo_usuario.set_password(data['password'])
        
        db.session.add(nuevo_usuario)
        db.session.commit()
        
        return success_response(
            data=nuevo_usuario.to_dict(),
            message='Usuario registrado exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al registrar usuario', error=str(e), status=500)

@bp.route('/profile', methods=['GET'])
@login_required
def get_profile():
    """
    Obtiene el perfil del usuario actual.
    Requiere token JWT.
    """
    try:
        current_user = get_current_user()
        
        if not current_user:
            return error_response('Usuario no encontrado', status=404)
        
        return success_response(
            data=current_user.to_dict(),
            message='Perfil obtenido exitosamente'
        )
        
    except Exception as e:
        return error_response('Error al obtener perfil', error=str(e), status=500)

@bp.route('/change-password', methods=['PUT'])
@login_required
def change_password():
    """
    Cambiar contraseña del usuario actual.
    
    Body JSON:
    {
        "password_actual": "admin123",
        "password_nueva": "nuevaPassword123"
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar datos
        if not data.get('password_actual') or not data.get('password_nueva'):
            return error_response('Contraseña actual y nueva son requeridas', status=400)
        
        # Verificar contraseña actual
        if not current_user.check_password(data['password_actual']):
            return error_response('Contraseña actual incorrecta', status=400)
        
        # Validar longitud de nueva contraseña
        if len(data['password_nueva']) < 6:
            return error_response('La nueva contraseña debe tener al menos 6 caracteres', status=400)
        
        # Cambiar contraseña
        current_user.set_password(data['password_nueva'])
        current_user.fecha_modificacion = datetime.utcnow()
        current_user.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            message='Contraseña actualizada exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al cambiar contraseña', error=str(e), status=500)

@bp.route('/usuarios', methods=['GET'])
@admin_required
def listar_usuarios():
    """
    Lista todos los usuarios del sistema.
    Solo accesible por Administradores.
    """
    try:
        usuarios = Usuario.query.filter_by(activo=True).all()
        
        return success_response(
            data=[u.to_dict() for u in usuarios],
            message=f'{len(usuarios)} usuarios encontrados'
        )
        
    except Exception as e:
        return error_response('Error al listar usuarios', error=str(e), status=500)

@bp.route('/usuarios/<int:id_usuario>', methods=['PUT'])
@admin_required
def actualizar_usuario(id_usuario):
    """
    Actualiza un usuario existente.
    Solo accesible por Administradores.
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        usuario = Usuario.query.get(id_usuario)
        if not usuario:
            return error_response('Usuario no encontrado', status=404)
        
        # Actualizar campos permitidos
        if 'nombres' in data:
            usuario.nombres = data['nombres']
        if 'apellidos' in data:
            usuario.apellidos = data['apellidos']
        if 'email' in data:
            # Verificar que el email no esté en uso por otro usuario
            email_existente = Usuario.query.filter(
                Usuario.email == data['email'],
                Usuario.id_usuario != id_usuario
            ).first()
            if email_existente:
                return error_response('El email ya está en uso', status=400)
            usuario.email = data['email']
        if 'id_rol' in data:
            usuario.id_rol = data['id_rol']
        if 'activo' in data:
            usuario.activo = data['activo']
        
        usuario.fecha_modificacion = datetime.utcnow()
        usuario.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            data=usuario.to_dict(),
            message='Usuario actualizado exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar usuario', error=str(e), status=500)

@bp.route('/usuarios/<int:id_usuario>', methods=['DELETE'])
@admin_required
def eliminar_usuario(id_usuario):
    """
    Desactiva un usuario (eliminación lógica).
    Solo accesible por Administradores.
    """
    try:
        current_user = get_current_user()
        
        # No permitir que se elimine a sí mismo
        if current_user.id_usuario == id_usuario:
            return error_response('No puedes eliminar tu propio usuario', status=400)
        
        usuario = Usuario.query.get(id_usuario)
        if not usuario:
            return error_response('Usuario no encontrado', status=404)
        
        usuario.activo = False
        usuario.fecha_eliminacion = datetime.utcnow()
        usuario.usuario_modificacion = current_user.nombre_usuario
        
        db.session.commit()
        
        return success_response(
            message='Usuario eliminado exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al eliminar usuario', error=str(e), status=500)