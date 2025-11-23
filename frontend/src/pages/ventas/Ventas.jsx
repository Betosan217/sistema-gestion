/**
 * Módulo de Ventas
 * Historial de ventas con opciones de devolución y anulación
 */

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ventasService from '../../services/ventasService';
import clientesService from '../../services/clientesService';

const Ventas = () => {
  const { user, token } = useAuth();
  const [ventas, setVentas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalDetalle, setModalDetalle] = useState(false);
  const [modalDevolucion, setModalDevolucion] = useState(false);
  const [ventaDetalle, setVentaDetalle] = useState(null);
  const [ventaDevolucion, setVentaDevolucion] = useState(null);
  const [alert, setAlert] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [confirmAnular, setConfirmAnular] = useState(null);

  // Filtros
  const [filtroCliente, setFiltroCliente] = useState('');
  const [filtroMetodoPago, setFiltroMetodoPago] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  // Paginación
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total: 0,
    pages: 1
  });

  // Devolución
  const [productosDevolver, setProductosDevolver] = useState([]);
  const [motivoDevolucion, setMotivoDevolucion] = useState('');

  useEffect(() => {
    if (!token) return;
    cargarClientes();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    cargarVentas();
  }, [token, pagination.page, filtroCliente, filtroMetodoPago, fechaDesde, fechaHasta]);

  // Cargar clientes
  const cargarClientes = async () => {
    try {
      const response = await clientesService.listar(1, 1000);
      if (response.success) {
        setClientes(response.data);
      }
    } catch (error) {
      console.error('Error al cargar clientes:', error);
    }
  };

  // Cargar ventas
  const cargarVentas = async () => {
    try {
      setLoading(true);
      const filtros = {
        id_cliente: filtroCliente || undefined,
        metodo_pago: filtroMetodoPago || undefined,
        fecha_desde: fechaDesde || undefined,
        fecha_hasta: fechaHasta || undefined
      };
      
      const response = await ventasService.listar(pagination.page, pagination.per_page, filtros);
      
      if (response.success) {
        setVentas(response.data);
        setPagination(response.pagination);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar ventas');
    } finally {
      setLoading(false);
    }
  };

  // Mostrar alerta
  const mostrarAlerta = (tipo, mensaje) => {
    setAlert({ type: tipo, message: mensaje });
    setTimeout(() => setAlert(null), 5000);
  };

  // Ver detalle de venta
  const verDetalle = async (venta) => {
    try {
      const response = await ventasService.obtener(venta.id_venta);
      if (response.success) {
        setVentaDetalle(response.data);
        setModalDetalle(true);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar detalle');
    }
  };

  // Abrir modal de devolución
  const abrirModalDevolucion = async (venta) => {
    const fechaVenta = new Date(venta.fecha_venta);
    const hoy = new Date();
    const diasDiferencia = Math.floor((hoy - fechaVenta) / (1000 * 60 * 60 * 24));

    if (diasDiferencia > 30) {
      mostrarAlerta('error', 'No se pueden hacer devoluciones de ventas de más de 30 días');
      return;
    }

    try {
      const response = await ventasService.obtener(venta.id_venta);
      if (response.success) {
        setVentaDevolucion(response.data);
        setProductosDevolver([]);
        setMotivoDevolucion('');
        setModalDevolucion(true);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar venta');
    }
  };

  // Manejar cantidad a devolver
  const handleCantidadDevolver = (idDetalle, cantidad) => {
    const cantidadNum = parseInt(cantidad) || 0;
    
    const existe = productosDevolver.find(p => p.id_detalle_venta === idDetalle);
    
    if (cantidadNum > 0) {
      if (existe) {
        setProductosDevolver(productosDevolver.map(p =>
          p.id_detalle_venta === idDetalle
            ? { ...p, cantidad_devuelta: cantidadNum }
            : p
        ));
      } else {
        setProductosDevolver([...productosDevolver, {
          id_detalle_venta: idDetalle,
          cantidad_devuelta: cantidadNum
        }]);
      }
    } else {
      setProductosDevolver(productosDevolver.filter(p => p.id_detalle_venta !== idDetalle));
    }
  };

  // Registrar devolución
  const handleRegistrarDevolucion = async () => {
    if (!motivoDevolucion.trim()) {
      mostrarAlerta('error', 'Ingrese el motivo de la devolución');
      return;
    }

    if (productosDevolver.length === 0) {
      mostrarAlerta('error', 'Seleccione al menos un producto a devolver');
      return;
    }

    try {
      setGuardando(true);

      const datosDevolucion = {
        motivo: motivoDevolucion,
        detalles: productosDevolver
      };

      await ventasService.crearDevolucion(ventaDevolucion.id_venta, datosDevolucion);
      mostrarAlerta('success', 'Devolución registrada exitosamente. El inventario ha sido actualizado');
      setModalDevolucion(false);
      cargarVentas();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al registrar devolución');
    } finally {
      setGuardando(false);
    }
  };

  // Anular venta
  const handleAnular = (venta) => {
    const fechaVenta = new Date(venta.fecha_venta);
    const hoy = new Date();
    const diasDiferencia = Math.floor((hoy - fechaVenta) / (1000 * 60 * 60 * 24));

    if (diasDiferencia > 7) {
      mostrarAlerta('error', 'No se puede anular una venta de más de 7 días');
      return;
    }

    setConfirmAnular(venta);
  };

  const confirmarAnulacion = async () => {
    try {
      await ventasService.anular(confirmAnular.id_venta);
      mostrarAlerta('success', 'Venta anulada. Para recuperar inventario, registre una devolución');
      setConfirmAnular(null);
      cargarVentas();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al anular venta');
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

  // Obtener nombre de método de pago
  const getNombreMetodoPago = (metodo) => {
    const metodos = {
      'efectivo': 'Efectivo',
      'tarjeta': 'Tarjeta',
      'transferencia': 'Transferencia'
    };
    return metodos[metodo] || metodo;
  };

  // Columnas de la tabla
  const columns = [
    { key: 'numero_venta', label: 'Número' },
    {
      key: 'cliente',
      label: 'Cliente',
      render: (row) => row.cliente?.nombre_completo || 'Consumidor Final'
    },
    {
      key: 'fecha_venta',
      label: 'Fecha',
      render: (row) => formatearFecha(row.fecha_venta)
    },
    {
      key: 'metodo_pago',
      label: 'Método Pago',
      render: (row) => getNombreMetodoPago(row.metodo_pago)
    },
    {
      key: 'total_venta',
      label: 'Total',
      render: (row) => formatearPrecio(row.total_venta)
    },
    {
      key: 'usuario',
      label: 'Usuario',
      render: (row) => row.usuario?.nombre_completo || '-'
    },
    {
      key: 'activo',
      label: 'Estado',
      render: (row) => (
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full ${
          row.activo 
            ? 'bg-gradient-to-r from-teal-50 to-cyan-50 text-[#16C79A] border border-teal-200' 
            : 'bg-gradient-to-r from-red-50 to-rose-50 text-red-600 border border-red-200'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${
            row.activo ? 'bg-gradient-to-br from-[#16C79A] to-teal-600' : 'bg-red-500'
          }`}></span>
          {row.activo ? 'Activa' : 'Anulada'}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-[#19456B] to-[#16C79A] bg-clip-text text-transparent">
            Historial de Ventas
          </h1>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-[#16C79A]"></span>
            Consulta y gestiona las ventas realizadas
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

      {/* Filtros */}
      <div className="bg-gradient-to-br from-white via-teal-50/10 to-white border border-teal-100/50 rounded-xl p-5 shadow-sm">
        <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
          <span className="w-1 h-4 bg-gradient-to-b from-[#16C79A] to-teal-600 rounded-full"></span>
          Filtros de Búsqueda
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Filtro Cliente */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wider">Cliente</label>
            <select
              value={filtroCliente}
              onChange={(e) => {
                setFiltroCliente(e.target.value);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="block w-full px-4 py-2.5 border border-teal-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 bg-white"
            >
              <option value="">Todos los clientes</option>
              {clientes.map(cli => (
                <option key={cli.id_cliente} value={cli.id_cliente}>
                  {cli.nombre_completo}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro Método de Pago */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wider">Método de Pago</label>
            <select
              value={filtroMetodoPago}
              onChange={(e) => {
                setFiltroMetodoPago(e.target.value);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="block w-full px-4 py-2.5 border border-teal-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 bg-white"
            >
              <option value="">Todos los métodos</option>
              <option value="efectivo">Efectivo</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="transferencia">Transferencia</option>
            </select>
          </div>

          {/* Fecha Desde */}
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
            />
          </div>

          {/* Fecha Hasta */}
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
            />
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-gradient-to-br from-white via-teal-50/10 to-white border border-teal-100/50 rounded-xl overflow-hidden shadow-lg">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
          </div>
        ) : ventas.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-50 rounded-xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500">No hay ventas registradas</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-teal-100">
                <thead className="bg-gradient-to-r from-teal-50 via-cyan-50 to-teal-50">
                  <tr>
                    {columns.map((col) => (
                      <th key={col.key} className="px-6 py-2 text-left text-xs font-bold text-[#19456B] uppercase tracking-wider">
                        {col.label}
                      </th>
                    ))}
                    <th className="px-6 py-4 text-right text-xs font-bold text-[#19456B] uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-teal-50">
                  {ventas.map((venta) => (
                    <tr key={venta.id_venta} className="hover:bg-gradient-to-r hover:from-teal-50/50 hover:to-cyan-50/50 transition-all duration-200 group">
                      {columns.map((column) => (
                        <td key={column.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {column.render ? column.render(venta) : venta[column.key]}
                        </td>
                      ))}
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => verDetalle(venta)}
                            className="p-2 text-[#16C79A] hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 rounded-lg transition-all duration-200 hover:scale-110"
                            title="Ver detalle"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                          {venta.activo && (
                            <>
                              <button
                                onClick={() => abrirModalDevolucion(venta)}
                                className="p-2 text-amber-600 hover:bg-gradient-to-r hover:from-amber-50 hover:to-yellow-50 rounded-lg transition-all duration-200 hover:scale-110"
                                title="Registrar devolución"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleAnular(venta)}
                                className="p-2 text-red-600 hover:bg-gradient-to-r hover:from-red-50 hover:to-rose-50 rounded-lg transition-all duration-200 hover:scale-110"
                                title="Anular venta"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </>
                          )}
                        </div>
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
                  Mostrando <span className="text-[#16C79A] font-bold">{ventas.length}</span> de <span className="text-[#16C79A] font-bold">{pagination.total}</span> ventas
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

      {/* Modal de Detalle de Venta */}
      {modalDetalle && ventaDetalle && (
        <Modal
          isOpen={true}
          onClose={() => {
            setModalDetalle(false);
            setVentaDetalle(null);
          }}
          title={`Detalle de Venta - ${ventaDetalle.numero_venta}`}
          size="xl"
        >
          <div className="space-y-5">
            {/* Información General */}
            <div className="grid grid-cols-2 gap-4 bg-gradient-to-br from-teal-50 via-cyan-50 to-teal-50 p-5 rounded-xl border border-teal-200">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Cliente</p>
                <p className="text-sm font-bold text-gray-900">
                  {ventaDetalle.cliente?.nombre_completo || 'Consumidor Final'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Fecha</p>
                <p className="text-sm font-bold text-gray-900">{formatearFecha(ventaDetalle.fecha_venta)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Método de Pago</p>
                <p className="text-sm font-bold text-gray-900">
                  {getNombreMetodoPago(ventaDetalle.metodo_pago)}
                  {ventaDetalle.referencia_pago && (
                    <span className="text-xs text-gray-500 ml-2 font-normal">({ventaDetalle.referencia_pago})</span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Usuario</p>
                <p className="text-sm font-bold text-gray-900">{ventaDetalle.usuario?.nombre_completo}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Estado</p>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full ${
                  ventaDetalle.activo 
                    ? 'bg-gradient-to-r from-teal-50 to-cyan-50 text-[#16C79A] border border-teal-200' 
                    : 'bg-gradient-to-r from-red-50 to-rose-50 text-red-600 border border-red-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    ventaDetalle.activo ? 'bg-gradient-to-br from-[#16C79A] to-teal-600' : 'bg-red-500'
                  }`}></span>
                  {ventaDetalle.activo ? 'Activa' : 'Anulada'}
                </span>
              </div>
              {ventaDetalle.observaciones && (
                <div className="col-span-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Observaciones</p>
                  <p className="text-sm text-gray-900">{ventaDetalle.observaciones}</p>
                </div>
              )}
            </div>

            {/* Detalle de Productos */}
            <div>
              <h4 className="text-sm font-bold text-[#19456B] mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                Productos ({ventaDetalle.cantidad_items})
              </h4>
              <div className="border border-teal-100 rounded-xl overflow-hidden">
                <table className="min-w-full divide-y divide-teal-100">
                  <thead className="bg-gradient-to-r from-teal-50 via-cyan-50 to-teal-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-bold text-[#19456B] uppercase">Producto</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-[#19456B] uppercase">Variante</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-[#19456B] uppercase">Lote</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-[#19456B] uppercase">Cant.</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-[#19456B] uppercase">P. Unit.</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-[#19456B] uppercase">Desc.</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-[#19456B] uppercase">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-teal-50">
                    {ventaDetalle.detalles?.map(detalle => (
                      <tr key={detalle.id_detalle_venta} className="hover:bg-gradient-to-r hover:from-teal-50/30 hover:to-cyan-50/30 transition-colors">
                        <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                          {detalle.producto?.nombre_producto}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {detalle.variante?.nombre_variante || '-'}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">
                          {detalle.lote?.numero_lote || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-gray-900 font-semibold">{detalle.cantidad}</td>
                        <td className="px-4 py-3 text-sm text-right text-gray-900">{formatearPrecio(detalle.precio_unitario)}</td>
                        <td className="px-4 py-3 text-sm text-right text-gray-600">{formatearPrecio(detalle.descuento)}</td>
                        <td className="px-4 py-3 text-sm text-right font-bold text-gray-900">{formatearPrecio(detalle.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gradient-to-r from-teal-50/50 via-cyan-50/50 to-teal-50/50">
                    <tr>
                      <td colSpan="6" className="px-4 py-3 text-right text-sm font-semibold text-gray-600">
                        Subtotal:
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold text-gray-900">
                        {formatearPrecio(ventaDetalle.subtotal)}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan="6" className="px-4 py-3 text-right text-sm font-semibold text-gray-600">
                        Descuento:
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold text-red-600">
                        - {formatearPrecio(ventaDetalle.descuento)}
                      </td>
                    </tr>
                    <tr className="border-t-2 border-teal-200">
                      <td colSpan="6" className="px-4 py-4 text-right text-base font-bold text-[#19456B]">
                        TOTAL:
                      </td>
                      <td className="px-4 py-4 text-right text-xl font-bold text-[#16C79A]">
                        {formatearPrecio(ventaDetalle.total_venta)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal de Devolución */}
      {modalDevolucion && ventaDevolucion && (
        <Modal
          isOpen={true}
          onClose={() => {
            setModalDevolucion(false);
            setVentaDevolucion(null);
            setProductosDevolver([]);
            setMotivoDevolucion('');
          }}
          title={`Registrar Devolución - ${ventaDevolucion.numero_venta}`}
          size="xl"
        >
          <div className="space-y-5">
            {/* Info de la venta */}
            <div className="bg-gradient-to-br from-blue-50 via-cyan-50 to-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-md">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-sm text-blue-900 font-medium">
                    <strong>Cliente:</strong> {ventaDevolucion.cliente?.nombre_completo || 'Consumidor Final'}
                  </p>
                  <p className="text-xs text-blue-700 mt-1">
                    <strong>Fecha:</strong> {formatearFecha(ventaDevolucion.fecha_venta)} | 
                    <strong> Total:</strong> {formatearPrecio(ventaDevolucion.total_venta)}
                  </p>
                </div>
              </div>
            </div>

            {/* Motivo */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Motivo de Devolución <span className="text-red-500">*</span>
              </label>
              <textarea
                value={motivoDevolucion}
                onChange={(e) => setMotivoDevolucion(e.target.value)}
                rows="3"
                className="w-full px-4 py-2.5 border border-teal-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                placeholder="Ej: Producto defectuoso, error en pedido, cliente insatisfecho..."
              />
            </div>

            {/* Productos de la venta */}
            <div>
              <h4 className="text-sm font-bold text-[#19456B] mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                Productos a Devolver
              </h4>
              <div className="border border-teal-100 rounded-xl overflow-hidden">
                <table className="min-w-full divide-y divide-teal-100">
                  <thead className="bg-gradient-to-r from-teal-50 via-cyan-50 to-teal-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-bold text-[#19456B] uppercase">Producto</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-[#19456B] uppercase">Variante</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-[#19456B] uppercase">Vendido</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-[#19456B] uppercase">Devolver</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-teal-50">
                    {ventaDevolucion.detalles?.map(detalle => (
                      <tr key={detalle.id_detalle_venta} className="hover:bg-gradient-to-r hover:from-teal-50/30 hover:to-cyan-50/30 transition-colors">
                        <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                          {detalle.producto?.nombre_producto}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {detalle.variante?.nombre_variante || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-gray-900 font-semibold">
                          {detalle.cantidad}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <input
                            type="number"
                            min="0"
                            max={detalle.cantidad}
                            onChange={(e) => handleCantidadDevolver(detalle.id_detalle_venta, e.target.value)}
                            className="w-24 px-3 py-2 text-sm border border-teal-200 rounded-lg focus:ring-2 focus:ring-[#16C79A] focus:border-transparent text-right transition-all duration-200"
                            placeholder="0"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Botones */}
            <div className="flex justify-end gap-3 pt-4 border-t border-teal-100">
              <button
                onClick={() => {
                  setModalDevolucion(false);
                  setVentaDevolucion(null);
                  setProductosDevolver([]);
                  setMotivoDevolucion('');
                }}
                className="px-5 py-2.5 border border-teal-200 rounded-xl text-sm font-medium text-[#19456B] hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 transition-all duration-200"
              >
                Cancelar
              </button>
              <button
                onClick={handleRegistrarDevolucion}
                disabled={guardando || productosDevolver.length === 0}
                className="px-5 py-2.5 border border-transparent rounded-xl text-sm font-medium text-white bg-gradient-to-r from-amber-500 to-amber-600 hover:shadow-lg hover:shadow-amber-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {guardando ? 'Registrando...' : 'Registrar Devolución'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal de Confirmación de Anulación */}
      {confirmAnular && (
        <Modal
          isOpen={true}
          onClose={() => setConfirmAnular(null)}
          title="Confirmar Anulación"
          size="md"
        >
          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-red-100 to-red-50 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-gray-900 mb-2">¿Confirmar anulación de venta?</h3>
                <p className="text-sm text-gray-600">
                  Estás a punto de anular la venta{' '}
                  <span className="font-semibold text-gray-900">{confirmAnular.numero_venta}</span>
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-50 via-yellow-50 to-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <div>
                  <p className="text-sm font-semibold text-amber-900 mb-1">Importante:</p>
                  <p className="text-sm text-amber-800">
                    El inventario NO será revertido automáticamente. Para recuperar el inventario, debe registrar una devolución por separado.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                onClick={() => setConfirmAnular(null)}
                className="px-5 py-2.5 border border-teal-200 rounded-xl text-sm font-medium text-[#19456B] hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 transition-all duration-200"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarAnulacion}
                className="px-5 py-2.5 border border-transparent rounded-xl text-sm font-medium text-white bg-gradient-to-r from-red-500 to-red-600 hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200"
              >
                Anular Venta
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Ventas;