"""
Modelos relacionados con compras a proveedores.
"""

from app import db
from datetime import datetime

class Compra(db.Model):
    """
    Tabla: compras
    Registros de compras a proveedores
    """
    __tablename__ = 'compras'
    
    id_compra = db.Column(db.Integer, primary_key=True)
    numero_compra = db.Column(db.String(50), unique=True, nullable=False)
    id_proveedor = db.Column(db.Integer, db.ForeignKey('proveedores.id_proveedor'), nullable=False)
    id_usuario = db.Column(db.Integer, db.ForeignKey('usuarios.id_usuario'), nullable=False)
    fecha_compra = db.Column(db.DateTime, default=datetime.utcnow)
    total_compra = db.Column(db.Numeric(10, 2), nullable=False)
    observaciones = db.Column(db.String(500))
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    fecha_eliminacion = db.Column(db.DateTime)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # Relaciones
    detalles = db.relationship('DetalleCompra', backref='compra', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self, include_detalles=False):
        """Convierte el objeto a diccionario para JSON"""
        data = {
            'id_compra': self.id_compra,
            'numero_compra': self.numero_compra,
            'proveedor': self.proveedor.to_dict() if self.proveedor else None,
            'usuario': {
                'id_usuario': self.usuario.id_usuario,
                'nombre_completo': f"{self.usuario.nombres} {self.usuario.apellidos}"
            } if self.usuario else None,
            'fecha_compra': self.fecha_compra.isoformat() if self.fecha_compra else None,
            'total_compra': float(self.total_compra),
            'observaciones': self.observaciones,
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
        
        if include_detalles:
            data['detalles'] = [d.to_dict() for d in self.detalles]
            data['cantidad_items'] = len(self.detalles)
        
        return data
    
    @staticmethod
    def generar_numero_compra():
        """Genera un número único de compra"""
        # Formato: COMP-YYYYMMDD-00001
        fecha = datetime.now().strftime('%Y%m%d')
        
        # Buscar última compra del día
        ultima_compra = Compra.query.filter(
            Compra.numero_compra.like(f'COMP-{fecha}-%')
        ).order_by(Compra.id_compra.desc()).first()
        
        if ultima_compra:
            ultimo_numero = int(ultima_compra.numero_compra.split('-')[-1])
            nuevo_numero = ultimo_numero + 1
        else:
            nuevo_numero = 1
        
        return f"COMP-{fecha}-{nuevo_numero:05d}"


class DetalleCompra(db.Model):
    """
    Tabla: detalle_compras
    Detalle de productos en cada compra
    """
    __tablename__ = 'detalle_compras'
    
    id_detalle_compra = db.Column(db.Integer, primary_key=True)
    id_compra = db.Column(db.Integer, db.ForeignKey('compras.id_compra'), nullable=False)
    id_producto = db.Column(db.Integer, db.ForeignKey('productos.id_producto'), nullable=False)
    id_variante = db.Column(db.Integer, db.ForeignKey('producto_variantes.id_variante'))
    id_lote = db.Column(db.Integer, db.ForeignKey('producto_lotes.id_lote'))
    cantidad = db.Column(db.Integer, nullable=False)
    precio_unitario = db.Column(db.Numeric(10, 2), nullable=False)
    subtotal = db.Column(db.Numeric(10, 2), nullable=False)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    usuario_creacion = db.Column(db.String(100))
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_detalle_compra': self.id_detalle_compra,
            'id_compra': self.id_compra,
            'producto': self.producto.to_dict() if self.producto else None,
            'variante': self.variante.to_dict() if self.variante else None,
            'lote': self.lote.to_dict() if self.lote else None,
            'cantidad': self.cantidad,
            'precio_unitario': float(self.precio_unitario),
            'subtotal': float(self.subtotal),
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }