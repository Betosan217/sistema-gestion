"""
Archivo principal para ejecutar la aplicación Flask.
MODIFICADO PARA SOPORTAR CONFIGURACIÓN DINÁMICA
"""

import os
import sys
from app import create_app
from dotenv import load_dotenv

# Importar el gestor de configuración
try:
    from app.utils.config_manager import ConfigManager
except ImportError:
    ConfigManager = None

# Si estamos en un ejecutable de PyInstaller
if getattr(sys, 'frozen', False):
    bundle_dir = sys._MEIPASS
    
    # Intentar cargar configuración desde AppData
    if ConfigManager:
        config_mgr = ConfigManager()
        custom_config = config_mgr.get_env_from_config()
        
        if custom_config:
            # Aplicar configuración personalizada
            for key, value in custom_config.items():
                os.environ[key] = value
            print("[OK] Configuracion cargada desde AppData")
        else:
            # Usar .env por defecto (del bundle)
            env_path = os.path.join(bundle_dir, '.env')
            if os.path.exists(env_path):
                load_dotenv(env_path)
                print("[OK] Usando configuracion por defecto")
    else:
        # Fallback al .env del bundle
        env_path = os.path.join(bundle_dir, '.env')
        if os.path.exists(env_path):
            load_dotenv(env_path)
else:
    # Estamos en desarrollo
    load_dotenv()

# Crear la aplicación
env = os.environ.get('FLASK_ENV', 'development')
app = create_app(env)

if __name__ == '__main__':
    host = os.environ.get('FLASK_HOST', '127.0.0.1')
    port = int(os.environ.get('FLASK_PORT', 5000))
    
    is_production = getattr(sys, 'frozen', False)
    debug_mode = not is_production
    
    print(f"\n{'='*60}")
    print(f"[INICIO] Servidor Flask iniciando en http://{host}:{port}")
    print(f"[INFO] Modo: {'Produccion (Empaquetado)' if is_production else 'Desarrollo'}")
    print(f"{'='*60}\n")
    
    app.run(
        host=host,
        port=port,
        debug=debug_mode,
        use_reloader=False
    )