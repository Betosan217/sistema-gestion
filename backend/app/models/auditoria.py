"""
Modelo de auditoría del sistema.
Registra todas las operaciones importantes.
"""

from app import db
from datetime import datetime

class Auditoria(db.Model):
    """
    Tabla: auditoria
    Registro de todas las operaciones del sistema
    """
    __tablename__ = 'auditoria'
    
    id_auditoria = db.Column(db.Integer, primary_key=True)
    tabla_afectada = db.Column(db.String(100), nullable=False)
    id_registro = db.Column(db.Integer, nullable=False)
    tipo_operacion = db.Column(db.String(20), nullable=False)  # INSERT, UPDATE, DELETE
    usuario = db.Column(db.String(100), nullable=False)
    fecha_operacion = db.Column(db.DateTime, default=datetime.utcnow)
    datos_anteriores = db.Column(db.Text)  # JSON con datos antes del cambio
    datos_nuevos = db.Column(db.Text)  # JSON con datos después del cambio
    ip_address = db.Column(db.String(50))
    
    def to_dict(self):
        """Convierte el objeto a diccionario para JSON"""
        return {
            'id_auditoria': self.id_auditoria,
            'tabla_afectada': self.tabla_afectada,
            'id_registro': self.id_registro,
            'tipo_operacion': self.tipo_operacion,
            'usuario': self.usuario,
            'fecha_operacion': self.fecha_operacion.isoformat() if self.fecha_operacion else None,
            'datos_anteriores': self.datos_anteriores,
            'datos_nuevos': self.datos_nuevos,
            'ip_address': self.ip_address
        }
    
    @staticmethod
    def registrar(tabla, id_registro, tipo_operacion, usuario, datos_anteriores=None, datos_nuevos=None, ip=None):
        """
        Método estático para registrar una operación en auditoría
        
        Args:
            tabla: Nombre de la tabla afectada
            id_registro: ID del registro afectado
            tipo_operacion: INSERT, UPDATE, DELETE
            usuario: Usuario que realizó la operación
            datos_anteriores: Datos antes del cambio (JSON string)
            datos_nuevos: Datos después del cambio (JSON string)
            ip: Dirección IP del usuario
        """
        import json
        
        auditoria = Auditoria(
            tabla_afectada=tabla,
            id_registro=id_registro,
            tipo_operacion=tipo_operacion,
            usuario=usuario,
            datos_anteriores=json.dumps(datos_anteriores) if datos_anteriores else None,
            datos_nuevos=json.dumps(datos_nuevos) if datos_nuevos else None,
            ip_address=ip
        )
        
        db.session.add(auditoria)
        db.session.commit()