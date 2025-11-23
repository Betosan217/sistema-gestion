"""
Modelos relacionados con ventas y devoluciones.
"""

from app import db
from datetime import datetime

class Venta(db.Model):
    """
    Tabla: ventas
    Registros de ventas a clientes
    """
    __tablename__ = 'ventas'
    
    id_venta = db.Column(db.Integer, primary_key=True)
    numero_venta = db.Column(db.String(50), unique=True, nullable=False)
    id_cliente = db.Column(db.Integer, db.ForeignKey('clientes.id_cliente'))
    id_usuario = db.Column(db.Integer, db.ForeignKey('usuarios.id_usuario'), nullable=False)
    fecha_venta = db.Column(db.DateTime, default=datetime.utcnow)
    subtotal = db.Column(db.Numeric(10, 2), nullable=False)
    descuento = db.Column(db.Numeric(10, 2), default=0)
    total_venta = db.Column(db.Numeric(10, 2), nullable=False)
    metodo_pago = db.Column(db.String(20), nullable=False)  # efectivo, tarjeta, transferencia
    referencia_pago = db.Column(db.String(100))
    observaciones = db.Column(db.String(500))
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    fecha_eliminacion = db.Column(db.DateTime)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # Relaciones
    detalles = db.relationship('DetalleVenta', backref='venta', lazy=True, cascade='all, delete-orphan')
    devoluciones = db.relationship('Devolucion', backref='venta', lazy=True)
    
    def to_dict(self, include_detalles=False):
        """Convierte el objeto a diccionario para JSON"""
        data = {
            'id_venta': self.id_venta,
            'numero_venta': self.numero_venta,
            'cliente': self.cliente.to_dict() if self.cliente else None,
            'usuario': {
                'id_usuario': self.usuario.id_usuario,
                'nombre_completo': f"{self.usuario.nombres} {self.usuario.apellidos}"
            } if self.usuario else None,
            'fecha_venta': self.fecha_venta.isoformat() if self.fecha_venta else None,
            'subtotal': float(self.subtotal),
            'descuento': float(self.descuento),
            'total_venta': float(self.total_venta),
            'metodo_pago': self.metodo_pago,
            'referencia_pago': self.referencia_pago,
            'observaciones': self.observaciones,
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
        
        if include_detalles:
            data['detalles'] = [d.to_dict() for d in self.detalles]
            data['cantidad_items'] = len(self.detalles)
        
        return data
    
    @staticmethod
    def generar_numero_venta():
        """Genera un número único de venta"""
        # Formato: VENT-YYYYMMDD-00001
        fecha = datetime.now().strftime('%Y%m%d')
        
        # Buscar última venta del día
        ultima_venta = Venta.query.filter(
            Venta.numero_venta.like(f'VENT-{fecha}-%')
        ).order_by(Venta.id_venta.desc()).first()
        
        if ultima_venta:
            ultimo_numero = int(ultima_venta.numero_venta.split('-')[-1])
            nuevo_numero = ultimo_numero + 1
        else:
            nuevo_numero = 1
        
        return f"VENT-{fecha}-{nuevo_numero:05d}"


class DetalleVenta(db.Model):
    """
    Tabla: detalle_ventas
    Detalle de productos en cada venta
    """
    __tablename__ = 'detalle_ventas'
    
    id_detalle_venta = db.Column(db.Integer, primary_key=True)
    id_venta = db.Column(db.Integer, db.ForeignKey('ventas.id_venta'), nullable=False)
    id_producto = db.Column(db.Integer, db.ForeignKey('productos.id_producto'), nullable=False)
    id_variante = db.Column(db.Integer, db.ForeignKey('producto_variantes.id_variante'))
    id_lote = db.Column(db.Integer, db.ForeignKey('producto_lotes.id_lote'))
    cantidad = db.Column(db.Integer, nullable=False)
    precio_unitario = db.Column(db.Numeric(10, 2), nullable=False)
    descuento = db.Column(db.Numeric(10, 2), default=0)
    subtotal = db.Column(db.Numeric(10, 2), nullable=False)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    usuario_creacion = db.Column(db.String(100))
    
    # Relaciones
    detalles_devoluciones = db.relationship('DetalleDevolucion', backref='detalle_venta', lazy=True)
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_detalle_venta': self.id_detalle_venta,
            'id_venta': self.id_venta,
            'producto': self.producto.to_dict() if self.producto else None,
            'variante': self.variante.to_dict() if self.variante else None,
            'lote': self.lote.to_dict() if self.lote else None,
            'cantidad': self.cantidad,
            'precio_unitario': float(self.precio_unitario),
            'descuento': float(self.descuento),
            'subtotal': float(self.subtotal),
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }


