import os
from dotenv import load_dotenv
from urllib.parse import quote_plus

# Cargar variables de entorno
load_dotenv()

class Config:
    """
    Clase de configuración principal para la aplicación Flask.
    Carga todas las variables de entorno necesarias.
    """
    
    # Configuración general de Flask
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'clave-super-secreta-desarrollo'
    
    # Configuración de JWT
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'jwt-super-secreto-desarrollo'
    JWT_ACCESS_TOKEN_EXPIRES = 3600  # 1 hora en segundos
    JWT_TOKEN_LOCATION = ['headers']
    JWT_HEADER_NAME = 'Authorization'
    JWT_HEADER_TYPE = 'Bearer'
    
    # Configuración de la base de datos SQL Server
    DB_SERVER = os.environ.get('DB_SERVER', 'localhost')
    DB_NAME = os.environ.get('DB_NAME', 'sistema_gestion_db')
    DB_USER = os.environ.get('DB_USER', 'sa')
    DB_PASSWORD = os.environ.get('DB_PASSWORD', '')
    DB_DRIVER = os.environ.get('DB_DRIVER', 'ODBC Driver 17 for SQL Server')
    
    # Construir cadena de conexión para SQL Server
    # quote_plus codifica caracteres especiales en la contraseña
    params = quote_plus(
        f'DRIVER={{{DB_DRIVER}}};'
        f'SERVER={DB_SERVER};'
        f'DATABASE={DB_NAME};'
        f'UID={DB_USER};'
        f'PWD={DB_PASSWORD};'
        f'TrustServerCertificate=yes;'
    )
    
    SQLALCHEMY_DATABASE_URI = f'mssql+pyodbc:///?odbc_connect={params}'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ECHO = True  # Muestra las consultas SQL en consola (útil para desarrollo)
    
    # Configuración de CORS (para comunicación con React)
    CORS_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173']

class DevelopmentConfig(Config):
    """Configuración para ambiente de desarrollo"""
    DEBUG = True
    TESTING = False

class ProductionConfig(Config):
    """Configuración para ambiente de producción"""
    DEBUG = False
    TESTING = False
    SQLALCHEMY_ECHO = False

# Diccionario para seleccionar configuración según el ambiente
config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}