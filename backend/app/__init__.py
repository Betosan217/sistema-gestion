"""
Factory de la aplicación Flask.
Aquí se inicializan todas las extensiones y se registran las rutas.
"""

from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from config import config

# Inicializar extensiones
db = SQLAlchemy()
jwt = JWTManager()
bcrypt = Bcrypt()

def create_app(config_name='development'):
    """
    Factory pattern para crear la aplicación Flask.
    
    Args:
        config_name (str): Nombre de la configuración a usar ('development', 'production')
    
    Returns:
        Flask: Instancia de la aplicación Flask configurada
    """
    
        
    app = Flask(__name__)
    
    # Cargar configuración
    app.config.from_object(config[config_name])
    
    # Inicializar extensiones con la app
    db.init_app(app)
    jwt.init_app(app)
    bcrypt.init_app(app)
    
    # CORS - Permitir TODO durante desarrollo
    CORS(app)
    
    with app.app_context():
        # Importar modelos
        from app.models import (
            Usuario, Rol, Cliente, Proveedor, Empleado,
            Producto, Categoria, ProductoVariante, ProductoLote,
            Compra, DetalleCompra, Venta, DetalleVenta,
            Devolucion, DetalleDevolucion, CierreCaja, Auditoria,
            GastoOperativo
        )
        
        # Crear todas las tablas
        db.create_all()
        print("Modelos cargados correctamente")
        
        # Registrar blueprints
        from app.routes.auth import bp as auth_bp
        from app.routes.categorias import bp as categorias_bp
        from app.routes.productos import bp as productos_bp
        from app.routes.clientes import bp as clientes_bp
        from app.routes.proveedores import bp as proveedores_bp
        from app.routes.empleados import bp as empleados_bp
        from app.routes.compras import bp as compras_bp
        from app.routes.ventas import bp as ventas_bp
        from app.routes.caja import bp as caja_bp
        from app.routes.gastos import bp as gastos_bp
        from app.routes.reportes import bp as reportes_bp
        from app.routes.pos import bp as pos_bp
        from app.routes.config import bp as config_bp
       
        
        

        app.register_blueprint(auth_bp)
        app.register_blueprint(categorias_bp)
        app.register_blueprint(productos_bp)
        app.register_blueprint(clientes_bp)
        app.register_blueprint(proveedores_bp)
        app.register_blueprint(empleados_bp)
        app.register_blueprint(compras_bp)
        app.register_blueprint(ventas_bp)
        app.register_blueprint(caja_bp)
        app.register_blueprint(gastos_bp)
        app.register_blueprint(reportes_bp)
        app.register_blueprint(pos_bp)
        app.register_blueprint(config_bp)
        
        print("Rutas registradas correctamente")
    
    # Ruta de prueba
    @app.route('/')
    def index():
        return {
            'mensaje': 'API del Sistema de Gestión de Negocios',
            'version': '1.0',
            'estado': 'activo',
            'endpoints': {
                'auth': '/api/auth',
                'categorias': '/api/categorias',
                'productos': '/api/productos',
                'clientes': '/api/clientes',
                'proveedores': '/api/proveedores',
                'empleados': '/api/empleados',
                'compras': '/api/compras',
                'ventas': '/api/ventas',
                'caja': '/api/caja',
                'gastos': '/api/gastos',
                'reportes': '/api/reportes'
            }
        }
    
    @app.route('/health')
    def health():
        """Endpoint para verificar que el servidor está funcionando"""
        return {'status': 'ok', 'message': 'Servidor funcionando correctamente'}
    
    @app.route('/test-db')
    def test_db():
        """Endpoint para probar la conexión a la base de datos"""
        try:
            roles = Rol.query.all()
            return {
                'status': 'ok',
                'message': 'Conexión a base de datos exitosa',
                'roles_count': len(roles),
                'roles': [r.to_dict() for r in roles]
            }
        except Exception as e:
            return {
                'status': 'error',
                'message': f'Error de conexión: {str(e)}'
            }, 500  
    return app