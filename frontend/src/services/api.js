/**
 * Configuración centralizada de Axios para peticiones HTTP
 * MODIFICADO PARA SOPORTAR ELECTRON
 */
import axios from 'axios';

// Detectar si estamos en Electron o en desarrollo
const isElectron = navigator.userAgent.includes('Electron');
const isDevelopment = import.meta.env.DEV;

// URL base del backend Flask
// En Electron siempre usa localhost:5000
// En desarrollo web usa localhost:5000
const API_BASE_URL = isElectron || !isDevelopment 
  ? 'http://127.0.0.1:5000'
  : 'http://127.0.0.1:5000';

console.log('🔧 API Configuration:', {
  isElectron,
  isDevelopment,
  API_BASE_URL
});

// Crear instancia de axios con configuración por defecto
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 segundos
});

// Interceptor para agregar el token JWT a todas las peticiones
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para manejar errores de respuesta
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado o inválido
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;