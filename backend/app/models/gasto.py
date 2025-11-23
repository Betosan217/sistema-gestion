"""
Modelo de Gastos Operativos del negocio.
"""

from app import db
from datetime import datetime

class GastoOperativo(db.Model):
    """
    Tabla: gastos_operativos
    Almacena gastos operativos del negocio (luz, agua, limpieza, etc.)
    """
    __tablename__ = 'gastos_operativos'
    
    id_gasto = db.Column(db.Integer, primary_key=True)
    numero_gasto = db.Column(db.String(50), unique=True, nullable=False)
    id_usuario = db.Column(db.Integer, db.ForeignKey('usuarios.id_usuario'), nullable=False)
    fecha_gasto = db.Column(db.DateTime, default=datetime.utcnow)
    concepto = db.Column(db.String(255), nullable=False)
    categoria = db.Column(db.String(50), nullable=False)
    monto = db.Column(db.Numeric(10, 2), nullable=False)
    observaciones = db.Column(db.String(500))
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_modificacion = db.Column(db.DateTime, onupdate=datetime.utcnow)
    fecha_eliminacion = db.Column(db.DateTime)
    usuario_creacion = db.Column(db.String(100))
    usuario_modificacion = db.Column(db.String(100))
    
    # ✅ AGREGA ESTA RELACIÓN
    usuario = db.relationship('Usuario', foreign_keys=[id_usuario], backref='gastos_operativos')
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_gasto': self.id_gasto,
            'numero_gasto': self.numero_gasto,
            'usuario': {
                'id_usuario': self.usuario.id_usuario,
                'nombre_completo': f"{self.usuario.nombres} {self.usuario.apellidos}"
            } if self.usuario else None,
            'fecha_gasto': self.fecha_gasto.isoformat() if self.fecha_gasto else None,
            'concepto': self.concepto,
            'categoria': self.categoria,
            'monto': float(self.monto),
            'observaciones': self.observaciones,
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
    
    @staticmethod
    def generar_numero_gasto():
        """Genera un número único para el gasto"""
        # Formato: GASTO-YYYYMMDD-00001
        fecha = datetime.now().strftime('%Y%m%d')
        
        ultimo_gasto = GastoOperativo.query.filter(
            GastoOperativo.numero_gasto.like(f'GASTO-{fecha}-%')
        ).order_by(GastoOperativo.id_gasto.desc()).first()
        
        if ultimo_gasto:
            ultimo_numero = int(ultimo_gasto.numero_gasto.split('-')[-1])
            nuevo_numero = ultimo_numero + 1
        else:
            nuevo_numero = 1
        
        return f"GASTO-{fecha}-{nuevo_numero:05d}"