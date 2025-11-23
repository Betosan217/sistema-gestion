/**
 * Servicio de API para Reportes
 * Descarga de reportes en PDF
 */

import api from './api';

const reportesService = {
  // ============================================
  // REPORTES DE VENTAS
  // ============================================

  // Reporte de ventas del día
  reporteVentasDia: async (fecha = null, idUsuario = null) => {
    try {
      const params = {};
      if (fecha) params.fecha = fecha;
      if (idUsuario) params.id_usuario = idUsuario;

      const response = await api.get('/api/reportes/ventas-dia', {
        params,
        responseType: 'blob', // Importante para PDFs
        timeout: 120000, // 120 segundos = 2 minutos (aumentado para Plotly)
        onDownloadProgress: (progressEvent) => {
          // Opcional: puedes mostrar el progreso
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          console.log(`Descargando: ${percentCompleted}%`);
        }
      });

      // Verificar que la respuesta sea un PDF válido
      if (response.data.type !== 'application/pdf') {
        throw new Error('La respuesta no es un PDF válido');
      }

      // Crear URL del blob para descargar
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `ventas_${fecha || 'hoy'}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true, message: 'Reporte descargado correctamente' };
    } catch (error) {
      console.error('Error en reporteVentasDia:', error);
      
      // Manejo mejorado de errores
      if (error.code === 'ECONNABORTED') {
        throw { message: 'El reporte tardó demasiado en generarse. Intenta con menos datos o contacta al administrador.' };
      }
      
      throw error.response?.data || { message: 'Error al generar reporte de ventas' };
    }
  },

  // ============================================
  // REPORTES DE COMPRAS
  // ============================================

  // Reporte de compras por período
  reporteComprasPeriodo: async (fechaDesde, fechaHasta) => {
    try {
      if (!fechaDesde || !fechaHasta) {
        throw { message: 'Se requieren fecha desde y fecha hasta' };
      }

      const response = await api.get('/api/reportes/compras-periodo', {
        params: {
          fecha_desde: fechaDesde,
          fecha_hasta: fechaHasta
        },
        responseType: 'blob',
        timeout: 90000 // 90 segundos
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `compras_${fechaDesde}_${fechaHasta}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true, message: 'Reporte descargado' };
    } catch (error) {
      throw error.response?.data || { message: 'Error al generar reporte de compras' };
    }
  },

  // ============================================
  // REPORTES DE INVENTARIO
  // ============================================

  // Reporte de productos y existencias
  reporteProductosExistencias: async () => {
    try {
      const response = await api.get('/api/reportes/productos-existencias', {
        responseType: 'blob',
        timeout: 90000
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      const fecha = new Date().toISOString().split('T')[0];
      link.setAttribute('download', `productos_existencias_${fecha}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true, message: 'Reporte descargado' };
    } catch (error) {
      throw error.response?.data || { message: 'Error al generar reporte de inventario' };
    }
  },

  // ============================================
  // REPORTES DE CARTERAS
  // ============================================

  // Reporte de cartera de clientes
  reporteCarteraClientes: async () => {
    try {
      const response = await api.get('/api/reportes/cartera-clientes', {
        responseType: 'blob',
        timeout: 60000
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      const fecha = new Date().toISOString().split('T')[0];
      link.setAttribute('download', `cartera_clientes_${fecha}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true, message: 'Reporte descargado' };
    } catch (error) {
      throw error.response?.data || { message: 'Error al generar reporte de clientes' };
    }
  },

  // Reporte de cartera de proveedores
  reporteCarteraProveedores: async () => {
    try {
      const response = await api.get('/api/reportes/cartera-proveedores', {
        responseType: 'blob',
        timeout: 60000
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      const fecha = new Date().toISOString().split('T')[0];
      link.setAttribute('download', `cartera_proveedores_${fecha}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true, message: 'Reporte descargado' };
    } catch (error) {
      throw error.response?.data || { message: 'Error al generar reporte de proveedores' };
    }
  },

  // Reporte de cartera de empleados (solo admin)
  reporteCarteraEmpleados: async () => {
    try {
      const response = await api.get('/api/reportes/cartera-empleados', {
        responseType: 'blob',
        timeout: 60000
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      const fecha = new Date().toISOString().split('T')[0];
      link.setAttribute('download', `cartera_empleados_${fecha}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true, message: 'Reporte descargado' };
    } catch (error) {
      throw error.response?.data || { message: 'Error al generar reporte de empleados' };
    }
  },

  // ============================================
  // REPORTES DE CAJA
  // ============================================

  // Reporte de cierre mensual (solo admin)
  reporteCierreMensual: async (mes = null, año = null) => {
    try {
      const params = {};
      if (mes) params.mes = mes;
      if (año) params.año = año;

      const response = await api.get('/api/reportes/cierre-mensual', {
        params,
        responseType: 'blob',
        timeout: 90000
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      const nombreMes = mes || new Date().getMonth() + 1;
      const nombreAño = año || new Date().getFullYear();
      link.setAttribute('download', `cierre_mensual_${nombreAño}${nombreMes.toString().padStart(2, '0')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true, message: 'Reporte descargado' };
    } catch (error) {
      throw error.response?.data || { message: 'Error al generar reporte de cierre mensual' };
    }
  }
};

export default reportesService;