/**
 * Módulo de Caja - CORREGIDO
 * Gestión de cierres de caja diarios y gastos operativos
 */

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext'; // ✅ CORRECTO
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import cajaService from '../../services/cajaService';

const Caja = () => {
  const { user, token } = useAuth(); // ✅ CORRECTO - Usar useAuth()
  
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
      // No hay caja abierta, es normal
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
      // Obtener monto sugerido del día anterior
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
      verificarCajaActual(); // Recargar resumen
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
        <span className={`font-medium ${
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
        <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
          row.esta_cerrado ? 'bg-gray-100 text-gray-600' : 'bg-green-50 text-green-700'
        }`}>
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
          <h1 className="text-2xl font-semibold text-gray-900">Caja</h1>
          <p className="text-sm text-gray-500 mt-1">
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
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        {loadingCaja ? (
          <LoadingSpinner size="sm" text="Verificando caja..." />
        ) : cajaActual ? (
          <>
            {/* Caja Abierta */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Caja Abierta</h2>
                  <p className="text-sm text-gray-500">{cajaActual.numero_cierre}</p>
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={handleRegistrarGastoModal}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Registrar Gasto
                </button>
                <button
                  onClick={handleCerrarCajaModal}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 transition-colors"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Cerrar Caja
                </button>
              </div>
            </div>

            {/* Resumen del Día */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-xs text-gray-500 mb-1">Monto Inicial</p>
                <p className="text-lg font-semibold text-gray-900">{formatearPrecio(cajaActual.monto_inicial)}</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-xs text-blue-600 mb-1">Ventas Totales</p>
                <p className="text-lg font-semibold text-blue-900">{formatearPrecio(cajaActual.resumen_dia?.total_ventas || 0)}</p>
                <p className="text-xs text-blue-600 mt-1">{cajaActual.resumen_dia?.cantidad_ventas || 0} ventas</p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-xs text-red-600 mb-1">Compras</p>
                <p className="text-lg font-semibold text-red-900">{formatearPrecio(cajaActual.resumen_dia?.total_compras || 0)}</p>
              </div>
              <div className="bg-amber-50 p-4 rounded-lg">
                <p className="text-xs text-amber-600 mb-1">Gastos</p>
                <p className="text-lg font-semibold text-amber-900">{formatearPrecio(cajaActual.resumen_dia?.total_gastos || 0)}</p>
              </div>
            </div>

            {/* Ventas por Método de Pago */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Ventas por Método de Pago</h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="border border-gray-200 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Efectivo</p>
                  <p className="text-sm font-medium text-gray-900">{formatearPrecio(cajaActual.resumen_dia?.ventas_por_metodo?.efectivo || 0)}</p>
                </div>
                <div className="border border-gray-200 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Tarjeta</p>
                  <p className="text-sm font-medium text-gray-900">{formatearPrecio(cajaActual.resumen_dia?.ventas_por_metodo?.tarjeta || 0)}</p>
                </div>
                <div className="border border-gray-200 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Transferencia</p>
                  <p className="text-sm font-medium text-gray-900">{formatearPrecio(cajaActual.resumen_dia?.ventas_por_metodo?.transferencia || 0)}</p>
                </div>
              </div>
            </div>

            {/* Efectivo Esperado */}
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-700 font-medium">Efectivo Esperado en Caja</p>
                  <p className="text-xs text-green-600 mt-1">Monto Inicial + Ventas - Compras - Gastos - Devoluciones</p>
                </div>
                <p className="text-2xl font-bold text-green-900">
                  {formatearPrecio(cajaActual.resumen_dia?.efectivo_esperado || 0)}
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Caja Cerrada */}
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">No hay caja abierta</h2>
              <p className="text-sm text-gray-500 mb-6">Abre la caja para comenzar a operar</p>
              <button
                onClick={handleAbrirCajaModal}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 transition-colors"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                </svg>
                Abrir Caja
              </button>
            </div>
          </>
        )}
      </div>

      {/* Filtros */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-900 mb-3">Historial de Cierres</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="date"
            value={fechaDesde}
            onChange={(e) => {
              setFechaDesde(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            placeholder="Desde"
          />
          <input
            type="date"
            value={fechaHasta}
            onChange={(e) => {
              setFechaHasta(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            placeholder="Hasta"
          />
        </div>
      </div>

      {/* Tabla de Cierres */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {cierres.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-sm text-gray-500">No hay cierres registrados</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {columns.map((col) => (
                      <th key={col.key} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {col.label}
                      </th>
                    ))}
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {cierres.map((cierre) => (
                    <tr key={cierre.id_cierre} className="hover:bg-gray-50 transition-colors">
                      {columns.map((column) => (
                        <td key={column.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {column.render ? column.render(cierre) : cierre[column.key]}
                        </td>
                      ))}
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => verDetalleCierre(cierre)}
                          className="p-1 text-blue-600 hover:text-blue-800 rounded transition-colors"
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
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Mostrando {cierres.length} de {pagination.total} cierres
                </p>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Anterior
                  </button>
                  <span className="px-3 py-1 text-sm text-gray-700">
                    Página {pagination.page} de {pagination.pages}
                  </span>
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page >= pagination.pages}
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Monto Inicial <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formAbrirCaja.monto_inicial}
              onChange={(e) => setFormAbrirCaja(prev => ({ ...prev, monto_inicial: e.target.value }))}
              step="0.01"
              min="0"
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                errors.monto_inicial ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="0.00"
            />
            {errors.monto_inicial && (
              <p className="mt-1 text-sm text-red-600">{errors.monto_inicial}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Monto sugerido del cierre anterior. Puede ajustarlo si es necesario.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Observaciones
            </label>
            <textarea
              value={formAbrirCaja.observaciones}
              onChange={(e) => setFormAbrirCaja(prev => ({ ...prev, observaciones: e.target.value }))}
              rows="2"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              placeholder="Observaciones opcionales..."
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setModalAbrirCaja(false)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleAbrirCaja}
              disabled={guardando}
              className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
        <div className="space-y-4">
          {/* Resumen */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h4 className="text-sm font-medium text-gray-900 mb-3">Resumen del Día</h4>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Monto Inicial:</span>
                <span className="font-medium">{formatearPrecio(cajaActual?.monto_inicial || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Ventas:</span>
                <span className="font-medium text-green-600">{formatearPrecio(cajaActual?.resumen_dia?.total_ventas || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Compras:</span>
                <span className="font-medium text-red-600">- {formatearPrecio(cajaActual?.resumen_dia?.total_compras || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Gastos:</span>
                <span className="font-medium text-red-600">- {formatearPrecio(cajaActual?.resumen_dia?.total_gastos || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Devoluciones:</span>
                <span className="font-medium text-red-600">- {formatearPrecio(cajaActual?.resumen_dia?.total_devoluciones || 0)}</span>
              </div>
            </div>
            <div className="border-t border-gray-300 mt-3 pt-3">
              <div className="flex justify-between text-base font-semibold">
                <span className="text-gray-900">Efectivo Esperado:</span>
                <span className="text-green-600">{formatearPrecio(cajaActual?.resumen_dia?.efectivo_esperado || 0)}</span>
              </div>
            </div>
          </div>

          {/* Efectivo Contado */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Efectivo Contado Físicamente <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formCerrarCaja.total_efectivo}
              onChange={(e) => setFormCerrarCaja(prev => ({ ...prev, total_efectivo: e.target.value }))}
              step="0.01"
              min="0"
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                errors.total_efectivo ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="0.00"
            />
            {errors.total_efectivo && (
              <p className="mt-1 text-sm text-red-600">{errors.total_efectivo}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Ingrese el efectivo que contó físicamente en la caja
            </p>
          </div>

          {/* Diferencia Calculada */}
          {formCerrarCaja.total_efectivo && (
            <div className={`p-4 rounded-lg border ${
              Math.abs(calcularDiferencia()) < 0.01 ? 'bg-green-50 border-green-200' :
              calcularDiferencia() > 0 ? 'bg-blue-50 border-blue-200' :
              'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">Diferencia</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {Math.abs(calcularDiferencia()) < 0.01 ? 'Cuadre exacto ✓' :
                     calcularDiferencia() > 0 ? 'Sobrante en caja' :
                     'Faltante en caja'}
                  </p>
                </div>
                <p className={`text-2xl font-bold ${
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
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Observaciones
            </label>
            <textarea
              value={formCerrarCaja.observaciones}
              onChange={(e) => setFormCerrarCaja(prev => ({ ...prev, observaciones: e.target.value }))}
              rows="2"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              placeholder="Observaciones del cierre..."
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setModalCerrarCaja(false)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleCerrarCaja}
              disabled={guardando}
              className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Concepto <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formGasto.concepto}
              onChange={(e) => setFormGasto(prev => ({ ...prev, concepto: e.target.value }))}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                errors.concepto ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ej: Pago de luz"
            />
            {errors.concepto && (
              <p className="mt-1 text-sm text-red-600">{errors.concepto}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Categoría <span className="text-red-500">*</span>
            </label>
            <select
              value={formGasto.categoria}
              onChange={(e) => setFormGasto(prev => ({ ...prev, categoria: e.target.value }))}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                errors.categoria ? 'border-red-500' : 'border-gray-300'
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
              <p className="mt-1 text-sm text-red-600">{errors.categoria}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Monto <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formGasto.monto}
              onChange={(e) => setFormGasto(prev => ({ ...prev, monto: e.target.value }))}
              step="0.01"
              min="0"
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                errors.monto ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="0.00"
            />
            {errors.monto && (
              <p className="mt-1 text-sm text-red-600">{errors.monto}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Observaciones
            </label>
            <textarea
              value={formGasto.observaciones}
              onChange={(e) => setFormGasto(prev => ({ ...prev, observaciones: e.target.value }))}
              rows="2"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              placeholder="Detalles adicionales..."
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setModalGasto(false)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleRegistrarGasto}
              disabled={guardando}
              className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
          <div className="space-y-4">
            {/* Información General */}
            <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
              <div>
                <p className="text-xs text-gray-500">Usuario</p>
                <p className="text-sm font-medium text-gray-900">{cierreDetalle.usuario?.nombre_completo}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Estado</p>
                <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                  cierreDetalle.esta_cerrado ? 'bg-gray-100 text-gray-600' : 'bg-green-50 text-green-700'
                }`}>
                  {cierreDetalle.esta_cerrado ? 'Cerrada' : 'Abierta'}
                </span>
              </div>
              <div>
                <p className="text-xs text-gray-500">Apertura</p>
                <p className="text-sm font-medium text-gray-900">{formatearFecha(cierreDetalle.fecha_apertura)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Cierre</p>
                <p className="text-sm font-medium text-gray-900">
                  {cierreDetalle.fecha_cierre ? formatearFecha(cierreDetalle.fecha_cierre) : '-'}
                </p>
              </div>
            </div>

            {/* Resumen Financiero */}
            <div className="border border-gray-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Resumen Financiero</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Monto Inicial:</span>
                  <span className="font-medium">{formatearPrecio(cierreDetalle.monto_inicial)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Ventas Totales:</span>
                  <span className="font-medium text-green-600">+ {formatearPrecio(cierreDetalle.total_ventas)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Compras:</span>
                  <span className="font-medium text-red-600">- {formatearPrecio(cierreDetalle.total_compras || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Gastos Operativos:</span>
                  <span className="font-medium text-red-600">- {formatearPrecio(cierreDetalle.total_gastos || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Devoluciones:</span>
                  <span className="font-medium text-red-600">- {formatearPrecio(cierreDetalle.total_devoluciones)}</span>
                </div>
                <div className="border-t border-gray-300 pt-2 flex justify-between">
                  <span className="font-semibold text-gray-900">Efectivo Contado:</span>
                  <span className="font-semibold">{formatearPrecio(cierreDetalle.total_efectivo)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-gray-900">Diferencia:</span>
                  <span className={`font-semibold ${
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
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Ventas por Método de Pago</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="text-xs text-gray-500">Efectivo</p>
                    <p className="text-sm font-medium">{formatearPrecio(cierreDetalle.detalles.ventas_por_metodo?.efectivo?.total || 0)}</p>
                    <p className="text-xs text-gray-500">{cierreDetalle.detalles.ventas_por_metodo?.efectivo?.cantidad || 0} ventas</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Tarjeta</p>
                    <p className="text-sm font-medium">{formatearPrecio(cierreDetalle.detalles.ventas_por_metodo?.tarjeta?.total || 0)}</p>
                    <p className="text-xs text-gray-500">{cierreDetalle.detalles.ventas_por_metodo?.tarjeta?.cantidad || 0} ventas</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Transferencia</p>
                    <p className="text-sm font-medium">{formatearPrecio(cierreDetalle.detalles.ventas_por_metodo?.transferencia?.total || 0)}</p>
                    <p className="text-xs text-gray-500">{cierreDetalle.detalles.ventas_por_metodo?.transferencia?.cantidad || 0} ventas</p>
                  </div>
                </div>
              </div>
            )}

            {/* Observaciones */}
            {cierreDetalle.observaciones && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-xs text-gray-500 mb-1">Observaciones</p>
                <p className="text-sm text-gray-900 whitespace-pre-line">{cierreDetalle.observaciones}</p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Caja;