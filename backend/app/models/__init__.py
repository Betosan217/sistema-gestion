"""
Paquete de modelos de la base de datos.
Importa todos los modelos para uso en la aplicación.
"""

from app.models.usuario import Usuario, Rol
from app.models.cliente import Cliente
from app.models.proveedor import Proveedor
from app.models.empleado import Empleado
from app.models.producto import Producto, Categoria, ProductoVariante, ProductoLote
from app.models.compra import Compra, DetalleCompra
from app.models.venta import Venta, DetalleVenta, Devolucion, DetalleDevolucion
from app.models.caja import CierreCaja
from app.models.auditoria import Auditoria
from app.models.gasto import GastoOperativo

__all__ = [
    'Usuario', 'Rol',
    'Cliente',
    'Proveedor',
    'Empleado',
    'Producto', 'Categoria', 'ProductoVariante', 'ProductoLote',
    'Compra', 'DetalleCompra',
    'Venta', 'DetalleVenta', 'Devolucion', 'DetalleDevolucion',
    'CierreCaja',
    'Auditoria',
    'GastoOperativo'
]