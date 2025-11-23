/**
 * Dashboard Principal
 * Vista con estadísticas y resumen del sistema
 */

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    ventasHoy: { cantidad: 0, total: 0 },
    productosStockBajo: 0,
    productosVencer: 0,
    cajaAbierta: false
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarEstadisticas();
  }, []);

  const cargarEstadisticas = async () => {
    try {
      setLoading(true);

      // Obtener ventas de hoy
      const hoy = new Date().toISOString().split('T')[0];
      const ventasRes = await api.get(`/api/ventas?fecha_desde=${hoy}&fecha_hasta=${hoy}`);
      const ventas = ventasRes.data.data || [];
      
      const ventasHoy = {
        cantidad: ventas.length,
        total: ventas.reduce((sum, v) => sum + parseFloat(v.total_venta), 0)
      };

      // Obtener productos con stock bajo
      const stockRes = await api.get('/api/productos/bajo-stock');
      const productosStockBajo = stockRes.data.data?.length || 0;

      // Obtener productos próximos a vencer
      const vencerRes = await api.get('/api/productos/proximos-vencer');
      const productosVencer = vencerRes.data.data?.length || 0;

      // Verificar si hay caja abierta
      let cajaAbierta = false;
      try {
        await api.get('/api/caja/actual');
        cajaAbierta = true;
      } catch (error) {
        cajaAbierta = false;
      }

      setStats({
        ventasHoy,
        productosStockBajo,
        productosVencer,
        cajaAbierta
      });
    } catch (error) {
      console.error('Error al cargar estadísticas:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-gray-300 border-t-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Bienvenido, {user?.nombres}
          </p>
        </div>
        <div className="text-sm text-gray-500">
          {new Date().toLocaleDateString('es-GT', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ventas del Día */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Ventas del Día</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.ventasHoy.cantidad}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Q{stats.ventasHoy.total.toFixed(2)}
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <svg
                className="w-6 h-6 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Stock Bajo */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Stock Bajo</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.productosStockBajo}
              </p>
              <p className="text-xs text-gray-500 mt-1">Productos</p>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg">
              <svg
                className="w-6 h-6 text-amber-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Próximos a Vencer */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Por Vencer</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.productosVencer}
              </p>
              <p className="text-xs text-gray-500 mt-1">Lotes (30 días)</p>
            </div>
            <div className="p-3 bg-red-50 rounded-lg">
              <svg
                className="w-6 h-6 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Estado de Caja */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Estado de Caja</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.cajaAbierta ? 'Abierta' : 'Cerrada'}
              </p>
              <p className="text-xs text-gray-500 mt-1">Hoy</p>
            </div>
            <div className={`p-3 rounded-lg ${stats.cajaAbierta ? 'bg-green-50' : 'bg-gray-50'}`}>
              <svg
                className={`w-6 h-6 ${stats.cajaAbierta ? 'text-green-600' : 'text-gray-600'}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Alertas */}
      {(stats.productosStockBajo > 0 || stats.productosVencer > 0) && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Alertas
          </h2>
          <div className="space-y-3">
            {stats.productosStockBajo > 0 && (
              <div className="flex items-start space-x-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <svg
                  className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-amber-900">
                    Stock Bajo
                  </p>
                  <p className="text-sm text-amber-700">
                    Hay {stats.productosStockBajo} producto(s) con stock bajo o agotado
                  </p>
                </div>
              </div>
            )}

            {stats.productosVencer > 0 && (
              <div className="flex items-start space-x-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <svg
                  className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-900">
                    Productos por Vencer
                  </p>
                  <p className="text-sm text-red-700">
                    Hay {stats.productosVencer} lote(s) próximos a vencer en los próximos 30 días
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Accesos Rápidos */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Accesos Rápidos
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <svg
              className="w-8 h-8 text-gray-600 mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span className="text-sm text-gray-700">Nueva Venta</span>
          </button>

          <button className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <svg
              className="w-8 h-8 text-gray-600 mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <span className="text-sm text-gray-700">Nueva Compra</span>
          </button>

          <button className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <svg
              className="w-8 h-8 text-gray-600 mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
            <span className="text-sm text-gray-700">Productos</span>
          </button>

          <button className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <svg
              className="w-8 h-8 text-gray-600 mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <span className="text-sm text-gray-700">Reportes</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;