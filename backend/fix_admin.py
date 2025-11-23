"""
Script para crear múltiples usuarios del sistema
Crea 2 administradores y 1 empleado
"""

from app import create_app, db
from app.models.usuario import Usuario

app = create_app('development')

# Definir los usuarios a crear
usuarios_a_crear = [
    {
        'nombre_usuario': 'christian',
        'email': 'christian@sistema.com',
        'nombres': 'Christian',
        'apellidos': 'Morales',
        'password': 'christian2024',
        'id_rol': 1,  # Administrador
        'descripcion': 'Administrador del Sistema'
    },
    {
        'nombre_usuario': 'franscinny',
        'email': 'franscinny@sistema.com',
        'nombres': 'Franscinny',
        'apellidos': 'Rodríguez',
        'password': 'frans2024',
        'id_rol': 1,  # Administrador
        'descripcion': 'Administrador del Sistema'
    },
    {
        'nombre_usuario': 'jlopez',
        'email': 'jlopez@sistema.com',
        'nombres': 'Juan',
        'apellidos': 'López Méndez',
        'password': 'empleado123',
        'id_rol': 2,  # Empleado
        'descripcion': 'Empleado de Ventas'
    }
]

with app.app_context():
    print("=" * 60)
    print("🚀 INICIANDO CREACIÓN DE USUARIOS")
    print("=" * 60)
    print()
    
    usuarios_creados = 0
    usuarios_existentes = 0
    
    for datos_usuario in usuarios_a_crear:
        # Verificar si ya existe
        if Usuario.query.filter_by(nombre_usuario=datos_usuario['nombre_usuario']).first():
            print(f"⚠️  El usuario '{datos_usuario['nombre_usuario']}' ya existe - OMITIDO")
            usuarios_existentes += 1
            continue
        
        # Crear usuario
        nuevo_usuario = Usuario(
            nombre_usuario=datos_usuario['nombre_usuario'],
            email=datos_usuario['email'],
            nombres=datos_usuario['nombres'],
            apellidos=datos_usuario['apellidos'],
            id_rol=datos_usuario['id_rol'],
            activo=True,
            usuario_creacion='admin'
        )
        
        nuevo_usuario.set_password(datos_usuario['password'])
        
        db.session.add(nuevo_usuario)
        
        # Determinar tipo de rol
        tipo_rol = "🔑 ADMINISTRADOR" if datos_usuario['id_rol'] == 1 else "👤 EMPLEADO"
        
        print(f"✅ Usuario creado: {datos_usuario['nombre_usuario']}")
        print(f"   Rol: {tipo_rol}")
        print(f"   Usuario: {datos_usuario['nombre_usuario']}")
        print(f"   Contraseña: {datos_usuario['password']}")
        print(f"   Email: {datos_usuario['email']}")
        print(f"   Nombre: {datos_usuario['nombres']} {datos_usuario['apellidos']}")
        print()
        
        usuarios_creados += 1
    
    # Guardar cambios
    try:
        db.session.commit()
        print("=" * 60)
        print(f"✅ PROCESO COMPLETADO")
        print(f"   Usuarios creados: {usuarios_creados}")
        print(f"   Usuarios omitidos (ya existían): {usuarios_existentes}")
        print("=" * 60)
        print()
        
        # Verificar contraseñas
        print("🔐 VERIFICANDO CONTRASEÑAS...")
        print()
        for datos_usuario in usuarios_a_crear:
            usuario = Usuario.query.filter_by(nombre_usuario=datos_usuario['nombre_usuario']).first()
            if usuario and usuario.check_password(datos_usuario['password']):
                print(f"✅ {datos_usuario['nombre_usuario']}: Contraseña verificada correctamente")
            else:
                print(f"❌ {datos_usuario['nombre_usuario']}: Error en verificación de contraseña")
        
        print()
        print("=" * 60)
        print("📋 CREDENCIALES DE ACCESO")
        print("=" * 60)
        print()
        print("ADMINISTRADORES:")
        print("-" * 60)
        print("Usuario: christian    | Contraseña: christian2024")
        print("Usuario: franscinny   | Contraseña: frans2024")
        print()
        print("EMPLEADOS:")
        print("-" * 60)
        print("Usuario: jlopez       | Contraseña: empleado123")
        print()
        print("=" * 60)
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ ERROR al guardar usuarios: {str(e)}")
        print("   Los cambios fueron revertidos")