"""
Modelo de cierres de caja.
"""

from app import db
from datetime import datetime

class CierreCaja(db.Model):
    """
    Tabla: cierres_caja
    Registros de cierres de caja diarios
    """
    __tablename__ = 'cierres_caja'
    
    id_cierre = db.Column(db.Integer, primary_key=True)
    numero_cierre = db.Column(db.String(50), unique=True, nullable=False)
    id_usuario = db.Column(db.Integer, db.ForeignKey('usuarios.id_usuario'), nullable=False)
    fecha_apertura = db.Column(db.DateTime, nullable=False)
    fecha_cierre = db.Column(db.DateTime, default=None, nullable=True)
    monto_inicial = db.Column(db.Numeric(10, 2), nullable=False, default=0)
    total_efectivo = db.Column(db.Numeric(10, 2), nullable=False, default=0)
    total_ventas = db.Column(db.Numeric(10, 2), nullable=False, default=0)
    total_compras = db.Column(db.Numeric(10, 2), nullable=False, default=0)
    total_gastos = db.Column(db.Numeric(10, 2), nullable=False, default=0)
    total_devoluciones = db.Column(db.Numeric(10, 2), nullable=False, default=0)
    diferencia = db.Column(db.Numeric(10, 2), nullable=False, default=0)
    observaciones = db.Column(db.String(500))
    activo = db.Column(db.Boolean, default=True)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    usuario_creacion = db.Column(db.String(100))
    
    
    def to_dict(self):
    
        try:
            usuario_dict = None
            if self.usuario:
                usuario_dict = {
                    'id_usuario': self.usuario.id_usuario,
                    'nombre_completo': f"{self.usuario.nombres} {self.usuario.apellidos}"
                }
        except Exception as e:
            print(f"⚠️ Error al obtener usuario del cierre: {e}")
            usuario_dict = None
        
        return {
            'id_cierre': self.id_cierre,
            'numero_cierre': self.numero_cierre,
            'usuario': usuario_dict,
            'fecha_apertura': self.fecha_apertura.isoformat() if self.fecha_apertura else None,
            'fecha_cierre': self.fecha_cierre.isoformat() if self.fecha_cierre else None,
            'esta_cerrado': self.fecha_cierre is not None,
            'monto_inicial': float(self.monto_inicial),
            'total_efectivo': float(self.total_efectivo),
            'total_ventas': float(self.total_ventas),
            'total_compras': float(self.total_compras),
            'total_gastos': float(self.total_gastos) if self.total_gastos else 0,
            'total_devoluciones': float(self.total_devoluciones),
            'diferencia': float(self.diferencia),
            'observaciones': self.observaciones,
            'activo': self.activo,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None
        }
    
    @staticmethod
    def generar_numero_cierre():
        """Genera un número único de cierre"""
        fecha = datetime.now().strftime('%Y%m%d')
        
        ultimo_cierre = CierreCaja.query.filter(
            CierreCaja.numero_cierre.like(f'CIERRE-{fecha}-%')
        ).order_by(CierreCaja.id_cierre.desc()).first()
        
        if ultimo_cierre:
            ultimo_numero = int(ultimo_cierre.numero_cierre.split('-')[-1])
            nuevo_numero = ultimo_numero + 1
        else:
            nuevo_numero = 1
        
        return f"CIERRE-{fecha}-{nuevo_numero:05d}"