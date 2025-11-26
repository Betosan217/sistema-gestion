"""
Modelo de Empleados del negocio.
"""
from app import db
from datetime import datetime

class Empleado(db.Model):
    """
    Tabla: empleados
    Almacena información de empleados
    """
    __tablename__ = 'empleados'
    
    id_empleado = db.Column(db.Integer, primary_key=True)
    codigo_empleado = db.Column(db.String(20), unique=True, nullable=False)
    # Remover unique=True porque se maneja con índice filtrado en SQL Server
    id_usuario = db.Column(db.Integer, db.ForeignKey('usuarios.id_usuario'))
    nombres = db.Column(db.String(100), nullable=False)
    apellidos = db.Column(db.String(100), nullable=False)
    dpi = db.Column(db.String(20), unique=True, nullable=False)
    telefono = db.Column(db.String(20))
    email = db.Column(db.String(255))
    direccion = db.Column(db.String(500))
    puesto = db.Column(db.String(100))
    salario = db.Column(db.Numeric(10, 2))
    fecha_contratacion = db.Column(db.Date)
    activo = db.Column(db.Boolean, default=True)
    
    # CORRECCIÓN: Cambiar datetime.utcnow por datetime.utcnow()
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    fecha_eliminacion = db.Column(db.DateTime)
    
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    def to_dict(self, include_salario=False):
        """Convierte el objeto a diccionario para JSON"""
        data = {
            'id_empleado': self.id_empleado,
            'codigo_empleado': self.codigo_empleado,
            'nombres': self.nombres,
            'apellidos': self.apellidos,
            'nombre_completo': f"{self.nombres} {self.apellidos}",
            'dpi': self.dpi,
            'telefono': self.telefono,
            'email': self.email,
            'direccion': self.direccion,
            'puesto': self.puesto,
            'fecha_contratacion': self.fecha_contratacion.isoformat() if self.fecha_contratacion else None,
            'activo': self.activo,
            'tiene_usuario': self.id_usuario is not None,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
        
        if include_salario:
            data['salario'] = float(self.salario) if self.salario else None
        
        return data
    
    @staticmethod
    def generar_codigo():
        """Genera un código único para el empleado"""
        ultimo_empleado = Empleado.query.order_by(Empleado.id_empleado.desc()).first()
        if ultimo_empleado:
            
            try:
                ultimo_numero = int(ultimo_empleado.codigo_empleado.replace('EMP-', ''))
                nuevo_numero = ultimo_numero + 1
            except (ValueError, AttributeError):
                nuevo_numero = 1
        else:
            nuevo_numero = 1
        return f"EMP-{nuevo_numero:06d}"