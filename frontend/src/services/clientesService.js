/**
 * Servicio de API para Clientes
 */

import api from './api';

const clientesService = {
  listar: async (page = 1, perPage = 10, buscar = '') => {
    try {
      const params = { page, per_page: perPage };
      if (buscar) params.buscar = buscar;
      
      const response = await api.get('/api/clientes', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar clientes' };
    }
  },

  listarTodos: async () => {
    try {
      const response = await api.get('/api/clientes/todos');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar clientes' };
    }
  },

  obtener: async (id) => {
    try {
      const response = await api.get(`/api/clientes/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener cliente' };
    }
  },

  crear: async (data) => {
    try {
      const response = await api.post('/api/clientes', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al crear cliente' };
    }
  },

  actualizar: async (id, data) => {
    try {
      const response = await api.put(`/api/clientes/${id}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar cliente' };
    }
  },

  eliminar: async (id) => {
    try {
      const response = await api.delete(`/api/clientes/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al eliminar cliente' };
    }
  }
};

export default clientesService;