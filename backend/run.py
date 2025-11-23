"""
Archivo principal para ejecutar la aplicación Flask.
Este archivo inicializa y ejecuta el servidor de desarrollo.
MODIFICADO PARA SOPORTAR ELECTRON
"""

import os
import sys
from app import create_app
from dotenv import load_dotenv

# Si estamos en un ejecutable de PyInstaller
if getattr(sys, 'frozen', False):
    # Estamos en un ejecutable empaquetado
    bundle_dir = sys._MEIPASS
    # Cargar .env desde el directorio del ejecutable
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
    # Obtener host y puerto de las variables de entorno
    host = os.environ.get('FLASK_HOST', '127.0.0.1')
    port = int(os.environ.get('FLASK_PORT', 5000))
    
    # Determinar si estamos en producción (empaquetado)
    is_production = getattr(sys, 'frozen', False)
    debug_mode = not is_production
    
    # Ejecutar el servidor
    print(f"\n{'='*60}")
    print(f"🚀 Servidor Flask iniciando en http://{host}:{port}")
    print(f"📦 Modo: {'Producción (Empaquetado)' if is_production else 'Desarrollo'}")
    print(f"{'='*60}\n")
    
    app.run(
        host=host,
        port=port,
        debug=debug_mode,
        use_reloader=False  # Desactivar reloader en producción
    )