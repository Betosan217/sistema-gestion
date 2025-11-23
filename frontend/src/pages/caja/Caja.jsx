/**
 * Módulo de Caja - Diseño Moderno
 * Gestión de cierres de caja diarios y gastos operativos
 */

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import cajaService from '../../services/cajaService';

const Caja = () => {
  const { user, token } = useAuth();
  
  const [cajaActual, setCajaActual] = useState(null);
  const [cierres, setCierres] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingCaja, setLoadingCaja] = useState(false);
  const [alert, setAlert] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // Modales
  const [modalAbrirCaja, setModalAbrirCaja] = useState(false);
  const [modalCerrarCaja, setModalCerrarCaja] = useState(false);
  const [modalGasto, setModalGasto] = useState(false);
  const [modalDetalleCierre, setModalDetalleCierre] = useState(false);
  const [cierreDetalle, setCierreDetalle] = useState(null);

  // Formularios
  const [formAbrirCaja, setFormAbrirCaja] = useState({
    monto_inicial: '',
    observaciones: ''
  });

  const [formCerrarCaja, setFormCerrarCaja] = useState({
    total_efectivo: '',
    observaciones: ''
  });

  const [formGasto, setFormGasto] = useState({
    concepto: '',
    categoria: '',
    monto: '',
    observaciones: ''
  });

  // Filtros
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  // Paginación
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total: 0,
    pages: 1
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!token) return;
    cargarCategorias();
    verificarCajaActual();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    cargarCierres();
  }, [token, pagination.page, fechaDesde, fechaHasta]);

  // Cargar categorías de gastos
  const cargarCategorias = async () => {
    try {
      const response = await cajaService.obtenerCategorias();
      if (response.success) {
        setCategorias(response.data);
      }
    } catch (error) {
      console.error('Error al cargar categorías:', error);
    }
  };

  // Verificar si hay caja abierta
  const verificarCajaActual = async () => {
    try {
      setLoadingCaja(true);
      const response = await cajaService.obtenerCajaActual();
      if (response.success) {
        setCajaActual(response.data);
      }
    } catch (error) {
      setCajaActual(null);
    } finally {
      setLoadingCaja(false);
      setLoading(false);
    }
  };

  // Cargar cierres
  const cargarCierres = async () => {
    try {
      const filtros = {
        fecha_desde: fechaDesde || undefined,
        fecha_hasta: fechaHasta || undefined
      };
      
      const response = await cajaService.listarCierres(pagination.page, pagination.per_page, filtros);
      
      if (response.success) {
        setCierres(response.data);
        setPagination(response.pagination);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar cierres');
    }
  };

  // Mostrar alerta
  const mostrarAlerta = (tipo, mensaje) => {
    setAlert({ type: tipo, message: mensaje });
    setTimeout(() => setAlert(null), 5000);
  };

  // Abrir modal para abrir caja
  const handleAbrirCajaModal = async () => {
    try {
      const response = await cajaService.sugerirMontoInicial();
      if (response.success) {
        setFormAbrirCaja({
          monto_inicial: response.data.monto_sugerido.toString(),
          observaciones: ''
        });
        if (response.data.tiene_cierre_previo) {
          mostrarAlerta('info', response.data.mensaje);
        }
      }
    } catch (error) {
      setFormAbrirCaja({
        monto_inicial: '0',
        observaciones: ''
      });
    }
    setErrors({});
    setModalAbrirCaja(true);
  };

  // Abrir caja
  const handleAbrirCaja = async () => {
    if (!formAbrirCaja.monto_inicial || parseFloat(formAbrirCaja.monto_inicial) < 0) {
      setErrors({ monto_inicial: 'Ingrese un monto válido' });
      return;
    }

    try {
      setGuardando(true);
      const datos = {
        monto_inicial: parseFloat(formAbrirCaja.monto_inicial),
        observaciones: formAbrirCaja.observaciones
      };
      
      await cajaService.abrirCaja(datos);
      mostrarAlerta('success', 'Caja abierta exitosamente');
      setModalAbrirCaja(false);
      verificarCajaActual();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al abrir caja');
    } finally {
      setGuardando(false);
    }
  };

  // Abrir modal para cerrar caja
  const handleCerrarCajaModal = () => {
    setFormCerrarCaja({
      total_efectivo: cajaActual?.resumen_dia?.efectivo_esperado?.toFixed(2) || '0',
      observaciones: ''
    });
    setErrors({});
    setModalCerrarCaja(true);
  };

  // Cerrar caja
  const handleCerrarCaja = async () => {
    if (!formCerrarCaja.total_efectivo || parseFloat(formCerrarCaja.total_efectivo) < 0) {
      setErrors({ total_efectivo: 'Ingrese el efectivo contado' });
      return;
    }

    try {
      setGuardando(true);
      const datos = {
        total_efectivo: parseFloat(formCerrarCaja.total_efectivo),
        observaciones: formCerrarCaja.observaciones
      };
      
      const response = await cajaService.cerrarCaja(datos);
      mostrarAlerta('success', response.message || 'Caja cerrada exitosamente');
      setModalCerrarCaja(false);
      setCajaActual(null);
      cargarCierres();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cerrar caja');
    } finally {
      setGuardando(false);
    }
  };

  // Calcular diferencia en tiempo real
  const calcularDiferencia = () => {
    if (!formCerrarCaja.total_efectivo || !cajaActual) return 0;
    const contado = parseFloat(formCerrarCaja.total_efectivo) || 0;
    const esperado = cajaActual.resumen_dia?.efectivo_esperado || 0;
    return contado - esperado;
  };

  // Abrir modal para registrar gasto
  const handleRegistrarGastoModal = () => {
    setFormGasto({
      concepto: '',
      categoria: '',
      monto: '',
      observaciones: ''
    });
    setErrors({});
    setModalGasto(true);
  };

  // Registrar gasto
  const handleRegistrarGasto = async () => {
    const newErrors = {};
    
    if (!formGasto.concepto.trim()) {
      newErrors.concepto = 'El concepto es requerido';
    }
    
    if (!formGasto.categoria) {
      newErrors.categoria = 'La categoría es requerida';
    }
    
    if (!formGasto.monto || parseFloat(formGasto.monto) <= 0) {
      newErrors.monto = 'Ingrese un monto válido';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setGuardando(true);
      const datos = {
        concepto: formGasto.concepto,
        categoria: formGasto.categoria,
        monto: parseFloat(formGasto.monto),
        observaciones: formGasto.observaciones
      };
      
      await cajaService.crearGasto(datos);
      mostrarAlerta('success', 'Gasto registrado exitosamente');
      setModalGasto(false);
      verificarCajaActual();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al registrar gasto');
    } finally {
      setGuardando(false);
    }
  };

  // Ver detalle de cierre
  const verDetalleCierre = async (cierre) => {
    try {
      const response = await cajaService.obtenerCierre(cierre.id_cierre);
      if (response.success) {
        setCierreDetalle(response.data);
        setModalDetalleCierre(true);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar detalle');
    }
  };

  // Formatear precios
  const formatearPrecio = (precio) => {
    return `Q ${parseFloat(precio).toFixed(2)}`;
  };

  // Formatear fecha
  const formatearFecha = (fecha) => {
    if (!fecha) return '-';
    return new Date(fecha).toLocaleDateString('es-GT', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Columnas de la tabla
  const columns = [
    { key: 'numero_cierre', label: 'Número' },
    {
      key: 'usuario',
      label: 'Usuario',
      render: (row) => row.usuario?.nombre_completo || '-'
    },
    {
      key: 'fecha_apertura',
      label: 'Apertura',
      render: (row) => formatearFecha(row.fecha_apertura)
    },
    {
      key: 'fecha_cierre',
      label: 'Cierre',
      render: (row) => row.fecha_cierre ? formatearFecha(row.fecha_cierre) : '-'
    },
    {
      key: 'total_ventas',
      label: 'Ventas',
      render: (row) => formatearPrecio(row.total_ventas)
    },
    {
      key: 'total_efectivo',
      label: 'Efectivo',
      render: (row) => formatearPrecio(row.total_efectivo)
    },
    {
      key: 'diferencia',
      label: 'Diferencia',
      render: (row) => (
        <span className={`font-semibold ${
          parseFloat(row.diferencia) > 0.01 ? 'text-green-600' :
          parseFloat(row.diferencia) < -0.01 ? 'text-red-600' :
          'text-gray-600'
        }`}>
          {formatearPrecio(row.diferencia)}
        </span>
      )
    },
    {
      key: 'esta_cerrado',
      label: 'Estado',
      render: (row) => (
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full ${
          row.esta_cerrado 
            ? 'bg-gradient-to-r from-gray-100 to-gray-50 text-gray-700 border border-gray-200' 
            : 'bg-gradient-to-r from-teal-50 to-cyan-50 text-[#16C79A] border border-teal-200'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${
            row.esta_cerrado ? 'bg-gray-500' : 'bg-gradient-to-br from-[#16C79A] to-teal-600'
          }`}></span>
          {row.esta_cerrado ? 'Cerrada' : 'Abierta'}
        </span>
      )
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-[#19456B] to-[#16C79A] bg-clip-text text-transparent">
            Caja
          </h1>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-[#16C79A]"></span>
            Gestión de caja diaria y gastos operativos
          </p>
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

      {/* Estado de Caja Actual */}
      <div className="bg-gradient-to-br from-white via-teal-50/20 to-white border border-teal-100/50 rounded-xl p-6 shadow-lg shadow-teal-500/5">
        {loadingCaja ? (
          <LoadingSpinner size="sm" text="Verificando caja..." />
        ) : cajaActual ? (
          <>
            {/* Caja Abierta */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/30 transition-transform duration-200 hover:scale-105">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Caja Abierta</h2>
                  <p className="text-sm text-[#16C79A] font-medium flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full animate-pulse"></span>
                    {cajaActual.numero_cierre}
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleRegistrarGastoModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-teal-200 rounded-xl text-sm font-medium text-[#19456B] bg-gradient-to-r from-teal-50 to-cyan-50 hover:from-teal-100 hover:to-cyan-100 transition-all duration-200 shadow-sm hover:shadow-md hover:scale-105"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Registrar Gasto
                </button>
                <button
                  onClick={handleCerrarCajaModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-transparent rounded-xl text-sm font-medium text-white bg-gradient-to-r from-[#16C79A] to-[#19456B] hover:shadow-lg hover:shadow-teal-500/30 transition-all duration-200 hover:scale-105"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Cerrar Caja
                </button>
              </div>
            </div>

            {/* Resumen del Día */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gradient-to-br from-gray-50 via-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200 transition-all duration-200 hover:shadow-md group">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Monto Inicial</p>
                  <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <p className="text-2xl font-bold text-gray-900">{formatearPrecio(cajaActual.monto_inicial)}</p>
              </div>

              <div className="bg-gradient-to-br from-teal-50 via-cyan-50 to-teal-50 p-4 rounded-xl border border-teal-200 transition-all duration-200 hover:shadow-md hover:shadow-teal-500/20 group">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#16C79A] uppercase tracking-wider">Ventas Totales</p>
                  <div className="w-8 h-8 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-200">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                </div>
                <p className="text-2xl font-bold text-[#19456B]">{formatearPrecio(cajaActual.resumen_dia?.total_ventas || 0)}</p>
                <p className="text-xs text-[#16C79A] mt-1 font-medium">{cajaActual.resumen_dia?.cantidad_ventas || 0} ventas realizadas</p>
              </div>

              <div className="bg-gradient-to-br from-red-50 via-red-50 to-red-100 p-4 rounded-xl border border-red-200 transition-all duration-200 hover:shadow-md hover:shadow-red-500/20 group">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-red-600 uppercase tracking-wider">Compras</p>
                  <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-200">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                </div>
                <p className="text-2xl font-bold text-red-900">{formatearPrecio(cajaActual.resumen_dia?.total_compras || 0)}</p>
              </div>

              <div className="bg-gradient-to-br from-amber-50 via-amber-50 to-amber-100 p-4 rounded-xl border border-amber-200 transition-all duration-200 hover:shadow-md hover:shadow-amber-500/20 group">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Gastos</p>
                  <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-amber-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-200">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                </div>
                <p className="text-2xl font-bold text-amber-900">{formatearPrecio(cajaActual.resumen_dia?.total_gastos || 0)}</p>
              </div>
            </div>

            {/* Ventas por Método de Pago */}
            <div className="mb-6">
              <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                <span className="w-1 h-4 bg-gradient-to-b from-[#16C79A] to-teal-600 rounded-full"></span>
                Ventas por Método de Pago
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white border border-teal-100 p-4 rounded-xl transition-all duration-200 hover:shadow-md hover:border-teal-200 group">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-green-50 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                      <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500">Efectivo</p>
                      <p className="text-lg font-bold text-gray-900">{formatearPrecio(cajaActual.resumen_dia?.ventas_por_metodo?.efectivo || 0)}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-teal-100 p-4 rounded-xl transition-all duration-200 hover:shadow-md hover:border-teal-200 group">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500">Tarjeta</p>
                      <p className="text-lg font-bold text-gray-900">{formatearPrecio(cajaActual.resumen_dia?.ventas_por_metodo?.tarjeta || 0)}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-teal-100 p-4 rounded-xl transition-all duration-200 hover:shadow-md hover:border-teal-200 group">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-purple-50 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                      <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500">Transferencia</p>
                      <p className="text-lg font-bold text-gray-900">{formatearPrecio(cajaActual.resumen_dia?.ventas_por_metodo?.transferencia || 0)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Efectivo Esperado */}
            <div className="bg-gradient-to-br from-teal-50 via-cyan-50 to-teal-50 border border-teal-200 p-5 rounded-xl shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#19456B] font-bold flex items-center gap-2">
                    <span className="w-2 h-2 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                    Efectivo Esperado en Caja
                  </p>
                  <p className="text-xs text-[#16C79A] mt-1.5 font-medium">
                    Monto Inicial + Ventas - Compras - Gastos - Devoluciones
                  </p>
                </div>
                <p className="text-3xl font-bold text-[#19456B]">
                  {formatearPrecio(cajaActual.resumen_dia?.efectivo_esperado || 0)}
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Caja Cerrada */}
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-50 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-md">
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">No hay caja abierta</h2>
              <p className="text-sm text-gray-500 mb-6">Abre la caja para comenzar a operar</p>
              <button
                onClick={handleAbrirCajaModal}
                className="inline-flex items-center gap-2 px-6 py-3 border border-transparent rounded-xl text-sm font-medium text-white bg-gradient-to-r from-[#16C79A] to-[#19456B] hover:shadow-lg hover:shadow-teal-500/30 transition-all duration-200 hover:scale-105"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                </svg>
                Abrir Caja
              </button>
            </div>
          </>
        )}
      </div>

      {/* Filtros */}
      <div className="bg-gradient-to-br from-white via-teal-50/10 to-white border border-teal-100/50 rounded-xl p-5 shadow-sm">
        <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
          <span className="w-1 h-4 bg-gradient-to-b from-[#16C79A] to-teal-600 rounded-full"></span>
          Historial de Cierres
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wider">Desde</label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => {
                setFechaDesde(e.target.value);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="block w-full px-4 py-2.5 border border-teal-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 bg-white"
              placeholder="Desde"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wider">Hasta</label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => {
                setFechaHasta(e.target.value);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="block w-full px-4 py-2.5 border border-teal-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 bg-white"
              placeholder="Hasta"
            />
          </div>
        </div>
      </div>

      {/* Tabla de Cierres */}
      <div className="bg-gradient-to-br from-white via-teal-50/10 to-white border border-teal-100/50 rounded-xl overflow-hidden shadow-lg">
        {cierres.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-50 rounded-xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500">No hay cierres registrados</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-teal-100">
                <thead className="bg-gradient-to-r from-teal-50 via-cyan-50 to-teal-50">
                  <tr>
                    {columns.map((col) => (
                      <th key={col.key} className="px-6 py-4 text-left text-xs font-bold text-[#19456B] uppercase tracking-wider">
                        {col.label}
                      </th>
                    ))}
                    <th className="px-6 py-4 text-right text-xs font-bold text-[#19456B] uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-teal-50">
                  {cierres.map((cierre, index) => (
                    <tr key={cierre.id_cierre} className="hover:bg-gradient-to-r hover:from-teal-50/50 hover:to-cyan-50/50 transition-all duration-200 group">
                      {columns.map((column) => (
                        <td key={column.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {column.render ? column.render(cierre) : cierre[column.key]}
                        </td>
                      ))}
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => verDetalleCierre(cierre)}
                          className="p-2 text-[#16C79A] hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 rounded-lg transition-all duration-200 hover:scale-110"
                          title="Ver detalle"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            <div className="px-6 py-4 border-t border-teal-100 bg-gradient-to-r from-teal-50/30 via-cyan-50/30 to-teal-50/30">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 font-medium">
                  Mostrando <span className="text-[#16C79A] font-bold">{cierres.length}</span> de <span className="text-[#16C79A] font-bold">{pagination.total}</span> cierres
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="px-4 py-2 border border-teal-200 rounded-lg text-sm font-medium text-[#19456B] hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105"
                  >
                    Anterior
                  </button>
                  <span className="px-4 py-2 text-sm font-medium text-gray-700 flex items-center gap-2">
                    Página <span className="text-[#16C79A] font-bold">{pagination.page}</span> de <span className="text-[#16C79A] font-bold">{pagination.pages}</span>
                  </span>
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page >= pagination.pages}
                    className="px-4 py-2 border border-teal-200 rounded-lg text-sm font-medium text-[#19456B] hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal Abrir Caja */}
      <Modal
        isOpen={modalAbrirCaja}
        onClose={() => setModalAbrirCaja(false)}
        title="Abrir Caja"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Monto Inicial <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formAbrirCaja.monto_inicial}
              onChange={(e) => setFormAbrirCaja(prev => ({ ...prev, monto_inicial: e.target.value }))}
              step="0.01"
              min="0"
              className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                errors.monto_inicial ? 'border-red-500' : 'border-teal-200'
              }`}
              placeholder="0.00"
            />
            {errors.monto_inicial && (
              <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.monto_inicial}
              </p>
            )}
            <p className="mt-2 text-xs text-gray-500 flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-[#16C79A]"></span>
              Monto sugerido del cierre anterior. Puede ajustarlo si es necesario.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Observaciones
            </label>
            <textarea
              value={formAbrirCaja.observaciones}
              onChange={(e) => setFormAbrirCaja(prev => ({ ...prev, observaciones: e.target.value }))}
              rows="3"
              className="w-full px-4 py-2.5 border border-teal-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              placeholder="Observaciones opcionales..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-teal-100">
            <button
              onClick={() => setModalAbrirCaja(false)}
              className="px-5 py-2.5 border border-teal-200 rounded-xl text-sm font-medium text-[#19456B] hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 transition-all duration-200"
            >
              Cancelar
            </button>
            <button
              onClick={handleAbrirCaja}
              disabled={guardando}
              className="px-5 py-2.5 border border-transparent rounded-xl text-sm font-medium text-white bg-gradient-to-r from-[#16C79A] to-[#19456B] hover:shadow-lg hover:shadow-teal-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {guardando ? 'Abriendo...' : 'Abrir Caja'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Cerrar Caja */}
      <Modal
        isOpen={modalCerrarCaja}
        onClose={() => setModalCerrarCaja(false)}
        title="Cerrar Caja"
        size="lg"
      >
        <div className="space-y-5">
          {/* Resumen */}
          <div className="bg-gradient-to-br from-teal-50 via-cyan-50 to-teal-50 p-5 rounded-xl border border-teal-200">
            <h4 className="text-sm font-bold text-[#19456B] mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
              Resumen del Día
            </h4>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between p-2 bg-white/50 rounded-lg">
                <span className="text-gray-600 font-medium">Monto Inicial:</span>
                <span className="font-bold text-gray-900">{formatearPrecio(cajaActual?.monto_inicial || 0)}</span>
              </div>
              <div className="flex justify-between p-2 bg-white/50 rounded-lg">
                <span className="text-gray-600 font-medium">Ventas:</span>
                <span className="font-bold text-green-600">+ {formatearPrecio(cajaActual?.resumen_dia?.total_ventas || 0)}</span>
              </div>
              <div className="flex justify-between p-2 bg-white/50 rounded-lg">
                <span className="text-gray-600 font-medium">Compras:</span>
                <span className="font-bold text-red-600">- {formatearPrecio(cajaActual?.resumen_dia?.total_compras || 0)}</span>
              </div>
              <div className="flex justify-between p-2 bg-white/50 rounded-lg">
                <span className="text-gray-600 font-medium">Gastos:</span>
                <span className="font-bold text-red-600">- {formatearPrecio(cajaActual?.resumen_dia?.total_gastos || 0)}</span>
              </div>
              <div className="flex justify-between p-2 bg-white/50 rounded-lg col-span-2">
                <span className="text-gray-600 font-medium">Devoluciones:</span>
                <span className="font-bold text-red-600">- {formatearPrecio(cajaActual?.resumen_dia?.total_devoluciones || 0)}</span>
              </div>
            </div>
            <div className="border-t border-teal-300 mt-4 pt-4">
              <div className="flex justify-between items-center p-3 bg-gradient-to-r from-[#16C79A]/10 to-teal-600/10 rounded-lg">
                <span className="text-base font-bold text-[#19456B]">Efectivo Esperado:</span>
                <span className="text-xl font-bold text-[#16C79A]">{formatearPrecio(cajaActual?.resumen_dia?.efectivo_esperado || 0)}</span>
              </div>
            </div>
          </div>

          {/* Efectivo Contado */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Efectivo Contado Físicamente <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formCerrarCaja.total_efectivo}
              onChange={(e) => setFormCerrarCaja(prev => ({ ...prev, total_efectivo: e.target.value }))}
              step="0.01"
              min="0"
              className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                errors.total_efectivo ? 'border-red-500' : 'border-teal-200'
              }`}
              placeholder="0.00"
            />
            {errors.total_efectivo && (
              <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.total_efectivo}
              </p>
            )}
            <p className="mt-2 text-xs text-gray-500 flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-[#16C79A]"></span>
              Ingrese el efectivo que contó físicamente en la caja
            </p>
          </div>

          {/* Diferencia Calculada */}
          {formCerrarCaja.total_efectivo && (
            <div className={`p-5 rounded-xl border-2 transition-all duration-300 ${
              Math.abs(calcularDiferencia()) < 0.01 
                ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300' :
              calcularDiferencia() > 0 
                ? 'bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-300' :
                'bg-gradient-to-br from-red-50 to-rose-50 border-red-300'
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    {Math.abs(calcularDiferencia()) < 0.01 ? (
                      <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    ) : calcularDiferencia() > 0 ? (
                      <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586L7.707 9.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 10.586V7z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 10.586V7z" clipRule="evenodd" />
                      </svg>
                    )}
                    Diferencia
                  </p>
                  <p className="text-xs text-gray-600 mt-1 font-medium">
                    {Math.abs(calcularDiferencia()) < 0.01 ? '¡Cuadre perfecto! ✓' :
                     calcularDiferencia() > 0 ? 'Hay un sobrante en caja' :
                     'Hay un faltante en caja'}
                  </p>
                </div>
                <p className={`text-3xl font-bold ${
                  Math.abs(calcularDiferencia()) < 0.01 ? 'text-green-600' :
                  calcularDiferencia() > 0 ? 'text-blue-600' :
                  'text-red-600'
                }`}>
                  {calcularDiferencia() > 0 ? '+' : ''}{formatearPrecio(calcularDiferencia())}
                </p>
              </div>
            </div>
          )}

          {/* Observaciones */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Observaciones
            </label>
            <textarea
              value={formCerrarCaja.observaciones}
              onChange={(e) => setFormCerrarCaja(prev => ({ ...prev, observaciones: e.target.value }))}
              rows="3"
              className="w-full px-4 py-2.5 border border-teal-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              placeholder="Observaciones del cierre..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-teal-100">
            <button
              onClick={() => setModalCerrarCaja(false)}
              className="px-5 py-2.5 border border-teal-200 rounded-xl text-sm font-medium text-[#19456B] hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 transition-all duration-200"
            >
              Cancelar
            </button>
            <button
              onClick={handleCerrarCaja}
              disabled={guardando}
              className="px-5 py-2.5 border border-transparent rounded-xl text-sm font-medium text-white bg-gradient-to-r from-[#16C79A] to-[#19456B] hover:shadow-lg hover:shadow-teal-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {guardando ? 'Cerrando...' : 'Cerrar Caja'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Registrar Gasto */}
      <Modal
        isOpen={modalGasto}
        onClose={() => setModalGasto(false)}
        title="Registrar Gasto Operativo"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Concepto <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formGasto.concepto}
              onChange={(e) => setFormGasto(prev => ({ ...prev, concepto: e.target.value }))}
              className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                errors.concepto ? 'border-red-500' : 'border-teal-200'
              }`}
              placeholder="Ej: Pago de luz"
            />
            {errors.concepto && (
              <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.concepto}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Categoría <span className="text-red-500">*</span>
            </label>
            <select
              value={formGasto.categoria}
              onChange={(e) => setFormGasto(prev => ({ ...prev, categoria: e.target.value }))}
              className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                errors.categoria ? 'border-red-500' : 'border-teal-200'
              }`}
            >
              <option value="">Seleccione una categoría</option>
              {categorias.map(cat => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
            {errors.categoria && (
              <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.categoria}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Monto <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formGasto.monto}
              onChange={(e) => setFormGasto(prev => ({ ...prev, monto: e.target.value }))}
              step="0.01"
              min="0"
              className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                errors.monto ? 'border-red-500' : 'border-teal-200'
              }`}
              placeholder="0.00"
            />
            {errors.monto && (
              <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.monto}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Observaciones
            </label>
            <textarea
              value={formGasto.observaciones}
              onChange={(e) => setFormGasto(prev => ({ ...prev, observaciones: e.target.value }))}
              rows="3"
              className="w-full px-4 py-2.5 border border-teal-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              placeholder="Detalles adicionales..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-teal-100">
            <button
              onClick={() => setModalGasto(false)}
              className="px-5 py-2.5 border border-teal-200 rounded-xl text-sm font-medium text-[#19456B] hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 transition-all duration-200"
            >
              Cancelar
            </button>
            <button
              onClick={handleRegistrarGasto}
              disabled={guardando}
              className="px-5 py-2.5 border border-transparent rounded-xl text-sm font-medium text-white bg-gradient-to-r from-[#16C79A] to-[#19456B] hover:shadow-lg hover:shadow-teal-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {guardando ? 'Registrando...' : 'Registrar Gasto'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Detalle de Cierre */}
      {modalDetalleCierre && cierreDetalle && (
        <Modal
          isOpen={true}
          onClose={() => {
            setModalDetalleCierre(false);
            setCierreDetalle(null);
          }}
          title={`Detalle de Cierre - ${cierreDetalle.numero_cierre}`}
          size="xl"
        >
          <div className="space-y-5">
            {/* Información General */}
            <div className="grid grid-cols-2 gap-4 bg-gradient-to-br from-teal-50 via-cyan-50 to-teal-50 p-5 rounded-xl border border-teal-200">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Usuario</p>
                <p className="text-sm font-bold text-gray-900">{cierreDetalle.usuario?.nombre_completo}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Estado</p>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full ${
                  cierreDetalle.esta_cerrado 
                    ? 'bg-gradient-to-r from-gray-100 to-gray-50 text-gray-700 border border-gray-200' 
                    : 'bg-gradient-to-r from-teal-50 to-cyan-50 text-[#16C79A] border border-teal-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    cierreDetalle.esta_cerrado ? 'bg-gray-500' : 'bg-gradient-to-br from-[#16C79A] to-teal-600'
                  }`}></span>
                  {cierreDetalle.esta_cerrado ? 'Cerrada' : 'Abierta'}
                </span>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Apertura</p>
                <p className="text-sm font-bold text-gray-900">{formatearFecha(cierreDetalle.fecha_apertura)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Cierre</p>
                <p className="text-sm font-bold text-gray-900">
                  {cierreDetalle.fecha_cierre ? formatearFecha(cierreDetalle.fecha_cierre) : '-'}
                </p>
              </div>
            </div>

            {/* Resumen Financiero */}
            <div className="border border-teal-100 rounded-xl p-5 bg-white">
              <h4 className="text-sm font-bold text-[#19456B] mb-4 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                Resumen Financiero
              </h4>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Monto Inicial:</span>
                  <span className="font-bold text-gray-900">{formatearPrecio(cierreDetalle.monto_inicial)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Ventas Totales:</span>
                  <span className="font-bold text-green-600">+ {formatearPrecio(cierreDetalle.total_ventas)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Compras:</span>
                  <span className="font-bold text-red-600">- {formatearPrecio(cierreDetalle.total_compras || 0)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Gastos Operativos:</span>
                  <span className="font-bold text-amber-600">- {formatearPrecio(cierreDetalle.total_gastos || 0)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Devoluciones:</span>
                  <span className="font-bold text-red-600">- {formatearPrecio(cierreDetalle.total_devoluciones)}</span>
                </div>
                <div className="border-t-2 border-teal-200 pt-3 flex justify-between items-center p-3 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-lg">
                  <span className="font-bold text-[#19456B]">Efectivo Contado:</span>
                  <span className="font-bold text-lg text-[#16C79A]">{formatearPrecio(cierreDetalle.total_efectivo)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border border-blue-200">
                  <span className="font-bold text-[#19456B]">Diferencia:</span>
                  <span className={`font-bold text-lg ${
                    parseFloat(cierreDetalle.diferencia) > 0.01 ? 'text-green-600' :
                    parseFloat(cierreDetalle.diferencia) < -0.01 ? 'text-red-600' :
                    'text-gray-600'
                  }`}>
                    {formatearPrecio(cierreDetalle.diferencia)}
                  </span>
                </div>
              </div>
            </div>

            {/* Ventas por Método de Pago */}
            {cierreDetalle.detalles && (
              <div className="border border-teal-100 rounded-xl p-5 bg-white">
                <h4 className="text-sm font-bold text-[#19456B] mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                  Ventas por Método de Pago
                </h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-xl border border-green-200">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center shadow-md">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-500">Efectivo</p>
                        <p className="text-lg font-bold text-gray-900">{formatearPrecio(cierreDetalle.detalles.ventas_por_metodo?.efectivo?.total || 0)}</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 font-medium">{cierreDetalle.detalles.ventas_por_metodo?.efectivo?.cantidad || 0} ventas</p>
                  </div>

                  <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-xl border border-blue-200">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-md">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-500">Tarjeta</p>
                        <p className="text-lg font-bold text-gray-900">{formatearPrecio(cierreDetalle.detalles.ventas_por_metodo?.tarjeta?.total || 0)}</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 font-medium">{cierreDetalle.detalles.ventas_por_metodo?.tarjeta?.cantidad || 0} ventas</p>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-violet-50 p-4 rounded-xl border border-purple-200">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-md">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-500">Transferencia</p>
                        <p className="text-lg font-bold text-gray-900">{formatearPrecio(cierreDetalle.detalles.ventas_por_metodo?.transferencia?.total || 0)}</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 font-medium">{cierreDetalle.detalles.ventas_por_metodo?.transferencia?.cantidad || 0} ventas</p>
                  </div>
                </div>
              </div>
            )}

            {/* Observaciones */}
            {cierreDetalle.observaciones && (
              <div className="bg-gradient-to-br from-amber-50 to-yellow-50 p-5 rounded-xl border border-amber-200">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Observaciones
                </p>
                <p className="text-sm text-gray-900 whitespace-pre-line leading-relaxed">{cierreDetalle.observaciones}</p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Caja;