class Devolucion(db.Model):
    """
    Tabla: devoluciones
    Registros de devoluciones de productos
    """
    __tablename__ = 'devoluciones'
    
    id_devolucion = db.Column(db.Integer, primary_key=True)
    numero_devolucion = db.Column(db.String(50), unique=True, nullable=False)
    id_venta = db.Column(db.Integer, db.ForeignKey('ventas.id_venta'), nullable=False)
    id_usuario = db.Column(db.Integer, db.ForeignKey('usuarios.id_usuario'), nullable=False)
    fecha_devolucion = db.Column(db.DateTime, default=datetime.utcnow)
    motivo = db.Column(db.String(500), nullable=False)
    total_devolucion = db.Column(db.Numeric(10, 2), nullable=False)
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    usuario_creacion = db.Column(db.String(100))
    
    # Relaciones
    detalles = db.relationship('DetalleDevolucion', backref='devolucion', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self, include_detalles=False):
        """Convierte el objeto a diccionario para JSON"""
        data = {
            'id_devolucion': self.id_devolucion,
            'numero_devolucion': self.numero_devolucion,
            'venta': self.venta.to_dict() if self.venta else None,
            'usuario': {
                'id_usuario': self.usuario.id_usuario,
                'nombre_completo': f"{self.usuario.nombres} {self.usuario.apellidos}"
            } if self.usuario else None,
            'fecha_devolucion': self.fecha_devolucion.isoformat() if self.fecha_devolucion else None,
            'motivo': self.motivo,
            'total_devolucion': float(self.total_devolucion),
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
        
        if include_detalles:
            data['detalles'] = [d.to_dict() for d in self.detalles]
        
        return data
    
    @staticmethod
    def generar_numero_devolucion():
        """Genera un número único de devolución"""
        # Formato: DEV-YYYYMMDD-00001
        fecha = datetime.now().strftime('%Y%m%d')
        
        ultima_devolucion = Devolucion.query.filter(
            Devolucion.numero_devolucion.like(f'DEV-{fecha}-%')
        ).order_by(Devolucion.id_devolucion.desc()).first()
        
        if ultima_devolucion:
            ultimo_numero = int(ultima_devolucion.numero_devolucion.split('-')[-1])
            nuevo_numero = ultimo_numero + 1
        else:
            nuevo_numero = 1
        
        return f"DEV-{fecha}-{nuevo_numero:05d}"


class DetalleDevolucion(db.Model):
    """
    Tabla: detalle_devoluciones
    Detalle de productos devueltos
    """
    __tablename__ = 'detalle_devoluciones'
    
    id_detalle_devolucion = db.Column(db.Integer, primary_key=True)
    id_devolucion = db.Column(db.Integer, db.ForeignKey('devoluciones.id_devolucion'), nullable=False)
    id_detalle_venta = db.Column(db.Integer, db.ForeignKey('detalle_ventas.id_detalle_venta'), nullable=False)
    cantidad_devuelta = db.Column(db.Integer, nullable=False)
    subtotal = db.Column(db.Numeric(10, 2), nullable=False)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    usuario_creacion = db.Column(db.String(100))
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_detalle_devolucion': self.id_detalle_devolucion,
            'id_devolucion': self.id_devolucion,
            'detalle_venta': self.detalle_venta.to_dict() if self.detalle_venta else None,
            'cantidad_devuelta': self.cantidad_devuelta,
            'subtotal': float(self.subtotal),
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }