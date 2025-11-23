"""
Script de pruebas para el módulo de compras.
"""

import requests
import json

BASE_URL = 'http://127.0.0.1:5000/api'

# Login
login_response = requests.post(f'{BASE_URL}/auth/login', json={
    'nombre_usuario': 'admin',
    'password': 'admin123'
})

token = login_response.json()['data']['token']
headers = {'Authorization': f'Bearer {token}'}

print("✅ Login exitoso\n")

# Obtener IDs necesarios
print("=" * 60)
print("Obteniendo datos necesarios...")
print("=" * 60)

# Obtener proveedores
proveedores = requests.get(f'{BASE_URL}/proveedores/todos', headers=headers).json()
if proveedores['data']:
    id_proveedor = proveedores['data'][0]['id_proveedor']
    print(f"✅ Proveedor encontrado: ID {id_proveedor}")
else:
    # Crear un proveedor de prueba
    nuevo_prov = requests.post(f'{BASE_URL}/proveedores', headers=headers, json={
        'nombre_empresa': 'Distribuidora Central',
        'nit': '123456-7',
        'telefono': '2222-3333'
    }).json()
    id_proveedor = nuevo_prov['data']['id_proveedor']
    print(f"✅ Proveedor creado: ID {id_proveedor}")

# Obtener productos
productos = requests.get(f'{BASE_URL}/productos', headers=headers).json()
if productos['data']:
    producto = productos['data'][0]
    id_producto = producto['id_producto']
    print(f"✅ Producto encontrado: ID {id_producto} - {producto['nombre_producto']}")
else:
    print("❌ No hay productos. Crea uno primero.")
    exit()

# TEST: CREAR COMPRA
print("\n" + "=" * 60)
print("TEST: Crear Compra")
print("=" * 60)

compra_data = {
    'id_proveedor': id_proveedor,
    'observaciones': 'Compra de prueba desde script',
    'detalles': [
        {
            'id_producto': id_producto,
            'id_variante': None,
            'cantidad': 20,
            'precio_unitario': 5.50,
            'lote': {
                'fecha_fabricacion': '2024-11-01',
                'fecha_vencimiento': '2025-11-01'
            }
        }
    ]
}

response = requests.post(f'{BASE_URL}/compras', headers=headers, json=compra_data)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

if response.status_code == 201:
    id_compra = response.json()['data']['id_compra']
    print(f"✅ Compra creada con ID: {id_compra}\n")
    
    # TEST: OBTENER COMPRA
    print("=" * 60)
    print("TEST: Obtener Compra con Detalles")
    print("=" * 60)
    
    response = requests.get(f'{BASE_URL}/compras/{id_compra}', headers=headers)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

# TEST: LISTAR COMPRAS
print("=" * 60)
print("TEST: Listar Compras")
print("=" * 60)

response = requests.get(f'{BASE_URL}/compras', headers=headers)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

# TEST: ESTADÍSTICAS
print("=" * 60)
print("TEST: Estadísticas de Compras")
print("=" * 60)

response = requests.get(f'{BASE_URL}/compras/estadisticas', headers=headers)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

print("=" * 60)
print("✅ PRUEBAS COMPLETADAS")
print("=" * 60)