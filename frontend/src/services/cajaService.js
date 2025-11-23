/**
 * Servicio de API para Caja y Gastos Operativos
 */

import api from './api';

const cajaService = {
  // ============================================
  // CAJA
  // ============================================

  // Obtener monto inicial sugerido del día anterior
  sugerirMontoInicial: async () => {
    try {
      const response = await api.get('/api/caja/sugerir-monto-inicial');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener monto sugerido' };
    }
  },

  // Abrir caja del día
  abrirCaja: async (data) => {
    try {
      const response = await api.post('/api/caja/abrir', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al abrir caja' };
    }
  },

  // Obtener caja actual abierta
  obtenerCajaActual: async () => {
    try {
      const response = await api.get('/api/caja/actual');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener caja actual' };
    }
  },

  // Cerrar caja del día
  cerrarCaja: async (data) => {
    try {
      const response = await api.post('/api/caja/cerrar', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al cerrar caja' };
    }
  },

  // Listar cierres de caja
  listarCierres: async (page = 1, perPage = 10, filtros = {}) => {
    try {
      const params = { page, per_page: perPage };
      
      if (filtros.fecha_desde) params.fecha_desde = filtros.fecha_desde;
      if (filtros.fecha_hasta) params.fecha_hasta = filtros.fecha_hasta;
      if (filtros.solo_abiertos) params.solo_abiertos = filtros.solo_abiertos;
      
      const response = await api.get('/api/caja', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar cierres' };
    }
  },

  // Obtener detalle de un cierre
  obtenerCierre: async (id) => {
    try {
      const response = await api.get(`/api/caja/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener cierre' };
    }
  },

  // Actualizar observaciones de cierre (solo admin)
  actualizarCierre: async (id, data) => {
    try {
      const response = await api.put(`/api/caja/${id}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar cierre' };
    }
  },

  // ============================================
  // GASTOS OPERATIVOS
  // ============================================

  // Listar gastos
  listarGastos: async (page = 1, perPage = 10, filtros = {}) => {
    try {
      const params = { page, per_page: perPage };
      
      if (filtros.fecha_desde) params.fecha_desde = filtros.fecha_desde;
      if (filtros.fecha_hasta) params.fecha_hasta = filtros.fecha_hasta;
      if (filtros.categoria) params.categoria = filtros.categoria;
      
      const response = await api.get('/api/gastos', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar gastos' };
    }
  },

  // Obtener gasto por ID
  obtenerGasto: async (id) => {
    try {
      const response = await api.get(`/api/gastos/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener gasto' };
    }
  },

  // Crear gasto
  crearGasto: async (data) => {
    try {
      const response = await api.post('/api/gastos', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al crear gasto' };
    }
  },

  // Actualizar gasto (solo admin)
  actualizarGasto: async (id, data) => {
    try {
      const response = await api.put(`/api/gastos/${id}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar gasto' };
    }
  },

  // Eliminar gasto (solo admin)
  eliminarGasto: async (id) => {
    try {
      const response = await api.delete(`/api/gastos/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al eliminar gasto' };
    }
  },

  // Obtener categorías de gastos
  obtenerCategorias: async () => {
    try {
      const response = await api.get('/api/gastos/categorias');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener categorías' };
    }
  }
};

export default cajaService;