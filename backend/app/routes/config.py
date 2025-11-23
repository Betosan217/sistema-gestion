"""
Rutas para configuración inicial de Verax
"""
from flask import Blueprint, request, jsonify
from app.utils.config_manager import ConfigManager
from app.utils.responses import success_response, error_response
import pyodbc

bp = Blueprint('config', __name__, url_prefix='/api/config')

@bp.route('/check', methods=['GET'])
def check_config():
    """Verifica si existe configuración"""
    try:
        config_mgr = ConfigManager()
        exists = config_mgr.config_exists()
        
        return jsonify({
            'success': True,
            'configured': exists
        })
    except Exception as e:
        return error_response(f'Error al verificar configuracion: {str(e)}')

@bp.route('/test', methods=['POST'])
def test_connection():
    """Prueba la conexión a la base de datos"""
    try:
        data = request.get_json()
        
        db_server = data.get('db_server')
        db_name = data.get('db_name')
        db_user = data.get('db_user')
        db_password = data.get('db_password')
        db_driver = data.get('db_driver', 'ODBC Driver 17 for SQL Server')
        
        # Construir connection string
        conn_str = (
            f'DRIVER={{{db_driver}}};'
            f'SERVER={db_server};'
            f'DATABASE={db_name};'
            f'UID={db_user};'
            f'PWD={db_password}'
        )
        
        # Intentar conectar
        conn = pyodbc.connect(conn_str, timeout=5)
        conn.close()
        
        return success_response('Conexion exitosa', {'connection_ok': True})
        
    except pyodbc.Error as e:
        return error_response(f'Error de conexion: {str(e)}')
    except Exception as e:
        return error_response(f'Error: {str(e)}')

@bp.route('/save', methods=['POST'])
def save_config():
    """Guarda la configuración"""
    try:
        data = request.get_json()
        
        config_mgr = ConfigManager()
        
        config_data = {
            'db_server': data.get('db_server'),
            'db_name': data.get('db_name'),
            'db_user': data.get('db_user'),
            'db_password': data.get('db_password'),
            'db_driver': data.get('db_driver', 'ODBC Driver 17 for SQL Server'),
            'groq_api_key': data.get('groq_api_key', ''),
        }
        
        if config_mgr.save_config(config_data):
            return success_response('Configuracion guardada correctamente')
        else:
            return error_response('Error al guardar la configuracion')
            
    except Exception as e:
        return error_response(f'Error: {str(e)}')

@bp.route('/delete', methods=['DELETE'])
def delete_config():
    """Elimina la configuración (para reconfigurar)"""
    try:
        config_mgr = ConfigManager()
        if config_mgr.delete_config():
            return success_response('Configuracion eliminada correctamente')
        else:
            return error_response('Error al eliminar la configuracion')
    except Exception as e:
        return error_response(f'Error: {str(e)}')