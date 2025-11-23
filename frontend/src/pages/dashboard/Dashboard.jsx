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

      {/* Stats Grid - DISEÑO COMPACTO CON GRADIENTES VARIADOS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ventas del Día */}
        <div className="bg-gradient-to-br from-[#16C79A] via-teal-500 to-cyan-600 rounded-lg p-4 text-white shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p className="text-xs font-medium text-teal-50 mb-1">Ventas del Día</p>
          <p className="text-2xl font-bold mb-1">{stats.ventasHoy.cantidad}</p>
          <p className="text-xs text-teal-50">
            Q{stats.ventasHoy.total.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        {/* Stock Bajo */}
        <div className="bg-gradient-to-br from-amber-500 via-orange-500 to-red-500 rounded-lg p-4 text-white shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
          <p className="text-xs font-medium text-orange-50 mb-1">Stock Bajo</p>
          <p className="text-2xl font-bold mb-1">{stats.productosStockBajo}</p>
          <p className="text-xs text-orange-50">Productos</p>
        </div>

        {/* Próximos a Vencer */}
        <div className="bg-gradient-to-br from-[#19456B] via-slate-700 to-gray-900 rounded-lg p-4 text-white shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p className="text-xs font-medium text-slate-100 mb-1">Por Vencer</p>
          <p className="text-2xl font-bold mb-1">{stats.productosVencer}</p>
          <p className="text-xs text-slate-100">Lotes (30 días)</p>
        </div>

        {/* Estado de Caja */}
        <div className={`bg-gradient-to-br ${stats.cajaAbierta ? 'from-emerald-500 via-[#16C79A] to-teal-600' : 'from-gray-600 via-gray-700 to-gray-900'} rounded-lg p-4 text-white shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1`}>
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </div>
          <p className={`text-xs font-medium mb-1 ${stats.cajaAbierta ? 'text-emerald-50' : 'text-gray-100'}`}>Estado de Caja</p>
          <p className="text-2xl font-bold mb-1">{stats.cajaAbierta ? 'Abierta' : 'Cerrada'}</p>
          <p className={`text-xs ${stats.cajaAbierta ? 'text-emerald-50' : 'text-gray-100'}`}>Hoy</p>
        </div>
      </div>

      {/* Alertas */}
      {(stats.productosStockBajo > 0 || stats.productosVencer > 0) && (
        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center mb-3">
            <svg className="w-4 h-4 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h2 className="text-base font-bold text-gray-900">
              Alertas del Sistema
            </h2>
          </div>
          <div className="space-y-2">
            {stats.productosStockBajo > 0 && (
              <div className="flex items-start space-x-2 p-3 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg">
                <div className="p-1.5 bg-amber-100 rounded-lg">
                  <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-amber-900">
                    Stock Bajo
                  </p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    Hay {stats.productosStockBajo} producto(s) con stock bajo o agotado. Considera realizar un pedido.
                  </p>
                </div>
              </div>
            )}

            {stats.productosVencer > 0 && (
              <div className="flex items-start space-x-2 p-3 bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-lg">
                <div className="p-1.5 bg-red-100 rounded-lg">
                  <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-red-900">
                    Productos por Vencer
                  </p>
                  <p className="text-xs text-red-700 mt-0.5">
                    Hay {stats.productosVencer} lote(s) próximos a vencer en los próximos 30 días. Revisa el inventario.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Accesos Rápidos */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
        <div className="flex items-center mb-4">
          <svg className="w-4 h-4 text-[#16C79A] mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <h2 className="text-base font-bold text-gray-900">
            Accesos Rápidos
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button className="group relative overflow-hidden bg-gradient-to-br from-[#16C79A] via-teal-500 to-cyan-600 hover:from-cyan-600 hover:to-[#16C79A] rounded-lg p-4 text-white shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
            <div className="relative z-10">
              <div className="mb-2 transform group-hover:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <span className="text-xs font-semibold">Nueva Venta</span>
            </div>
            <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-all duration-300"></div>
          </button>

          <button className="group relative overflow-hidden bg-gradient-to-br from-[#19456B] via-indigo-700 to-blue-900 hover:from-blue-900 hover:to-[#19456B] rounded-lg p-4 text-white shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
            <div className="relative z-10">
              <div className="mb-2 transform group-hover:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <span className="text-xs font-semibold">Nueva Compra</span>
            </div>
            <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-all duration-300"></div>
          </button>

          <button className="group relative overflow-hidden bg-gradient-to-br from-gray-700 via-gray-800 to-black hover:from-black hover:to-gray-700 rounded-lg p-4 text-white shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
            <div className="relative z-10">
              <div className="mb-2 transform group-hover:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <span className="text-xs font-semibold">Productos</span>
            </div>
            <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-all duration-300"></div>
          </button>

          <button className="group relative overflow-hidden bg-gradient-to-br from-emerald-500 via-[#16C79A] to-teal-600 hover:from-teal-600 hover:to-emerald-500 rounded-lg p-4 text-white shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
            <div className="relative z-10">
              <div className="mb-2 transform group-hover:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <span className="text-xs font-semibold">Reportes</span>
            </div>
            <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-all duration-300"></div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;