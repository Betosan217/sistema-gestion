"""
Archivo principal para ejecutar la aplicación Flask.
Este archivo inicializa y ejecuta el servidor de desarrollo.
"""

import os
from app import create_app
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Crear la aplicación usando la configuración de desarrollo
app = create_app('development')

if __name__ == '__main__':
    # Obtener host y puerto de las variables de entorno
    host = os.environ.get('FLASK_HOST', '127.0.0.1')
    port = int(os.environ.get('FLASK_PORT', 5000))
    
    # Ejecutar el servidor de desarrollo
    print(f"\n{'='*60}")
    print(f"🚀 Servidor Flask iniciando en http://{host}:{port}")
    print(f"{'='*60}\n")
    
    app.run(
        host=host,
        port=port,
        debug=True
    )