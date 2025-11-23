"""
Modelos relacionados con productos, categorías, variantes y lotes.
"""

from app import db
from datetime import datetime

class Categoria(db.Model):
    """
    Tabla: categorias
    Categorías de productos
    """
    __tablename__ = 'categorias'
    
    id_categoria = db.Column(db.Integer, primary_key=True)
    codigo_categoria = db.Column(db.String(20), unique=True, nullable=False)
    nombre_categoria = db.Column(db.String(100), nullable=False)
    descripcion = db.Column(db.String(255))
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    fecha_eliminacion = db.Column(db.DateTime)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # Relaciones
    productos = db.relationship('Producto', backref='categoria', lazy=True)
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_categoria': self.id_categoria,
            'codigo_categoria': self.codigo_categoria,
            'nombre_categoria': self.nombre_categoria,
            'descripcion': self.descripcion,
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
    
    @staticmethod
    def generar_codigo():
        """Genera un código único para la categoría"""
        ultima_categoria = Categoria.query.order_by(Categoria.id_categoria.desc()).first()
        if ultima_categoria:
            ultimo_numero = int(ultima_categoria.codigo_categoria.replace('CAT-', ''))
            nuevo_numero = ultimo_numero + 1
        else:
            nuevo_numero = 1
        return f"CAT-{nuevo_numero:04d}"


