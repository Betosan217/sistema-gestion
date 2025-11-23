/**
 * Servicio de API para Proveedores
 */

import api from './api';

const proveedoresService = {
  // Listar todos los proveedores con paginación
  listar: async (page = 1, perPage = 10, buscar = '') => {
    try {
      const params = { page, per_page: perPage };
      if (buscar) params.buscar = buscar;
      
      const response = await api.get('/api/proveedores', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar proveedores' };
    }
  },

  // Listar todos sin paginación (para selects)
  listarTodos: async () => {
    try {
      const response = await api.get('/api/proveedores/todos');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar proveedores' };
    }
  },

  // Obtener un proveedor por ID
  obtener: async (id) => {
    try {
      const response = await api.get(`/api/proveedores/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener proveedor' };
    }
  },

  // Crear nuevo proveedor
  crear: async (data) => {
    try {
      const response = await api.post('/api/proveedores', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al crear proveedor' };
    }
  },

  // Actualizar proveedor
  actualizar: async (id, data) => {
    try {
      const response = await api.put(`/api/proveedores/${id}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar proveedor' };
    }
  },

  // Eliminar proveedor
  eliminar: async (id) => {
    try {
      const response = await api.delete(`/api/proveedores/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al eliminar proveedor' };
    }
  }
};

export default proveedoresService;