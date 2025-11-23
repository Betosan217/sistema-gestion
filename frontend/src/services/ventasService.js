/**
 * Servicio de API para Ventas y Devoluciones
 */

import api from './api';

const ventasService = {
  // ============================================
  // VENTAS
  // ============================================

  // Listar todas las ventas con filtros
  listar: async (page = 1, perPage = 10, filtros = {}) => {
    try {
      const params = { page, per_page: perPage };
      
      if (filtros.fecha_desde) params.fecha_desde = filtros.fecha_desde;
      if (filtros.fecha_hasta) params.fecha_hasta = filtros.fecha_hasta;
      if (filtros.id_cliente) params.id_cliente = filtros.id_cliente;
      if (filtros.metodo_pago) params.metodo_pago = filtros.metodo_pago;
      
      const response = await api.get('/api/ventas', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar ventas' };
    }
  },

  // Obtener una venta por ID con detalles
  obtener: async (id) => {
    try {
      const response = await api.get(`/api/ventas/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener venta' };
    }
  },

  // Crear nueva venta con detalles
  crear: async (data) => {
    try {
      const response = await api.post('/api/ventas', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al registrar venta' };
    }
  },

  // Anular venta
  anular: async (id) => {
    try {
      const response = await api.delete(`/api/ventas/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al anular venta' };
    }
  },

  // Obtener estadísticas
  estadisticas: async (fechaDesde = null, fechaHasta = null) => {
    try {
      const params = {};
      if (fechaDesde) params.fecha_desde = fechaDesde;
      if (fechaHasta) params.fecha_hasta = fechaHasta;
      
      const response = await api.get('/api/ventas/estadisticas', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener estadísticas' };
    }
  },

  // ============================================
  // DEVOLUCIONES
  // ============================================

  // Listar devoluciones de una venta
  listarDevoluciones: async (idVenta) => {
    try {
      const response = await api.get(`/api/ventas/${idVenta}/devoluciones`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar devoluciones' };
    }
  },

  // Crear devolución
  crearDevolucion: async (idVenta, data) => {
    try {
      const response = await api.post(`/api/ventas/${idVenta}/devoluciones`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al registrar devolución' };
    }
  },

  // Listar todas las devoluciones
  listarTodasDevoluciones: async (page = 1, perPage = 10) => {
    try {
      const params = { page, per_page: perPage };
      const response = await api.get('/api/ventas/devoluciones', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar devoluciones' };
    }
  }
};

export default ventasService;