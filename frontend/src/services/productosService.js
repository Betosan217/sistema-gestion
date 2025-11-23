/**
 * Servicio de API para Productos, Variantes y Lotes
 */

import api from './api';

const productosService = {
  // ============================================
  // PRODUCTOS
  // ============================================
  
  // Listar todos los productos con paginación
  listar: async (page = 1, perPage = 10, filtros = {}) => {
    try {
      const params = { page, per_page: perPage };
      
      if (filtros.buscar) params.buscar = filtros.buscar;
      if (filtros.id_categoria) params.id_categoria = filtros.id_categoria;
      if (filtros.bajo_stock) params.bajo_stock = filtros.bajo_stock;
      if (filtros.activo !== undefined) params.activo = filtros.activo;
      
      const response = await api.get('/api/productos', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar productos' };
    }
  },

  // Obtener productos con stock bajo
  obtenerBajoStock: async () => {
    try {
      const response = await api.get('/api/productos/bajo-stock');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener productos' };
    }
  },

  // Obtener lotes próximos a vencer
  obtenerProximosVencer: async () => {
    try {
      const response = await api.get('/api/productos/proximos-vencer');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener lotes' };
    }
  },

  // Obtener un producto por ID
  obtener: async (id) => {
    try {
      const response = await api.get(`/api/productos/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener producto' };
    }
  },

  // Crear nuevo producto
  crear: async (data) => {
    try {
      const response = await api.post('/api/productos', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al crear producto' };
    }
  },

  // Actualizar producto
  actualizar: async (id, data) => {
    try {
      const response = await api.put(`/api/productos/${id}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar producto' };
    }
  },

  // Eliminar producto
  eliminar: async (id) => {
    try {
      const response = await api.delete(`/api/productos/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al eliminar producto' };
    }
  },

  // ============================================
  // VARIANTES
  // ============================================

  // Listar variantes de un producto
  listarVariantes: async (idProducto) => {
    try {
      const response = await api.get(`/api/productos/${idProducto}/variantes`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar variantes' };
    }
  },

  // Crear variante
  crearVariante: async (idProducto, data) => {
    try {
      const response = await api.post(`/api/productos/${idProducto}/variantes`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al crear variante' };
    }
  },

  // Actualizar variante
  actualizarVariante: async (idVariante, data) => {
    try {
      const response = await api.put(`/api/productos/variantes/${idVariante}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar variante' };
    }
  },

  // Eliminar variante
  eliminarVariante: async (idVariante) => {
    try {
      const response = await api.delete(`/api/productos/variantes/${idVariante}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al eliminar variante' };
    }
  },

  // ============================================
  // LOTES
  // ============================================

  // Listar lotes de un producto
  listarLotes: async (idProducto, conStock = false) => {
    try {
      const params = {};
      if (conStock) params.con_stock = 'true';
      
      const response = await api.get(`/api/productos/${idProducto}/lotes`, { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al listar lotes' };
    }
  },

  // Obtener un lote por ID
  obtenerLote: async (idLote) => {
    try {
      const response = await api.get(`/api/productos/lotes/${idLote}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener lote' };
    }
  },

  // Crear lote
  crearLote: async (idProducto, data) => {
    try {
      const response = await api.post(`/api/productos/${idProducto}/lotes`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al crear lote' };
    }
  },

  // Actualizar lote
  actualizarLote: async (idLote, data) => {
    try {
      const response = await api.put(`/api/productos/lotes/${idLote}`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al actualizar lote' };
    }
  }
};

export default productosService;