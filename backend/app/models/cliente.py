"""
Modelo de Clientes del negocio.
"""

from app import db
from datetime import datetime

class Cliente(db.Model):
    """
    Tabla: clientes
    Almacena información de clientes del negocio
    """
    __tablename__ = 'clientes'
    
    id_cliente = db.Column(db.Integer, primary_key=True)
    codigo_cliente = db.Column(db.String(20), unique=True, nullable=False)
    nombres = db.Column(db.String(100), nullable=False)
    apellidos = db.Column(db.String(100), nullable=False)
    nit = db.Column(db.String(20))
    dpi = db.Column(db.String(20))
    telefono = db.Column(db.String(20))
    email = db.Column(db.String(255))
    direccion = db.Column(db.String(500))
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    fecha_eliminacion = db.Column(db.DateTime)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # Relaciones
    ventas = db.relationship('Venta', backref='cliente', lazy=True)
    
    @property
    def nombre_completo(self):
        """Retorna el nombre completo del cliente"""
        return f"{self.nombres} {self.apellidos}".strip()
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_cliente': self.id_cliente,
            'codigo_cliente': self.codigo_cliente,
            'nombres': self.nombres,
            'apellidos': self.apellidos,
            'nombre_completo': self.nombre_completo,
            'nit': self.nit,
            'dpi': self.dpi,
            'telefono': self.telefono,
            'email': self.email,
            'direccion': self.direccion,
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
    
    @staticmethod
    def generar_codigo():
        """Genera un código único para el cliente"""
        ultimo_cliente = Cliente.query.order_by(Cliente.id_cliente.desc()).first()
        if ultimo_cliente:
            ultimo_numero = int(ultimo_cliente.codigo_cliente.replace('CLI-', ''))
            nuevo_numero = ultimo_numero + 1
        else:
            nuevo_numero = 1
        return f"CLI-{nuevo_numero:06d}"