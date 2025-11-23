import requests
import json

BASE_URL = 'http://127.0.0.1:5000/api'

# Test Login
print("=" * 50)
print("TEST 1: Login")
print("=" * 50)

response = requests.post(f'{BASE_URL}/auth/login', json={
    'nombre_usuario': 'admin',
    'password': 'admin123'
})

print(f"Status: {response.status_code}")
print(f"Response: {json.dumps(response.json(), indent=2)}")

if response.status_code == 200:
    token = response.json()['data']['token']
    print(f"\n✅ Token obtenido: {token[:50]}...")
    
    # Test Get Profile
    print("\n" + "=" * 50)
    print("TEST 2: Obtener Perfil")
    print("=" * 50)
    
    headers = {'Authorization': f'Bearer {token}'}
    response = requests.get(f'{BASE_URL}/auth/profile', headers=headers)
    
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")