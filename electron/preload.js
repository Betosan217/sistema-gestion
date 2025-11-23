/**
 * Script de preload de Electron para seguridad
 * Ubicación: sistema-gestion/electron/preload.js
 */

const { contextBridge } = require('electron');

// Exponer APIs seguras al renderer (opcional, por ahora no es necesario)
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  version: process.versions.electron
});