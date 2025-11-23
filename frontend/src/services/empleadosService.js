/**
 * Servicio de API para Empleados
 */

import api from './api';

const empleadosService = {
  // Listar todos los empleados con paginación
  listar: async (page = 1, perPage = 10, buscar = '') => {
    try {
      const params = { page, per_page: perPage };
      if (buscar) params.buscar = buscar;
      
      const response = await api.get('/api/empleados', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar empleados' };
    }
  },

  // Obtener un empleado por ID
  obtener: async (id) => {
    try {
      const response = await api.get(`/api/empleados/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener empleado' };
    }
  },

  // Crear nuevo empleado
  crear: async (data) => {
    try {
      const response = await api.post('/api/empleados', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al crear empleado' };
    }
  },

  // Actualizar empleado
  actualizar: async (id, data) => {
    try {
      const response = await api.put(`/api/empleados/${id}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar empleado' };
    }
  },

  // Eliminar empleado
  eliminar: async (id) => {
    try {
      const response = await api.delete(`/api/empleados/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al eliminar empleado' };
    }
  }
};

export default empleadosService;