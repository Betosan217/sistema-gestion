"""
Script de pruebas para el módulo de reportes PDF.
"""

import requests
import os

BASE_URL = 'http://127.0.0.1:5000/api'

# Login
login_response = requests.post(f'{BASE_URL}/auth/login', json={
    'nombre_usuario': 'admin',
    'password': 'admin123'
})

token = login_response.json()['data']['token']
headers = {'Authorization': f'Bearer {token}'}

print("✅ Login exitoso\n")

# Crear carpeta para PDFs
if not os.path.exists('reportes_pdf'):
    os.makedirs('reportes_pdf')

# TEST 1: Reporte de Ventas del Día
print("=" * 60)
print("TEST 1: Generar Reporte de Ventas del Día")
print("=" * 60)

response = requests.get(f'{BASE_URL}/reportes/ventas-dia', headers=headers)
if response.status_code == 200:
    with open('reportes_pdf/ventas_dia.pdf', 'wb') as f:
        f.write(response.content)
    print("✅ Reporte generado: reportes_pdf/ventas_dia.pdf\n")
else:
    print(f"❌ Error: {response.status_code}\n")

# TEST 2: Reporte de Compras por Periodo
print("=" * 60)
print("TEST 2: Generar Reporte de Compras por Periodo")
print("=" * 60)

response = requests.get(
    f'{BASE_URL}/reportes/compras-periodo',
    headers=headers,
    params={'fecha_desde': '2024-01-01', 'fecha_hasta': '2025-12-31'}
)
if response.status_code == 200:
    with open('reportes_pdf/compras_periodo.pdf', 'wb') as f:
        f.write(response.content)
    print("✅ Reporte generado: reportes_pdf/compras_periodo.pdf\n")
else:
    print(f"❌ Error: {response.status_code}\n")

# TEST 3: Reporte de Productos y Existencias
print("=" * 60)
print("TEST 3: Generar Reporte de Productos y Existencias")
print("=" * 60)

response = requests.get(f'{BASE_URL}/reportes/productos-existencias', headers=headers)
if response.status_code == 200:
    with open('reportes_pdf/productos_existencias.pdf', 'wb') as f:
        f.write(response.content)
    print("✅ Reporte generado: reportes_pdf/productos_existencias.pdf\n")
else:
    print(f"❌ Error: {response.status_code}\n")

# TEST 4: Cartera de Clientes
print("=" * 60)
print("TEST 4: Generar Cartera de Clientes")
print("=" * 60)

response = requests.get(f'{BASE_URL}/reportes/cartera-clientes', headers=headers)
if response.status_code == 200:
    with open('reportes_pdf/cartera_clientes.pdf', 'wb') as f:
        f.write(response.content)
    print("✅ Reporte generado: reportes_pdf/cartera_clientes.pdf\n")
else:
    print(f"❌ Error: {response.status_code}\n")

# TEST 5: Cartera de Proveedores
print("=" * 60)
print("TEST 5: Generar Cartera de Proveedores")
print("=" * 60)

response = requests.get(f'{BASE_URL}/reportes/cartera-proveedores', headers=headers)
if response.status_code == 200:
    with open('reportes_pdf/cartera_proveedores.pdf', 'wb') as f:
        f.write(response.content)
    print("✅ Reporte generado: reportes_pdf/cartera_proveedores.pdf\n")
else:
    print(f"❌ Error: {response.status_code}\n")

# TEST 6: Cartera de Empleados
print("=" * 60)
print("TEST 6: Generar Cartera de Empleados")
print("=" * 60)

response = requests.get(f'{BASE_URL}/reportes/cartera-empleados', headers=headers)
if response.status_code == 200:
    with open('reportes_pdf/cartera_empleados.pdf', 'wb') as f:
        f.write(response.content)
    print("✅ Reporte generado: reportes_pdf/cartera_empleados.pdf\n")
else:
    print(f"❌ Error: {response.status_code}\n")

# TEST 7: Cierre Mensual
print("=" * 60)
print("TEST 7: Generar Cierre Mensual")
print("=" * 60)

response = requests.get(
    f'{BASE_URL}/reportes/cierre-mensual',
    headers=headers,
    params={'mes': '11', 'año': '2024'}
)
if response.status_code == 200:
    with open('reportes_pdf/cierre_mensual.pdf', 'wb') as f:
        f.write(response.content)
    print("✅ Reporte generado: reportes_pdf/cierre_mensual.pdf\n")
else:
    print(f"❌ Error: {response.status_code}\n")

print("=" * 60)
print("✅ TODAS LAS PRUEBAS COMPLETADAS")
print("=" * 60)
print("\nLos PDFs se guardaron en la carpeta 'reportes_pdf/'")
print("Ábrelos para verificar que se generaron correctamente.")