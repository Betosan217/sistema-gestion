/**
 * Módulo de Reportes
 * Generación y descarga de reportes en PDF
 * Diseño moderno, minimalista y profesional
 */

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/common/Alert';
import reportesService from '../../services/reportesService';

const Reportes = () => {
  const { user } = useAuth();
  const [alert, setAlert] = useState(null);
  const [generando, setGenerando] = useState(null);

  // Estados para formularios de reportes
  const [fechaVentas, setFechaVentas] = useState('');
  const [fechaDesdeCompras, setFechaDesdeCompras] = useState('');
  const [fechaHastaCompras, setFechaHastaCompras] = useState('');
  const [mesCierre, setMesCierre] = useState('');
  const [añoCierre, setAñoCierre] = useState('');

  // Mostrar alerta
  const mostrarAlerta = (tipo, mensaje) => {
    setAlert({ type: tipo, message: mensaje });
    setTimeout(() => setAlert(null), 5000);
  };

  // Generar reporte de ventas del día
  const generarReporteVentasDia = async () => {
    try {
      setGenerando('ventas-dia');
      await reportesService.reporteVentasDia(fechaVentas || null);
      mostrarAlerta('success', 'Reporte de ventas descargado exitosamente');
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al generar reporte');
    } finally {
      setGenerando(null);
    }
  };

  // Generar reporte de compras por período
  const generarReporteCompras = async () => {
    if (!fechaDesdeCompras || !fechaHastaCompras) {
      mostrarAlerta('error', 'Debe seleccionar ambas fechas');
      return;
    }

    try {
      setGenerando('compras-periodo');
      await reportesService.reporteComprasPeriodo(fechaDesdeCompras, fechaHastaCompras);
      mostrarAlerta('success', 'Reporte de compras descargado exitosamente');
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al generar reporte');
    } finally {
      setGenerando(null);
    }
  };

  // Generar reporte de productos y existencias
  const generarReporteInventario = async () => {
    try {
      setGenerando('inventario');
      await reportesService.reporteProductosExistencias();
      mostrarAlerta('success', 'Reporte de inventario descargado exitosamente');
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al generar reporte');
    } finally {
      setGenerando(null);
    }
  };

  // Generar reporte de cartera de clientes
  const generarReporteClientes = async () => {
    try {
      setGenerando('clientes');
      await reportesService.reporteCarteraClientes();
      mostrarAlerta('success', 'Reporte de clientes descargado exitosamente');
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al generar reporte');
    } finally {
      setGenerando(null);
    }
  };

  // Generar reporte de cartera de proveedores
  const generarReporteProveedores = async () => {
    try {
      setGenerando('proveedores');
      await reportesService.reporteCarteraProveedores();
      mostrarAlerta('success', 'Reporte de proveedores descargado exitosamente');
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al generar reporte');
    } finally {
      setGenerando(null);
    }
  };

  // Generar reporte de cartera de empleados
  const generarReporteEmpleados = async () => {
    try {
      setGenerando('empleados');
      await reportesService.reporteCarteraEmpleados();
      mostrarAlerta('success', 'Reporte de empleados descargado exitosamente');
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al generar reporte');
    } finally {
      setGenerando(null);
    }
  };

  // Generar reporte de cierre mensual
  const generarReporteCierre = async () => {
    try {
      setGenerando('cierre-mensual');
      await reportesService.reporteCierreMensual(
        mesCierre || null,
        añoCierre || null
      );
      mostrarAlerta('success', 'Reporte de cierre mensual descargado exitosamente');
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al generar reporte');
    } finally {
      setGenerando(null);
    }
  };

  // Obtener fecha de hoy en formato YYYY-MM-DD
  const getFechaHoy = () => {
    return new Date().toISOString().split('T')[0];
  };

  // Obtener mes y año actuales
  const getMesActual = () => new Date().getMonth() + 1;
  const getAñoActual = () => new Date().getFullYear();

  // Componente de tarjeta de reporte
  const ReporteCard = ({ titulo, descripcion, icono, accion, generandoId, children, iconColor = "text-[#16C79A]" }) => (
    <div className="bg-white border border-gray-200/70 rounded-xl p-6 hover:shadow-lg hover:shadow-teal-500/10 hover:border-teal-200 transition-all duration-300 group">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0">
          <div className={`w-12 h-12 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
            <div className={iconColor}>
              {icono}
            </div>
          </div>
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-bold text-[#19456B] mb-1">{titulo}</h3>
          <p className="text-sm text-gray-600 mb-4">{descripcion}</p>
          
          {children}
          
          <button
            onClick={accion}
            disabled={generando === generandoId}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white rounded-xl text-sm font-medium shadow-lg shadow-teal-500/30 hover:shadow-xl hover:shadow-teal-500/40 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-200"
          >
            {generando === generandoId ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Generando...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Descargar PDF
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-[#16C79A] to-[#19456B] rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Reportes</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Genera y descarga reportes en formato PDF
            </p>
          </div>
        </div>
      </div>

      {/* Alertas */}
      {alert && (
        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert(null)}
        />
      )}

      {/* Sección: Reportes de Ventas */}
      <div>
        <h2 className="text-lg font-bold text-[#19456B] mb-4 flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-green-50 to-green-100 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          Reportes de Ventas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ReporteCard
            titulo="Ventas del Día"
            descripcion="Reporte detallado de todas las ventas realizadas en un día específico"
            generandoId="ventas-dia"
            accion={generarReporteVentasDia}
            iconColor="text-green-600"
            icono={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            }
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">
                Fecha (opcional, por defecto hoy)
              </label>
              <input
                type="date"
                value={fechaVentas}
                onChange={(e) => setFechaVentas(e.target.value)}
                max={getFechaHoy()}
                className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              />
            </div>
          </ReporteCard>
        </div>
      </div>

      {/* Sección: Reportes de Compras */}
      <div>
        <h2 className="text-lg font-bold text-[#19456B] mb-4 flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          Reportes de Compras
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ReporteCard
            titulo="Compras por Período"
            descripcion="Reporte de todas las compras realizadas en un rango de fechas"
            generandoId="compras-periodo"
            accion={generarReporteCompras}
            iconColor="text-blue-600"
            icono={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            }
          >
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  Fecha Desde <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={fechaDesdeCompras}
                  onChange={(e) => setFechaDesdeCompras(e.target.value)}
                  max={getFechaHoy()}
                  className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  Fecha Hasta <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={fechaHastaCompras}
                  onChange={(e) => setFechaHastaCompras(e.target.value)}
                  max={getFechaHoy()}
                  min={fechaDesdeCompras}
                  className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                />
              </div>
            </div>
          </ReporteCard>
        </div>
      </div>

      {/* Sección: Reportes de Inventario */}
      <div>
        <h2 className="text-lg font-bold text-[#19456B] mb-4 flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          Reportes de Inventario
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ReporteCard
            titulo="Productos y Existencias"
            descripcion="Inventario completo con alertas de stock bajo y productos próximos a vencer"
            generandoId="inventario"
            accion={generarReporteInventario}
            iconColor="text-purple-600"
            icono={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
            }
          >
            <div className="bg-gradient-to-r from-purple-50 to-purple-100/50 border border-purple-200 rounded-lg p-3">
              <p className="text-xs text-purple-700">
                <svg className="w-4 h-4 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                No requiere parámetros. Se generará con la información actual.
              </p>
            </div>
          </ReporteCard>
        </div>
      </div>

      {/* Sección: Reportes de Carteras */}
      <div>
        <h2 className="text-lg font-bold text-[#19456B] mb-4 flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          Reportes de Carteras
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <ReporteCard
            titulo="Cartera de Clientes"
            descripcion="Listado completo de todos los clientes activos"
            generandoId="clientes"
            accion={generarReporteClientes}
            iconColor="text-amber-600"
            icono={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            }
          />

          <ReporteCard
            titulo="Cartera de Proveedores"
            descripcion="Listado completo de todos los proveedores activos"
            generandoId="proveedores"
            accion={generarReporteProveedores}
            iconColor="text-amber-600"
            icono={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            }
          />

          {user?.id_rol === 1 && (
            <ReporteCard
              titulo="Cartera de Empleados"
              descripcion="Listado de empleados con información salarial (Solo Admin)"
              generandoId="empleados"
              accion={generarReporteEmpleados}
              iconColor="text-amber-600"
              icono={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              }
            />
          )}
        </div>
      </div>

      {/* Sección: Reportes de Caja (Solo Admin) */}
      {user?.id_rol === 1 && (
        <div>
          <h2 className="text-lg font-bold text-[#19456B] mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-red-50 to-red-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            Reportes de Caja
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ReporteCard
              titulo="Cierre Mensual"
              descripcion="Consolidado de todos los cierres de caja del mes"
              generandoId="cierre-mensual"
              accion={generarReporteCierre}
              iconColor="text-red-600"
              icono={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              }
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">
                    Mes (opcional)
                  </label>
                  <select
                    value={mesCierre}
                    onChange={(e) => setMesCierre(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                  >
                    <option value="">Actual</option>
                    <option value="1">Enero</option>
                    <option value="2">Febrero</option>
                    <option value="3">Marzo</option>
                    <option value="4">Abril</option>
                    <option value="5">Mayo</option>
                    <option value="6">Junio</option>
                    <option value="7">Julio</option>
                    <option value="8">Agosto</option>
                    <option value="9">Septiembre</option>
                    <option value="10">Octubre</option>
                    <option value="11">Noviembre</option>
                    <option value="12">Diciembre</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">
                    Año (opcional)
                  </label>
                  <input
                    type="number"
                    value={añoCierre}
                    onChange={(e) => setAñoCierre(e.target.value)}
                    placeholder={getAñoActual().toString()}
                    min="2020"
                    max={getAñoActual()}
                    className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                  />
                </div>
              </div>
            </ReporteCard>
          </div>
        </div>
      )}
    </div>
  )
}
export default Reportes;