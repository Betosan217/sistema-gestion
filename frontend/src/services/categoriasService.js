/**
 * Servicio de API para Categorías
 */

import api from './api';

const categoriasService = {
  // Listar todas las categorías
  listar: async (page = 1, perPage = 10, buscar = '') => {
    try {
      const params = { page, per_page: perPage };
      if (buscar) params.buscar = buscar;
      
      const response = await api.get('/api/categorias', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar categorías' };
    }
  },

  // Listar todas sin paginación (para selects)
  listarTodas: async () => {
    try {
      const response = await api.get('/api/categorias/todas');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar categorías' };
    }
  },

  // Obtener una categoría por ID
  obtener: async (id) => {
    try {
      const response = await api.get(`/api/categorias/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener categoría' };
    }
  },

  // Crear nueva categoría
  crear: async (data) => {
    try {
      const response = await api.post('/api/categorias', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al crear categoría' };
    }
  },

  // Actualizar categoría
  actualizar: async (id, data) => {
    try {
      const response = await api.put(`/api/categorias/${id}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar categoría' };
    }
  },

  // Eliminar categoría
  eliminar: async (id) => {
    try {
      const response = await api.delete(`/api/categorias/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al eliminar categoría' };
    }
  }
};

export default categoriasService;