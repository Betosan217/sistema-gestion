"""
Script para crear nuevo usuario beto
"""

from app import create_app, db
from app.models.usuario import Usuario

app = create_app('development')

with app.app_context():
    # Verificar si ya existe
    if Usuario.query.filter_by(nombre_usuario='beto').first():
        print("❌ El usuario 'beto' ya existe")
        exit()
    
    # Crear usuario
    nuevo_usuario = Usuario(
        nombre_usuario='beto',
        email='beto@sistema.com',
        nombres='Beto',
        apellidos='García',
        id_rol=1,  # 1 = Administrador (o cambia al rol que necesites)
        activo=True,
        usuario_creacion='admin'
    )
    
    nuevo_usuario.set_password('beto123')
    
    db.session.add(nuevo_usuario)
    db.session.commit()
    
    print("✅ Usuario creado exitosamente")
    print(f"   Usuario: beto")
    print(f"   Contraseña: beto123")
    print(f"   Email: beto@sistema.com")
    
    # Verificar
    if nuevo_usuario.check_password('beto123'):
        print("✅ Verificación exitosa - La contraseña funciona")