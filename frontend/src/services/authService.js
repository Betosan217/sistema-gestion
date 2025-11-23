/**
 * Servicio de autenticación
 * Maneja las peticiones relacionadas con login, registro y perfil
 */

import api from './api';

const authService = {
  // Login
  login: async (nombreUsuario, password) => {
    try {
      const response = await api.post('/api/auth/login', {
        nombre_usuario: nombreUsuario,
        password: password
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al iniciar sesión' };
    }
  },

  // Obtener perfil del usuario actual
  getProfile: async () => {
    try {
      const response = await api.get('/auth/profile');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener perfil' };
    }
  },

  // Cambiar contraseña
  changePassword: async (passwordActual, passwordNueva) => {
    try {
      const response = await api.put('/auth/change-password', {
        password_actual: passwordActual,
        password_nueva: passwordNueva
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al cambiar contraseña' };
    }
  },

  // Registrar nuevo usuario (solo admin)
  register: async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al registrar usuario' };
    }
  }
};

export default authService;