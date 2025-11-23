/**
 * Servicio de API para Compras
 */

import api from './api';

const comprasService = {
  // Listar todas las compras con filtros
  listar: async (page = 1, perPage = 10, filtros = {}) => {
    try {
      const params = { page, per_page: perPage };
      
      if (filtros.fecha_desde) params.fecha_desde = filtros.fecha_desde;
      if (filtros.fecha_hasta) params.fecha_hasta = filtros.fecha_hasta;
      if (filtros.id_proveedor) params.id_proveedor = filtros.id_proveedor;
      
      const response = await api.get('/api/compras', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar compras' };
    }
  },

  // Obtener una compra por ID con detalles
  obtener: async (id) => {
    try {
      const response = await api.get(`/api/compras/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener compra' };
    }
  },

  // Crear nueva compra con detalles
  crear: async (data) => {
    try {
      const response = await api.post('/api/compras', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al registrar compra' };
    }
  },

  // Actualizar observaciones de compra
  actualizar: async (id, data) => {
    try {
      const response = await api.put(`/api/compras/${id}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar compra' };
    }
  },

  // Anular compra
  anular: async (id) => {
    try {
      const response = await api.delete(`/api/compras/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al anular compra' };
    }
  },

  // Obtener estadísticas
  estadisticas: async (fechaDesde = null, fechaHasta = null) => {
    try {
      const params = {};
      if (fechaDesde) params.fecha_desde = fechaDesde;
      if (fechaHasta) params.fecha_hasta = fechaHasta;
      
      const response = await api.get('/api/compras/estadisticas', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener estadísticas' };
    }
  }
};

export default comprasService;