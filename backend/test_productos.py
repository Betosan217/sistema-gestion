"""
Script de pruebas para el módulo de productos y categorías.
"""

import requests
import json

BASE_URL = 'http://127.0.0.1:5000/api'

# Primero hacer login para obtener el token
print("=" * 60)
print("LOGIN")
print("=" * 60)

login_response = requests.post(f'{BASE_URL}/auth/login', json={
    'nombre_usuario': 'admin',
    'password': 'admin123'
})

if login_response.status_code != 200:
    print("❌ Error en login")
    print(login_response.json())
    exit()

token = login_response.json()['data']['token']
headers = {'Authorization': f'Bearer {token}'}

print("✅ Login exitoso")
print(f"Token: {token[:50]}...\n")

# ============================================
# TEST 1: CREAR CATEGORÍA
# ============================================
print("=" * 60)
print("TEST 1: Crear Categoría")
print("=" * 60)

response = requests.post(f'{BASE_URL}/categorias', 
    headers=headers,
    json={
        'nombre_categoria': 'Bebidas',
        'descripcion': 'Bebidas frías y calientes'
    }
)

print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

if response.status_code == 201:
    id_categoria = response.json()['data']['id_categoria']
    print(f"✅ Categoría creada con ID: {id_categoria}\n")
else:
    print("❌ Error al crear categoría\n")
    id_categoria = None

# ============================================
# TEST 2: LISTAR CATEGORÍAS
# ============================================
print("=" * 60)
print("TEST 2: Listar Categorías")
print("=" * 60)

response = requests.get(f'{BASE_URL}/categorias/todas', headers=headers)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

# ============================================
# TEST 3: CREAR PRODUCTO
# ============================================
if id_categoria:
    print("=" * 60)
    print("TEST 3: Crear Producto")
    print("=" * 60)
    
    response = requests.post(f'{BASE_URL}/productos',
        headers=headers,
        json={
            'nombre_producto': 'Coca Cola 600ml',
            'descripcion': 'Bebida gaseosa sabor cola',
            'id_categoria': id_categoria,
            'precio_compra': 5.00,
            'precio_venta': 8.00,
            'stock_minimo': 10,
            'tiene_variantes': False,
            'requiere_lote': True,
            'requiere_vencimiento': True
        }
    )
    
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")
    
    if response.status_code == 201:
        id_producto = response.json()['data']['id_producto']
        print(f"✅ Producto creado con ID: {id_producto}\n")
    else:
        print("❌ Error al crear producto\n")
        id_producto = None
    
    # ============================================
    # TEST 4: CREAR LOTE
    # ============================================
    if id_producto:
        print("=" * 60)
        print("TEST 4: Crear Lote")
        print("=" * 60)
        
        response = requests.post(f'{BASE_URL}/productos/{id_producto}/lotes',
            headers=headers,
            json={
                'fecha_fabricacion': '2024-01-15',
                'fecha_vencimiento': '2025-06-15',
                'cantidad_inicial': 50
            }
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")
    
    # ============================================
    # TEST 5: LISTAR PRODUCTOS
    # ============================================
    print("=" * 60)
    print("TEST 5: Listar Productos")
    print("=" * 60)
    
    response = requests.get(f'{BASE_URL}/productos', headers=headers)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")
    
    # ============================================
    # TEST 6: PRODUCTOS BAJO STOCK
    # ============================================
    print("=" * 60)
    print("TEST 6: Productos Bajo Stock")
    print("=" * 60)
    
    response = requests.get(f'{BASE_URL}/productos/bajo-stock', headers=headers)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

print("=" * 60)
print("✅ PRUEBAS COMPLETADAS")
print("=" * 60)