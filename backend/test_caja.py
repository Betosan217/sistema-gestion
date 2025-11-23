"""
Script de pruebas para el módulo de cierre de caja.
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

# TEST 1: ABRIR CAJA
print("=" * 60)
print("TEST 1: Abrir Caja")
print("=" * 60)

apertura_data = {
    'monto_inicial': 200.00,
    'observaciones': 'Apertura turno de prueba'
}

response = requests.post(f'{BASE_URL}/caja/abrir', headers=headers, json=apertura_data)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

if response.status_code == 201:
    id_cierre = response.json()['data']['id_cierre']
    print(f"✅ Caja abierta con ID: {id_cierre}\n")

# TEST 2: INTENTAR ABRIR OTRA CAJA (debe fallar)
print("=" * 60)
print("TEST 2: Intentar Abrir Otra Caja (debe fallar)")
print("=" * 60)

response = requests.post(f'{BASE_URL}/caja/abrir', headers=headers, json=apertura_data)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

if response.status_code == 400:
    print("✅ Validación correcta: no se permite abrir múltiples cajas\n")

# TEST 3: OBTENER CAJA ACTUAL
print("=" * 60)
print("TEST 3: Obtener Caja Actual")
print("=" * 60)

response = requests.get(f'{BASE_URL}/caja/actual', headers=headers)
print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}\n")

# TEST 4: HACER ALGUNAS VENTAS EN EFECTIVO
print("=" * 60)
print("TEST 4: Registrar Ventas en Efectivo")
print("=" * 60)

# Obtener un producto para vender
productos_response = requests.get(f'{BASE_URL}/productos', headers=headers)
productos = productos_response.json()['data']

if productos:
    producto = None
    for p in productos:
        if p['stock_actual'] > 0:
            producto = p
            break
    
    if producto:
        # Venta 1 en efectivo
        venta1 = {
            'metodo_pago': 'efectivo',
            'detalles': [{
                'id_producto': producto['id_producto'],
                'cantidad': 1,
                'precio_unitario': producto['precio_venta'],
                'descuento': 0
            }]
        }
        
        response = requests.post(f'{BASE_URL}/ventas', headers=headers, json=venta1)
        if response.status_code == 201:
            print(f"✅ Venta 1 registrada: Q{response.json()['data']['total_venta']}")
        
        # Venta 2 en efectivo
        response = requests.post(f'{BASE_URL}/ventas', headers=headers, json=venta1)
        if response.status_code == 201:
            print(f"✅ Venta 2 registrada: Q{response.json()['data']['total_venta']}")
        
        # Venta 3 con tarjeta (no cuenta para efectivo)
        venta_tarjeta = {
            'metodo_pago': 'tarjeta',
            'referencia_pago': 'AUTH-999',
            'detalles': [{
                'id_producto': producto['id_producto'],
                'cantidad': 1,
                'precio_unitario': producto['precio_venta'],
                'descuento': 0
            }]
        }
        
        response = requests.post(f'{BASE_URL}/ventas', headers=headers, json=venta_tarjeta)