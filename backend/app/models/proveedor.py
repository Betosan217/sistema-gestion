"""
Modelo de Proveedores del negocio.
"""

from app import db
from datetime import datetime

class Proveedor(db.Model):
    """
    Tabla: proveedores
    Almacena información de proveedores
    """
    __tablename__ = 'proveedores'
    
    id_proveedor = db.Column(db.Integer, primary_key=True)
    codigo_proveedor = db.Column(db.String(20), unique=True, nullable=False)
    nombre_empresa = db.Column(db.String(255), nullable=False)
    nombre_contacto = db.Column(db.String(200))
    nit = db.Column(db.String(20))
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
    compras = db.relationship('Compra', backref='proveedor', lazy=True)
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_proveedor': self.id_proveedor,
            'codigo_proveedor': self.codigo_proveedor,
            'nombre_empresa': self.nombre_empresa,
            'nombre_contacto': self.nombre_contacto,
            'nit': self.nit,
            'telefono': self.telefono,
            'email': self.email,
            'direccion': self.direccion,
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
    
    @staticmethod
    def generar_codigo():
        """Genera un código único para el proveedor"""
        ultimo_proveedor = Proveedor.query.order_by(Proveedor.id_proveedor.desc()).first()
        if ultimo_proveedor:
            ultimo_numero = int(ultimo_proveedor.codigo_proveedor.replace('PROV-', ''))
            nuevo_numero = ultimo_numero + 1
        else:
            nuevo_numero = 1
        return f"PROV-{nuevo_numero:06d}"