class Producto(db.Model):
    """
    Tabla: productos
    Productos del inventario
    """
    __tablename__ = 'productos'
    
    id_producto = db.Column(db.Integer, primary_key=True)
    codigo_producto = db.Column(db.String(50), unique=True, nullable=False)
    nombre_producto = db.Column(db.String(255), nullable=False)
    descripcion = db.Column(db.String(500))
    id_categoria = db.Column(db.Integer, db.ForeignKey('categorias.id_categoria'), nullable=False)
    precio_compra = db.Column(db.Numeric(10, 2), nullable=False)
    precio_venta = db.Column(db.Numeric(10, 2), nullable=False)
    stock_minimo = db.Column(db.Integer, default=0)
    stock_actual = db.Column(db.Integer, default=0)
    tiene_variantes = db.Column(db.Boolean, default=False)
    requiere_lote = db.Column(db.Boolean, default=False)
    requiere_vencimiento = db.Column(db.Boolean, default=False)
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    fecha_eliminacion = db.Column(db.DateTime)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # Relaciones
    variantes = db.relationship('ProductoVariante', backref='producto', lazy=True, cascade='all, delete-orphan')
    lotes = db.relationship('ProductoLote', backref='producto', lazy=True, cascade='all, delete-orphan')
    detalles_compras = db.relationship('DetalleCompra', backref='producto', lazy=True)
    detalles_ventas = db.relationship('DetalleVenta', backref='producto', lazy=True)
    
    def to_dict(self, include_variantes=False, include_lotes=False):
        """Convierte el objeto a diccionario para JSON"""
        data = {
            'id_producto': self.id_producto,
            'codigo_producto': self.codigo_producto,
            'nombre_producto': self.nombre_producto,
            'descripcion': self.descripcion,
            'categoria': self.categoria.to_dict() if self.categoria else None,
            'precio_compra': float(self.precio_compra),
            'precio_venta': float(self.precio_venta),
            'stock_minimo': self.stock_minimo,
            'stock_actual': self.stock_actual,
            'tiene_variantes': self.tiene_variantes,
            'requiere_lote': self.requiere_lote,
            'requiere_vencimiento': self.requiere_vencimiento,
            'activo': self.activo,
            'bajo_stock': self.stock_actual <= self.stock_minimo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
        
        if include_variantes and self.tiene_variantes:
            data['variantes'] = [v.to_dict() for v in self.variantes if v.activo]
        
        if include_lotes and self.requiere_lote:
            data['lotes'] = [l.to_dict() for l in self.lotes if l.activo and l.cantidad_actual > 0]
        
        return data
    
    @staticmethod
    def generar_codigo():
        """Genera un código único para el producto"""
        ultimo_producto = Producto.query.order_by(Producto.id_producto.desc()).first()
        if ultimo_producto:
            ultimo_numero = int(ultimo_producto.codigo_producto.replace('PROD-', ''))
            nuevo_numero = ultimo_numero + 1
        else:
            nuevo_numero = 1
        return f"PROD-{nuevo_numero:06d}"


class ProductoVariante(db.Model):
    """
    Tabla: producto_variantes
    Variantes de productos (tallas, colores, etc.)
    """
    __tablename__ = 'producto_variantes'
    
    id_variante = db.Column(db.Integer, primary_key=True)
    id_producto = db.Column(db.Integer, db.ForeignKey('productos.id_producto'), nullable=False)
    nombre_variante = db.Column(db.String(100), nullable=False)
    codigo_variante = db.Column(db.String(50), unique=True, nullable=False)
    precio_adicional = db.Column(db.Numeric(10, 2), default=0)
    stock_actual = db.Column(db.Integer, default=0)
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # Relaciones
    lotes = db.relationship('ProductoLote', backref='variante', lazy=True)
    detalles_compras = db.relationship('DetalleCompra', backref='variante', lazy=True)
    detalles_ventas = db.relationship('DetalleVenta', backref='variante', lazy=True)
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_variante': self.id_variante,
            'id_producto': self.id_producto,
            'nombre_variante': self.nombre_variante,
            'codigo_variante': self.codigo_variante,
            'precio_adicional': float(self.precio_adicional),
            'stock_actual': self.stock_actual,
            'precio_final': float(self.producto.precio_venta + self.precio_adicional),
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
    
    @staticmethod
    def generar_codigo(id_producto, nombre_variante):
        """Genera un código único para la variante"""
        # Formato: PROD-000001-VAR-TALLAM
        producto = Producto.query.get(id_producto)
        if producto:
            # Tomar las primeras 5 letras de la variante (sin espacios)
            sufijo = nombre_variante.replace(' ', '').upper()[:5]
            return f"{producto.codigo_producto}-VAR-{sufijo}"
        return None


class ProductoLote(db.Model):
    """
    Tabla: producto_lotes
    Lotes de productos con fechas de vencimiento
    """
    __tablename__ = 'producto_lotes'
    
    id_lote = db.Column(db.Integer, primary_key=True)
    id_producto = db.Column(db.Integer, db.ForeignKey('productos.id_producto'), nullable=False)
    id_variante = db.Column(db.Integer, db.ForeignKey('producto_variantes.id_variante'))
    numero_lote = db.Column(db.String(50), nullable=False)
    fecha_fabricacion = db.Column(db.Date)
    fecha_vencimiento = db.Column(db.Date)
    cantidad_inicial = db.Column(db.Integer, nullable=False)
    cantidad_actual = db.Column(db.Integer, nullable=False)
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # Relaciones
    detalles_compras = db.relationship('DetalleCompra', backref='lote', lazy=True)
    detalles_ventas = db.relationship('DetalleVenta', backref='lote', lazy=True)
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        # Calcular días para vencimiento
        dias_vencimiento = None
        esta_vencido = False
        if self.fecha_vencimiento:
            diferencia = (self.fecha_vencimiento - datetime.now().date()).days
            dias_vencimiento = diferencia
            esta_vencido = diferencia < 0
        
        return {
            'id_lote': self.id_lote,
            'id_producto': self.id_producto,
            'id_variante': self.id_variante,
            'numero_lote': self.numero_lote,
            'fecha_fabricacion': self.fecha_fabricacion.isoformat() if self.fecha_fabricacion else None,
            'fecha_vencimiento': self.fecha_vencimiento.isoformat() if self.fecha_vencimiento else None,
            'cantidad_inicial': self.cantidad_inicial,
            'cantidad_actual': self.cantidad_actual,
            'dias_vencimiento': dias_vencimiento,
            'esta_vencido': esta_vencido,
            'proximo_vencer': dias_vencimiento is not None and 0 <= dias_vencimiento <= 30,
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
    
    @staticmethod
    def generar_numero_lote(id_producto):
        """Genera un número único de lote"""
        # Formato: LOTE-YYYYMMDD-PROD000001-001
        from datetime import datetime
        fecha = datetime.now().strftime('%Y%m%d')
        producto = Producto.query.get(id_producto)
        
        if producto:
            # Contar lotes existentes del producto
            count = ProductoLote.query.filter_by(id_producto=id_producto).count()
            return f"LOTE-{fecha}-{producto.codigo_producto}-{count+1:03d}"
        return None