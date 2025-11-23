/**
 * Módulo de Compras
 * Registro de compras a proveedores con gestión de inventario
 * Diseño moderno, minimalista y profesional
 */

import { useState, useEffect } from 'react';
import Table from '../../components/common/Table';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import comprasService from '../../services/comprasService';
import proveedoresService from '../../services/proveedoresService';
import productosService from '../../services/productosService';

const Compras = () => {
  const [compras, setCompras] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDetalle, setModalDetalle] = useState(false);
  const [compraDetalle, setCompraDetalle] = useState(null);
  const [alert, setAlert] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [confirmAnular, setConfirmAnular] = useState(null);

  // Filtros
  const [filtroProveedor, setFiltroProveedor] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  // Paginación
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total: 0,
    pages: 1
  });

  // Formulario de compra
  const [formCompra, setFormCompra] = useState({
    id_proveedor: '',
    observaciones: ''
  });

  // Lista temporal de productos (el "carrito")
  const [productosCompra, setProductosCompra] = useState([]);

  // Formulario para agregar producto
  const [formProducto, setFormProducto] = useState({
    id_producto: '',
    id_variante: '',
    cantidad: '',
    precio_unitario: '',
    fecha_fabricacion: '',
    fecha_vencimiento: ''
  });

  // Producto seleccionado (para mostrar variantes si tiene)
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [variantes, setVariantes] = useState([]);

  // Búsqueda de productos
  const [buscarProducto, setBuscarProducto] = useState('');
  const [productosFiltrados, setProductosFiltrados] = useState([]);

  const [errors, setErrors] = useState({});

  useEffect(() => {
    cargarProveedores();
    cargarProductos();
  }, []);

  useEffect(() => {
    cargarCompras();
  }, [pagination.page, filtroProveedor, fechaDesde, fechaHasta]);

  useEffect(() => {
    // Filtrar productos mientras se escribe
    if (buscarProducto.trim()) {
      const busqueda = buscarProducto.toLowerCase();
      const filtrados = productos.filter(p =>
        p.nombre_producto.toLowerCase().includes(busqueda) ||
        p.codigo_producto.toLowerCase().includes(busqueda)
      ).slice(0, 10); // Máximo 10 resultados
      setProductosFiltrados(filtrados);
    } else {
      setProductosFiltrados([]);
    }
  }, [buscarProducto, productos]);

  // Cargar proveedores
  const cargarProveedores = async () => {
    try {
      const response = await proveedoresService.listarTodos();
      if (response.success) {
        setProveedores(response.data);
      }
    } catch (error) {
      console.error('Error al cargar proveedores:', error);
    }
  };

  // Cargar productos
  const cargarProductos = async () => {
    try {
      const response = await productosService.listar(1, 1000);
      if (response.success) {
        setProductos(response.data);
      }
    } catch (error) {
      console.error('Error al cargar productos:', error);
    }
  };

  // Cargar compras
  const cargarCompras = async () => {
    try {
      setLoading(true);
      const filtros = {
        id_proveedor: filtroProveedor || undefined,
        fecha_desde: fechaDesde || undefined,
        fecha_hasta: fechaHasta || undefined
      };
      
      const response = await comprasService.listar(pagination.page, pagination.per_page, filtros);
      
      if (response.success) {
        setCompras(response.data);
        setPagination(response.pagination);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar compras');
    } finally {
      setLoading(false);
    }
  };

  // Mostrar alerta
  const mostrarAlerta = (tipo, mensaje) => {
    setAlert({ type: tipo, message: mensaje });
    setTimeout(() => setAlert(null), 5000);
  };

  // Abrir modal para nueva compra
  const handleNuevaCompra = () => {
    setFormCompra({
      id_proveedor: '',
      observaciones: ''
    });
    setProductosCompra([]);
    setFormProducto({
      id_producto: '',
      id_variante: '',
      cantidad: '',
      precio_unitario: '',
      fecha_fabricacion: '',
      fecha_vencimiento: ''
    });
    setProductoSeleccionado(null);
    setVariantes([]);
    setBuscarProducto('');
    setProductosFiltrados([]);
    setErrors({});
    setModalOpen(true);
  };

  // Seleccionar producto desde búsqueda
  const seleccionarProducto = async (producto) => {
    setProductoSeleccionado(producto);
    setBuscarProducto('');
    setProductosFiltrados([]);
    
    setFormProducto(prev => ({
      ...prev,
      id_producto: producto.id_producto,
      precio_unitario: producto.precio_compra || ''
    }));

    // Cargar variantes si tiene
    if (producto.tiene_variantes) {
      try {
        const response = await productosService.listarVariantes(producto.id_producto);
        if (response.success) {
          setVariantes(response.data);
        }
      } catch (error) {
        console.error('Error al cargar variantes:', error);
      }
    } else {
      setVariantes([]);
      setFormProducto(prev => ({ ...prev, id_variante: '' }));
    }
  };

  // Agregar producto a la lista temporal
  const agregarProducto = () => {
    if (!productoSeleccionado) {
      mostrarAlerta('error', 'Seleccione un producto');
      return;
    }

    if (!formProducto.cantidad || parseInt(formProducto.cantidad) <= 0) {
      mostrarAlerta('error', 'La cantidad debe ser mayor a 0');
      return;
    }

    if (!formProducto.precio_unitario || parseFloat(formProducto.precio_unitario) < 0) {
      mostrarAlerta('error', 'Ingrese un precio válido');
      return;
    }

    // Validar variante si el producto la requiere
    if (productoSeleccionado.tiene_variantes && !formProducto.id_variante) {
      mostrarAlerta('error', 'Seleccione una variante');
      return;
    }

    // Validar lote si el producto lo requiere
    if (productoSeleccionado.requiere_lote) {
      if (productoSeleccionado.requiere_vencimiento && !formProducto.fecha_vencimiento) {
        mostrarAlerta('error', 'La fecha de vencimiento es requerida');
        return;
      }
    }

    const cantidad = parseInt(formProducto.cantidad);
    const precioUnitario = parseFloat(formProducto.precio_unitario);
    const subtotal = cantidad * precioUnitario;

    const varianteSeleccionada = variantes.find(v => v.id_variante === parseInt(formProducto.id_variante));

    const nuevoProducto = {
      id_temporal: Date.now(),
      id_producto: productoSeleccionado.id_producto,
      nombre_producto: productoSeleccionado.nombre_producto,
      id_variante: formProducto.id_variante || null,
      nombre_variante: varianteSeleccionada?.nombre_variante || null,
      cantidad,
      precio_unitario: precioUnitario,
      subtotal,
      requiere_lote: productoSeleccionado.requiere_lote,
      lote: productoSeleccionado.requiere_lote ? {
        fecha_fabricacion: formProducto.fecha_fabricacion || null,
        fecha_vencimiento: formProducto.fecha_vencimiento || null
      } : null
    };

    setProductosCompra([...productosCompra, nuevoProducto]);

    // Limpiar formulario de producto
    setFormProducto({
      id_producto: '',
      id_variante: '',
      cantidad: '',
      precio_unitario: '',
      fecha_fabricacion: '',
      fecha_vencimiento: ''
    });
    setProductoSeleccionado(null);
    setVariantes([]);
    setBuscarProducto('');
    mostrarAlerta('success', 'Producto agregado a la lista');
  };

  // Eliminar producto de la lista temporal
  const eliminarProductoLista = (idTemporal) => {
    setProductosCompra(productosCompra.filter(p => p.id_temporal !== idTemporal));
  };

  // Calcular total de la compra
  const calcularTotal = () => {
    return productosCompra.reduce((total, p) => total + p.subtotal, 0);
  };

  // Registrar compra
  const handleRegistrarCompra = async () => {
    if (!formCompra.id_proveedor) {
      mostrarAlerta('error', 'Seleccione un proveedor');
      return;
    }

    if (productosCompra.length === 0) {
      mostrarAlerta('error', 'Agregue al menos un producto');
      return;
    }

    try {
      setGuardando(true);

      const detalles = productosCompra.map(p => ({
        id_producto: p.id_producto,
        id_variante: p.id_variante,
        cantidad: p.cantidad,
        precio_unitario: p.precio_unitario,
        lote: p.lote
      }));

      const datosCompra = {
        id_proveedor: parseInt(formCompra.id_proveedor),
        observaciones: formCompra.observaciones,
        detalles
      };

      await comprasService.crear(datosCompra);
      mostrarAlerta('success', 'Compra registrada exitosamente');
      setModalOpen(false);
      cargarCompras();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al registrar compra');
    } finally {
      setGuardando(false);
    }
  };

  // Ver detalle de compra
  const verDetalle = async (compra) => {
    try {
      const response = await comprasService.obtener(compra.id_compra);
      if (response.success) {
        setCompraDetalle(response.data);
        setModalDetalle(true);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar detalle');
    }
  };

  // Anular compra
  const handleAnular = (compra) => {
    const fechaCompra = new Date(compra.fecha_compra);
    const hoy = new Date();
    const diasDiferencia = Math.floor((hoy - fechaCompra) / (1000 * 60 * 60 * 24));

    if (diasDiferencia > 30) {
      mostrarAlerta('error', 'No se puede anular una compra de más de 30 días');
      return;
    }

    setConfirmAnular(compra);
  };

  const confirmarAnulacion = async () => {
    try {
      await comprasService.anular(confirmAnular.id_compra);
      mostrarAlerta('success', 'Compra anulada. El inventario NO fue revertido por auditoría');
      setConfirmAnular(null);
      cargarCompras();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al anular compra');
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

  return (
    <div className="space-y-5 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#16C79A] to-[#19456B] rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Compras</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Gestiona las compras a proveedores
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={handleNuevaCompra}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white rounded-xl font-medium text-sm shadow-lg shadow-teal-500/30 hover:shadow-xl hover:shadow-teal-500/40 hover:scale-105 transition-all duration-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nueva Compra
        </button>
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
      <div className="bg-gradient-to-br from-white via-teal-50/30 to-white border border-teal-100/50 rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2">Proveedor</label>
            <select
              value={filtroProveedor}
              onChange={(e) => {
                setFiltroProveedor(e.target.value);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="block w-full px-3 py-2.5 bg-white border border-teal-100 rounded-lg text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
            >
              <option value="">Todos los proveedores</option>
              {proveedores.map(prov => (
                <option key={prov.id_proveedor} value={prov.id_proveedor}>
                  {prov.nombre_empresa}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2">Desde</label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => {
                setFechaDesde(e.target.value);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="block w-full px-3 py-2.5 bg-white border border-teal-100 rounded-lg text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2">Hasta</label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => {
                setFechaHasta(e.target.value);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="block w-full px-3 py-2.5 bg-white border border-teal-100 rounded-lg text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
            />
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white border border-gray-200/70 rounded-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-teal-300 border-t-[#16C79A]"></div>
          </div>
        ) : compras.length === 0 ? (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <p className="mt-2 text-sm text-gray-500">No hay compras registradas</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gradient-to-r from-gray-50 to-teal-50/30">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Número</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Proveedor</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Fecha</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Total</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Usuario</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Estado</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {compras.map((compra) => (
                    <tr key={compra.id_compra} className="hover:bg-gradient-to-r hover:from-teal-50/20 hover:to-cyan-50/20 transition-all duration-150">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-[#19456B]">{compra.numero_compra}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {compra.proveedor?.nombre_empresa || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {formatearFecha(compra.fecha_compra)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#19456B]">
                          <svg className="w-4 h-4 text-[#16C79A]" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                          </svg>
                          {formatearPrecio(compra.total_compra)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {compra.usuario?.nombre_completo || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg ${
                          compra.activo 
                            ? 'bg-gradient-to-r from-teal-50 to-cyan-50 text-[#16C79A] border border-teal-100' 
                            : 'bg-gradient-to-r from-red-50 to-red-100 text-red-600 border border-red-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${compra.activo ? 'bg-[#16C79A]' : 'bg-red-600'}`}></span>
                          {compra.activo ? 'Activa' : 'Anulada'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => verDetalle(compra)}
                            className="p-1.5 text-[#16C79A] hover:text-[#19456B] hover:bg-teal-50 rounded-lg transition-all duration-200"
                            title="Ver detalle"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                          {compra.activo && (
                            <button
                              onClick={() => handleAnular(compra)}
                              className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
                              title="Anular compra"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            <div className="px-6 py-4 border-t border-gray-200/70 bg-gradient-to-r from-gray-50/50 to-teal-50/20">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Mostrando <span className="font-semibold text-[#19456B]">{compras.length}</span> de <span className="font-semibold text-[#19456B]">{pagination.total}</span> compras
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 hover:border-teal-200 hover:text-[#19456B] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white transition-all duration-200"
                  >
                    Anterior
                  </button>
                  <div className="px-4 py-2 bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white rounded-lg text-sm font-medium shadow-md">
                    {pagination.page} / {pagination.pages}
                  </div>
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page >= pagination.pages}
                    className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 hover:border-teal-200 hover:text-[#19456B] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white transition-all duration-200"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal de Nueva Compra */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nueva Compra"
        size="xl"
      >
        <div className="space-y-4">
          {/* Proveedor y Observaciones */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Proveedor <span className="text-red-500">*</span>
              </label>
              <select
                value={formCompra.id_proveedor}
                onChange={(e) => setFormCompra(prev => ({ ...prev, id_proveedor: e.target.value }))}
                className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              >
                <option value="">Seleccione un proveedor</option>
                {proveedores.map(prov => (
                  <option key={prov.id_proveedor} value={prov.id_proveedor}>
                    {prov.nombre_empresa}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Observaciones
              </label>
              <input
                type="text"
                value={formCompra.observaciones}
                onChange={(e) => setFormCompra(prev => ({ ...prev, observaciones: e.target.value }))}
                className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                placeholder="Observaciones opcionales"
              />
            </div>
          </div>

          {/* Agregar Productos */}
          <div className="bg-gradient-to-br from-teal-50/30 via-cyan-50/20 to-teal-50/30 p-4 rounded-xl border border-teal-100/50">
            <h4 className="text-sm font-semibold text-[#19456B] mb-3 flex items-center gap-2">
              <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Agregar Productos
            </h4>
            
            {/* Buscador de productos */}
            <div className="relative mb-3">
              <label className="block text-xs font-semibold text-gray-700 mb-2">
                Buscar Producto <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={buscarProducto}
                onChange={(e) => setBuscarProducto(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-teal-100 rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                placeholder="Buscar por código o nombre..."
              />
              
              {/* Producto seleccionado */}
              {productoSeleccionado && (
                <div className="mt-2 p-3 bg-gradient-to-r from-[#16C79A]/10 to-cyan-50 border border-[#16C79A]/30 rounded-xl">
                  <p className="text-sm font-semibold text-[#19456B]">{productoSeleccionado.nombre_producto}</p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    <span className="font-medium">{productoSeleccionado.codigo_producto}</span> | Stock: {productoSeleccionado.stock_actual}
                  </p>
                </div>
              )}
              
              {/* Resultados de búsqueda */}
              {productosFiltrados.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-teal-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                  {productosFiltrados.map(producto => (
                    <button
                      key={producto.id_producto}
                      onClick={() => seleccionarProducto(producto)}
                      type="button"
                      className="w-full px-4 py-3 text-left hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 border-b border-gray-100 last:border-0 transition-all duration-150"
                    >
                      <div className="font-medium text-sm text-gray-900">{producto.nombre_producto}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{producto.codigo_producto} | Stock: {producto.stock_actual}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Formulario de producto seleccionado */}
            {productoSeleccionado && (
              <div className="space-y-3">
                {/* Variante si aplica */}
                {productoSeleccionado.tiene_variantes && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-2">
                      Variante <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formProducto.id_variante}
                      onChange={(e) => setFormProducto(prev => ({ ...prev, id_variante: e.target.value }))}
                      className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                    >
                      <option value="">Seleccione una variante</option>
                      {variantes.map(v => (
                        <option key={v.id_variante} value={v.id_variante}>
                          {v.nombre_variante} - {formatearPrecio(v.precio_final)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-2">
                      Cantidad <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formProducto.cantidad}
                      onChange={(e) => setFormProducto(prev => ({ ...prev, cantidad: e.target.value }))}
                      min="1"
                      className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-2">
                      Precio Unitario <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Q</span>
                      <input
                        type="number"
                        value={formProducto.precio_unitario}
                        onChange={(e) => setFormProducto(prev => ({ ...prev, precio_unitario: e.target.value }))}
                        step="0.01"
                        min="0"
                        className="w-full pl-8 pr-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                </div>

                {/* Fechas de lote si aplica */}
                {productoSeleccionado.requiere_lote && (
                  <div className="grid grid-cols-2 gap-3 border-t border-teal-200 pt-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-2">
                        Fecha Fabricación
                      </label>
                      <input
                        type="date"
                        value={formProducto.fecha_fabricacion}
                        onChange={(e) => setFormProducto(prev => ({ ...prev, fecha_fabricacion: e.target.value }))}
                        className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-2">
                        Fecha Vencimiento {productoSeleccionado.requiere_vencimiento && <span className="text-red-500">*</span>}
                      </label>
                      <input
                        type="date"
                        value={formProducto.fecha_vencimiento}
                        onChange={(e) => setFormProducto(prev => ({ ...prev, fecha_vencimiento: e.target.value }))}
                        className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                      />
                    </div>
                  </div>
                )}

                <button
                  onClick={agregarProducto}
                  className="w-full px-4 py-2.5 bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white rounded-xl text-sm font-medium shadow-lg shadow-teal-500/30 hover:shadow-xl hover:shadow-teal-500/40 hover:scale-105 transition-all duration-200"
                >
                  Agregar a la Lista
                </button>
              </div>
            )}
          </div>

          {/* Lista de Productos Agregados */}
          <div>
            <h4 className="text-sm font-semibold text-[#19456B] mb-3 flex items-center gap-2">
              <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              Productos Agregados ({productosCompra.length})
            </h4>
            {productosCompra.length === 0 ? (
              <div className="text-center py-8 bg-gradient-to-br from-gray-50 to-teal-50/20 rounded-xl border border-gray-200">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <p className="text-sm text-gray-500 mt-2">No hay productos agregados</p>
              </div>
            ) : (
              <div className="border border-gray-200/70 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gradient-to-r from-gray-50 to-teal-50/30">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Producto</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Variante</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">Cantidad</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">P. Unit.</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">Subtotal</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {productosCompra.map(producto => (
                        <tr key={producto.id_temporal} className="hover:bg-teal-50/20 transition-colors">
                          <td className="px-4 py-3 text-sm text-gray-900">{producto.nombre_producto}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{producto.nombre_variante || '-'}</td>
                          <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">{producto.cantidad}</td>
                          <td className="px-4 py-3 text-sm text-right text-gray-900">{formatearPrecio(producto.precio_unitario)}</td>
                          <td className="px-4 py-3 text-sm text-right font-semibold text-[#19456B]">{formatearPrecio(producto.subtotal)}</td>
                          <td className="px-4 py-3 text-center">
                            <button
                              onClick={() => eliminarProductoLista(producto.id_temporal)}
                              className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
                              title="Eliminar"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gradient-to-r from-[#16C79A]/10 to-cyan-50/50">
                      <tr>
                        <td colSpan="4" className="px-4 py-4 text-right text-sm font-bold text-gray-900 uppercase">
                          Total:
                        </td>
                        <td className="px-4 py-4 text-right">
                          <span className="text-lg font-bold text-[#19456B] inline-flex items-center gap-1">
                            <svg className="w-5 h-5 text-[#16C79A]" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                            </svg>
                            {formatearPrecio(calcularTotal())}
                          </span>
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Botones */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setModalOpen(false)}
              className="px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
            >
              Cancelar
            </button>
            <button
              onClick={handleRegistrarCompra}
              disabled={guardando || productosCompra.length === 0}
              className="px-5 py-2.5 bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white rounded-xl text-sm font-medium shadow-lg shadow-teal-500/30 hover:shadow-xl hover:shadow-teal-500/40 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-200"
            >
              {guardando ? 'Registrando...' : 'Registrar Compra'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal de Detalle de Compra */}
      {modalDetalle && compraDetalle && (
        <Modal
          isOpen={true}
          onClose={() => {
            setModalDetalle(false);
            setCompraDetalle(null);
          }}
          title={`Detalle de Compra - ${compraDetalle.numero_compra}`}
          size="xl"
        >
          <div className="space-y-4">
            {/* Información General */}
            <div className="grid grid-cols-2 gap-4 bg-gradient-to-br from-teal-50/30 via-cyan-50/20 to-teal-50/30 p-4 rounded-xl border border-teal-100/50">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Proveedor</p>
                <p className="text-sm font-semibold text-[#19456B]">{compraDetalle.proveedor?.nombre_empresa}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Fecha</p>
                <p className="text-sm font-medium text-gray-900">{formatearFecha(compraDetalle.fecha_compra)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Usuario</p>
                <p className="text-sm font-medium text-gray-900">{compraDetalle.usuario?.nombre_completo}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Estado</p>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg ${
                  compraDetalle.activo 
                    ? 'bg-gradient-to-r from-teal-50 to-cyan-50 text-[#16C79A] border border-teal-100' 
                    : 'bg-gradient-to-r from-red-50 to-red-100 text-red-600 border border-red-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${compraDetalle.activo ? 'bg-[#16C79A]' : 'bg-red-600'}`}></span>
                  {compraDetalle.activo ? 'Activa' : 'Anulada'}
                </span>
              </div>
              {compraDetalle.observaciones && (
                <div className="col-span-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Observaciones</p>
                  <p className="text-sm text-gray-900">{compraDetalle.observaciones}</p>
                </div>
              )}
            </div>

            {/* Detalle de Productos */}
            <div>
              <h4 className="text-sm font-semibold text-[#19456B] mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                Productos ({compraDetalle.cantidad_items})
              </h4>
              <div className="border border-gray-200/70 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gradient-to-r from-gray-50 to-teal-50/30">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Producto</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Variante</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Lote</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">Cantidad</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">P. Unit.</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {compraDetalle.detalles?.map(detalle => (
                        <tr key={detalle.id_detalle_compra} className="hover:bg-teal-50/20 transition-colors">
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {detalle.producto?.nombre_producto}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {detalle.variante?.nombre_variante || '-'}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="text-gray-700 font-mono">{detalle.lote?.numero_lote || '-'}</div>
                            {detalle.lote?.fecha_vencimiento && (
                              <div className="text-xs text-gray-500 mt-0.5">
                                Vence: {detalle.lote.fecha_vencimiento}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">{detalle.cantidad}</td>
                          <td className="px-4 py-3 text-sm text-right text-gray-900">{formatearPrecio(detalle.precio_unitario)}</td>
                          <td className="px-4 py-3 text-sm text-right font-semibold text-[#19456B]">{formatearPrecio(detalle.subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gradient-to-r from-[#16C79A]/10 to-cyan-50/50">
                      <tr>
                        <td colSpan="5" className="px-4 py-4 text-right text-sm font-bold text-gray-900 uppercase">
                          Total:
                        </td>
                        <td className="px-4 py-4 text-right">
                          <span className="text-lg font-bold text-[#19456B] inline-flex items-center gap-1">
                            <svg className="w-5 h-5 text-[#16C79A]" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                            </svg>
                            {formatearPrecio(compraDetalle.total_compra)}
                          </span>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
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
          size="sm"
        >
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-100 rounded-xl p-4">
              <div className="flex gap-3">
                <div className="flex-shrink-0">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    ¿Estás seguro de que deseas anular la compra{' '}
                    <span className="font-bold text-red-600">{confirmAnular.numero_compra}</span>?
                  </p>
                  <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-xs text-amber-800">
                      <strong>Importante:</strong> El inventario NO será revertido por auditoría.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmAnular(null)}
                className="px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarAnulacion}
                className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl text-sm font-medium shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/40 hover:scale-105 transition-all duration-200"
              >
                Anular Compra
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Compras;