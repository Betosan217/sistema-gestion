# -*- mode: python ; coding: utf-8 -*-
"""
Configuración de PyInstaller para empaquetar el backend Flask
Ubicación: sistema-gestion/build-config/build.spec
"""

import sys
from PyInstaller.utils.hooks import collect_data_files, collect_submodules

block_cipher = None

# Recolectar todos los submódulos necesarios
hiddenimports = [
    'flask',
    'flask_cors',
    'flask_jwt_extended',
    'sqlalchemy',
    'pyodbc',
    'dotenv',
    'groq',
    'reportlab',
    'jinja2',
    'werkzeug',
    'click',
    'itsdangerous',
    'markupsafe',
    'cryptography',
]

# Agregar submódulos de la app
hiddenimports += collect_submodules('app')
hiddenimports += collect_submodules('app.models')
hiddenimports += collect_submodules('app.routes')
hiddenimports += collect_submodules('app.utils')

# Datos a incluir (templates, static, etc.)
datas = [
    ('../backend/app/templates', 'app/templates'),
    ('../backend/app/static', 'app/static'),
    ('../backend/.env', '.'),
    ('../backend/config.py', '.'),
]

a = Analysis(
    ['../backend/run.py'],
    pathex=['../backend'],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='sistema-gestion-backend',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=True,  # Mostrar consola para debug (cambiar a False en producción)
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon='../electron/assets/icon.ico'  # Agrega tu icono aquí
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='sistema-gestion-backend'
)