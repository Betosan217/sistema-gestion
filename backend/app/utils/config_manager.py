"""
Gestor de configuración para Verax
Maneja la configuración de base de datos en AppData
"""
import os
import json
from pathlib import Path

class ConfigManager:
    def __init__(self):
        # Ruta de configuración en AppData
        self.config_dir = Path(os.getenv('APPDATA')) / 'Verax'
        self.config_file = self.config_dir / 'config.json'
        self.config_dir.mkdir(parents=True, exist_ok=True)
    
    def config_exists(self):
        """Verifica si existe configuración"""
        return self.config_file.exists()
    
    def save_config(self, config_data):
        """Guarda la configuración"""
        try:
            with open(self.config_file, 'w') as f:
                json.dump(config_data, f, indent=4)
            return True
        except Exception as e:
            print(f"[ERROR] al guardar config: {e}")
            return False
    
    def load_config(self):
        """Carga la configuración"""
        try:
            if self.config_exists():
                with open(self.config_file, 'r') as f:
                    return json.load(f)
            return None
        except Exception as e:
            print(f"[ERROR] al cargar config: {e}")
            return None
    
    def delete_config(self):
        """Elimina la configuración (para reconfigurar)"""
        try:
            if self.config_exists():
                self.config_file.unlink()
            return True
        except Exception as e:
            print(f"[ERROR] al eliminar config: {e}")
            return False
    
    def get_env_from_config(self):
        """Convierte la config a variables de entorno"""
        config = self.load_config()
        if config:
            return {
                'DB_SERVER': config.get('db_server', 'localhost'),
                'DB_NAME': config.get('db_name', 'sistema_gestion_db'),
                'DB_USER': config.get('db_user', 'sa'),
                'DB_PASSWORD': config.get('db_password', ''),
                'DB_DRIVER': config.get('db_driver', 'ODBC Driver 17 for SQL Server'),
                'GROQ_API_KEY': config.get('groq_api_key', ''),
            }
        return None