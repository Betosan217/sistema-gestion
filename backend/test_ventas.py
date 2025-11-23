"""
Script de pruebas para el módulo de ventas y devoluciones.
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

# Obtener producto con stock
productos_response = requests.get(f'{BASE_URL}/productos', headers=headers)
productos = productos_response.json()['data']

if not productos:
    print("❌ No hay productos. Crea algunos primero.")
    exit()

producto = None
for p in productos:
    if p['stock_actual'] > 0:
        producto = p
        break

if not producto:
    print("❌ No hay productos con stock disponible.")
    exit()

print(f"✅ Producto encontrado: {producto['nombre_producto']} (Stock: {producto['stock_actual']})\n")

# TEST 1: CREAR VENTA CON EFECTIVO
print("=" * 60)
print("TEST 1: Crear Venta con Efectivo")
print("=" * 60)

venta_data = {
    'metodo_pago': 'efectivo',
    'observaciones': 'Venta de prueba - Efectivo',
    'detalles': [
        {
            'id_producto': producto['id_producto'],
            'id_variante': None,
            'cantidad': 2,
            'precio_unitario': producto['precio_venta'],
            'descuento': 0
        }
    ]
}

response = requests.post(f'{BASE_URL}/ventas', headers=headers, json=venta_data)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

if response.status_code == 201:
    id_venta_efectivo = response.json()['data']['id_venta']
    print(f"✅ Venta en efectivo creada: ID {id_venta_efectivo}\n")

# TEST 2: CREAR VENTA CON TARJETA
print("=" * 60)
print("TEST 2: Crear Venta con Tarjeta")
print("=" * 60)

venta_tarjeta = {
    'metodo_pago': 'tarjeta',
    'referencia_pago': 'AUTH-987654321',
    'observaciones': 'Venta de prueba - Tarjeta',
    'detalles': [
        {
            'id_producto': producto['id_producto'],
            'id_variante': None,
            'cantidad': 1,
            'precio_unitario': producto['precio_venta'],
            'descuento': 0
        }
    ]
}

response = requests.post(f'{BASE_URL}/ventas', headers=headers, json=venta_tarjeta)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

if response.status_code == 201:
    id_venta_tarjeta = response.json()['data']['id_venta']
    print(f"✅ Venta con tarjeta creada: ID {id_venta_tarjeta}\n")

# TEST 3: CREAR VENTA CON TRANSFERENCIA
print("=" * 60)
print("TEST 3: Crear Venta con Transferencia")
print("=" * 60)

venta_transferencia = {
    'metodo_pago': 'transferencia',
    'referencia_pago': 'TRANS-123456789',
    'observaciones': 'Venta de prueba - Transferencia',
    'detalles': [
        {
            'id_producto': producto['id_producto'],
            'id_variante': None,
            'cantidad': 1,
            'precio_unitario': producto['precio_venta'],
            'descuento': 2.00
        }
    ]
}

response = requests.post(f'{BASE_URL}/ventas', headers=headers, json=venta_transferencia)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

if response.status_code == 201:
    id_venta_transferencia = response.json()['data']['id_venta']
    print(f"✅ Venta con transferencia creada: ID {id_venta_transferencia}\n")

# TEST 4: OBTENER VENTA CON DETALLES
print("=" * 60)
print("TEST 4: Obtener Venta con Detalles")
print("=" * 60)

if 'id_venta_efectivo' in locals():
    response = requests.get(f'{BASE_URL}/ventas/{id_venta_efectivo}', headers=headers)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

# TEST 5: LISTAR VENTAS
print("=" * 60)
print("TEST 5: Listar Ventas")
print("=" * 60)

response = requests.get(f'{BASE_URL}/ventas', headers=headers)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

# TEST 6: CREAR DEVOLUCIÓN
print("=" * 60)
print("TEST 6: Crear Devolución")
print("=" * 60)

if 'id_venta_efectivo' in locals():
    # Obtener el detalle de venta para devolver
    venta_detalle = requests.get(f'{BASE_URL}/ventas/{id_venta_efectivo}', headers=headers).json()
    if venta_detalle['data']['detalles']:
        id_detalle_venta = venta_detalle['data']['detalles'][0]['id_detalle_venta']
        
        devolucion_data = {
            'motivo': 'Producto con defecto de fábrica',
            'detalles': [
                {
                    'id_detalle_venta': id_detalle_venta,
                    'cantidad_devuelta': 1
                }
            ]
        }
        
        response = requests.post(
            f'{BASE_URL}/ventas/{id_venta_efectivo}/devoluciones',
            headers=headers,
            json=devolucion_data
        )
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")
        
        if response.status_code == 201:
            print("✅ Devolución creada exitosamente\n")

# TEST 7: LISTAR DEVOLUCIONES DE UNA VENTA
print("=" * 60)
print("TEST 7: Listar Devoluciones de una Venta")
print("=" * 60)

if 'id_venta_efectivo' in locals():
    response = requests.get(f'{BASE_URL}/ventas/{id_venta_efectivo}/devoluciones', headers=headers)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

# TEST 8: ESTADÍSTICAS DE VENTAS
print("=" * 60)
print("TEST 8: Estadísticas de Ventas")
print("=" * 60)

response = requests.get(f'{BASE_URL}/ventas/estadisticas', headers=headers)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

# TEST 9: INTENTAR VENDER SIN STOCK (debe fallar)
print("=" * 60)
print("TEST 9: Intentar Vender sin Stock (debe fallar)")
print("=" * 60)

venta_sin_stock = {
    'metodo_pago': 'efectivo',
    'detalles': [
        {
            'id_producto': producto['id_producto'],
            'cantidad': 999999,  # Cantidad imposible
            'precio_unitario': producto['precio_venta'],
            'descuento': 0
        }
    ]
}

response = requests.post(f'{BASE_URL}/ventas', headers=headers, json=venta_sin_stock)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

if response.status_code == 400:
    print("✅ Validación de stock funcionando correctamente\n")

print("=" * 60)
print("✅ PRUEBAS COMPLETADAS")
print("=" * 60)