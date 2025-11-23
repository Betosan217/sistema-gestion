/**
 * Servicio de API para POS (Punto de Venta)
 * Funciones específicas para operaciones de caja y comprobantes
 */

import api from './api';
import ventasService from './ventasService';

const posService = {
  // ============================================
  // VENTAS EN POS
  // ============================================

  /**
   * Crea una venta desde el POS
   * Retorna la venta creada para generar comprobante inmediatamente
   */
  crearVenta: async (data) => {
    try {
      const response = await api.post('/api/pos/venta', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al registrar venta en POS' };
    }
  },

  /**
   * Crea venta y genera comprobante automáticamente
   * Flujo completo del POS
   */
  crearVentaConComprobante: async (data) => {
    try {
      // 1. Crear la venta
      const ventaResponse = await posService.crearVenta(data);
      
      if (!ventaResponse.success) {
        throw { message: ventaResponse.message || 'Error al crear venta' };
      }

      const venta = ventaResponse.data;

      // 2. Generar comprobante automáticamente
      await posService.descargarComprobante(venta.id_venta);

      // 3. Retornar datos de la venta para mostrar en UI
      return {
        success: true,
        venta: venta,
        message: 'Venta registrada y comprobante generado'
      };
    } catch (error) {
      throw error.response?.data || error || { message: 'Error en el proceso de venta' };
    }
  },

  // ============================================
  // COMPROBANTES
  // ============================================

  /**
   * Descarga el comprobante PDF de una venta
   */
  descargarComprobante: async (idVenta) => {
    try {
      const response = await api.get(`/api/pos/comprobante/${idVenta}`, {
        responseType: 'blob'
      });

      // Crear URL del blob para descargar
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `comprobante_venta_${idVenta}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true, message: 'Comprobante descargado' };
    } catch (error) {
      throw error.response?.data || { message: 'Error al generar comprobante' };
    }
  },

  /**
   * Genera comprobante sin descargarlo (para preview)
   */
  generarComprobanteBlob: async (idVenta) => {
    try {
      const response = await api.get(`/api/pos/comprobante/${idVenta}`, {
        responseType: 'blob'
      });

      return {
        success: true,
        blob: new Blob([response.data], { type: 'application/pdf' }),
        url: window.URL.createObjectURL(new Blob([response.data]))
      };
    } catch (error) {
      throw error.response?.data || { message: 'Error al generar comprobante' };
    }
  },

  /**
   * Imprime el comprobante directamente
   */
  imprimirComprobante: async (idVenta) => {
    try {
      const response = await api.get(`/api/pos/comprobante/${idVenta}`, {
        responseType: 'blob'
      });

      // Crear URL del blob
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);

      // Abrir en nueva ventana para imprimir
      const printWindow = window.open(url, '_blank');
      
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
        };
      }

      return { success: true, message: 'Comprobante enviado a imprimir' };
    } catch (error) {
      throw error.response?.data || { message: 'Error al imprimir comprobante' };
    }
  },

  // ============================================
  // UTILIDADES POS
  // ============================================

  /**
   * Obtiene la última venta del usuario actual
   * Para reimprimir comprobante
   */
  obtenerUltimaVenta: async () => {
    try {
      const response = await api.get('/api/pos/ultima-venta');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener última venta' };
    }
  },

  /**
   * Obtiene productos más vendidos para acceso rápido
   */
  obtenerProductosRapidos: async () => {
    try {
      const response = await api.get('/api/pos/productos-rapidos');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al obtener productos rápidos' };
    }
  },
  /**
   * Busca productos en tiempo real para el POS
   */
  buscarProductos: async (termino) => {
    try {
      if (!termino || termino.trim().length === 0) {
        return { success: true, data: [] };
      }
      
      const response = await api.get('/api/pos/buscar-productos', {
        params: { q: termino }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al buscar productos' };
    }
  },

  /**
   * Crea un cliente rápido desde el POS
   */
  crearClienteRapido: async (data) => {
    try {
      const response = await api.post('/api/pos/cliente-rapido', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Error al crear cliente' };
    }
  },
  // ============================================
  // FUNCIONES AUXILIARES (usan ventasService)
  // ============================================

  /**
   * Busca una venta por ID (usa ventasService)
   */
  buscarVenta: async (idVenta) => {
    try {
      return await ventasService.obtener(idVenta);
    } catch (error) {
      throw error;
    }
  },

  /**
   * Obtiene estadísticas del día (usa ventasService)
   */
  obtenerEstadisticasDia: async () => {
    try {
      const hoy = new Date().toISOString().split('T')[0];
      return await ventasService.estadisticas(hoy, hoy);
    } catch (error) {
      throw error;
    }
  }
};

export default posService;