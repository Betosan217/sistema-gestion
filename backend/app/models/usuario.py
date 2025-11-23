"""
Modelos relacionados con usuarios y roles del sistema.
Maneja autenticación y control de acceso.
"""

from app import db, bcrypt
from datetime import datetime

class Rol(db.Model):
    """
    Tabla: roles
    Define los roles de usuario (Administrador, Empleado)
    """
    __tablename__ = 'roles'
    
    id_rol = db.Column(db.Integer, primary_key=True)
    nombre_rol = db.Column(db.String(50), unique=True, nullable=False)
    # descripcion removida temporalmente para coincidir con la BD
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # Relaciones
    usuarios = db.relationship('Usuario', backref='rol', lazy=True)
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_rol': self.id_rol,
            'nombre_rol': self.nombre_rol,
            'activo': self.activo
        }

class Usuario(db.Model):
    """
    Tabla: usuarios
    Almacena usuarios del sistema con autenticación
    """
    __tablename__ = 'usuarios'
    
    id_usuario = db.Column(db.Integer, primary_key=True)
    nombre_usuario = db.Column(db.String(100), unique=True, nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    id_rol = db.Column(db.Integer, db.ForeignKey('roles.id_rol'), nullable=False)
    nombres = db.Column(db.String(100), nullable=False)
    apellidos = db.Column(db.String(100), nullable=False)
    activo = db.Column(db.Boolean, default=True)
    ultimo_acceso = db.Column(db.DateTime)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    fecha_eliminacion = db.Column(db.DateTime)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # Relaciones - ✅ CORREGIDAS
    empleado = db.relationship('Empleado', backref='usuario', uselist=False, lazy=True)
    compras = db.relationship('Compra', foreign_keys='Compra.id_usuario', backref='usuario', lazy=True)
    ventas = db.relationship('Venta', foreign_keys='Venta.id_usuario', backref='usuario', lazy=True)
    devoluciones = db.relationship('Devolucion', foreign_keys='Devolucion.id_usuario', backref='usuario', lazy=True)
    cierres_caja = db.relationship('CierreCaja', foreign_keys='CierreCaja.id_usuario', backref='usuario', lazy=True)
    
    def set_password(self, password):
        """Encripta y guarda la contraseña"""
        self.password_hash = bcrypt.generate_password_hash(password).decode('utf-8')
    
    def check_password(self, password):
        """Verifica si la contraseña es correcta"""
        return bcrypt.check_password_hash(self.password_hash, password)
    
    def to_dict(self, include_sensitive=False):
        """Convierte el objeto a diccionario para JSON"""
        data = {
            'id_usuario': self.id_usuario,
            'nombre_usuario': self.nombre_usuario,
            'email': self.email,
            'nombres': self.nombres,
            'apellidos': self.apellidos,
            'nombre_completo': f"{self.nombres} {self.apellidos}",
            'rol': self.rol.to_dict() if self.rol else None,
            'activo': self.activo,
            'ultimo_acceso': self.ultimo_acceso.isoformat() if self.ultimo_acceso else None,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
        
        if include_sensitive:
            data['password_hash'] = self.password_hash
        
        return data