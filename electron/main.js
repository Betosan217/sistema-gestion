/**
 * Proceso principal de Electron
 * Ubicación: sistema-gestion/electron/main.js
 */

const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const axios = require('axios');

let mainWindow;
let flaskProcess;
const FLASK_PORT = 5000;
const FLASK_URL = `http://127.0.0.1:${FLASK_PORT}`;

// Determinar la ruta del ejecutable de Flask según el entorno
function getFlaskExecutablePath() {
  if (app.isPackaged) {
    // En producción (app empaquetada)
    const platform = process.platform;
    const execName = platform === 'win32' 
      ? 'sistema-gestion-backend.exe' 
      : 'sistema-gestion-backend';
    
    return path.join(
      process.resourcesPath,
      'backend',
      execName
    );
  } else {
    // En desarrollo
    return path.join(__dirname, '..', 'backend', 'run.py');
  }
}

// Iniciar el proceso de Flask
function startFlaskServer() {
  return new Promise((resolve, reject) => {
    const flaskPath = getFlaskExecutablePath();
    
    console.log('🔄 Iniciando servidor Flask...');
    console.log('📂 Ruta del ejecutable:', flaskPath);

    try {
      if (app.isPackaged) {
        // Ejecutar el binario empaquetado
        flaskProcess = spawn(flaskPath, [], {
          cwd: path.dirname(flaskPath),
          env: {
            ...process.env,
            FLASK_ENV: 'production',
            FLASK_HOST: '127.0.0.1',
            FLASK_PORT: FLASK_PORT.toString()
          }
        });
      } else {
        // En desarrollo, ejecutar con Python
        flaskProcess = spawn('python', [flaskPath], {
          cwd: path.join(__dirname, '..', 'backend'),
        });
      }

      flaskProcess.stdout.on('data', (data) => {
        console.log(`[Flask]: ${data}`);
      });

      flaskProcess.stderr.on('data', (data) => {
        console.error(`[Flask Error]: ${data}`);
      });

      flaskProcess.on('error', (error) => {
        console.error('❌ Error al iniciar Flask:', error);
        reject(error);
      });

      flaskProcess.on('close', (code) => {
        console.log(`🛑 Proceso Flask cerrado con código: ${code}`);
      });

      // Esperar a que Flask esté listo
      checkFlaskReady(resolve, reject);
      
    } catch (error) {
      console.error('❌ Error al spawmear Flask:', error);
      reject(error);
    }
  });
}

// Verificar si Flask está listo para recibir peticiones
function checkFlaskReady(resolve, reject, attempts = 0) {
  const maxAttempts = 30;
  
  if (attempts >= maxAttempts) {
    reject(new Error('Flask no respondió a tiempo'));
    return;
  }

  axios.get(`${FLASK_URL}/`)
    .then(() => {
      console.log('✅ Flask está listo!');
      resolve();
    })
    .catch(() => {
      console.log(`⏳ Esperando Flask... intento ${attempts + 1}/${maxAttempts}`);
      setTimeout(() => checkFlaskReady(resolve, reject, attempts + 1), 1000);
    });
}

// Crear la ventana principal
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets', 'icon.png'),
    show: false, // No mostrar hasta que esté listo
    backgroundColor: '#ffffff'
  });

  // Cargar la aplicación React
  if (app.isPackaged) {
    // En producción, cargar el build de React
    mainWindow.loadFile(path.join(__dirname, '..', 'frontend-build', 'index.html'));
  } else {
    // En desarrollo, cargar desde Vite
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools(); // Abrir DevTools en desarrollo
  }

  // Mostrar ventana cuando esté lista
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Cerrar Flask al cerrar la app
function stopFlaskServer() {
  if (flaskProcess) {
    console.log('🛑 Cerrando servidor Flask...');
    flaskProcess.kill();
    flaskProcess = null;
  }
}

// Evento cuando Electron está listo
app.on('ready', async () => {
  try {
    await startFlaskServer();
    createWindow();
  } catch (error) {
    console.error('❌ Error al iniciar la aplicación:', error);
    dialog.showErrorBox(
      'Error de Inicio',
      `No se pudo iniciar el servidor:\n${error.message}\n\nLa aplicación se cerrará.`
    );
    app.quit();
  }
});

// Cerrar Flask cuando se cierre la app
app.on('before-quit', () => {
  stopFlaskServer();
});

app.on('window-all-closed', () => {
  stopFlaskServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// Manejo de errores no capturados
process.on('uncaughtException', (error) => {
  console.error('❌ Error no capturado:', error);
});