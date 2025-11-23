/**
 * Módulo de Ventas
 * Registro de ventas a clientes con métodos de pago y devoluciones
 */

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Table from '../../components/common/Table';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ventasService from '../../services/ventasService';
import clientesService from '../../services/clientesService';
import productosService from '../../services/productosService';

const Ventas = () => {
  const { user, token } = useAuth();
  const [ventas, setVentas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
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

  // Formulario de venta
  const [formVenta, setFormVenta] = useState({
    id_cliente: '',
    metodo_pago: 'efectivo',
    referencia_pago: '',
    observaciones: ''
  });

  // Lista temporal de productos
  const [productosVenta, setProductosVenta] = useState([]);

  // Formulario para agregar producto
  const [formProducto, setFormProducto] = useState({
    id_producto: '',
    id_variante: '',
    cantidad: '',
    precio_unitario: '',
    descuento: '0'
  });

  // Producto seleccionado
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [variantes, setVariantes] = useState([]);

  // Búsqueda de productos
  const [buscarProducto, setBuscarProducto] = useState('');
  const [productosFiltrados, setProductosFiltrados] = useState([]);

  // Devolución
  const [productosDevolver, setProductosDevolver] = useState([]);
  const [motivoDevolucion, setMotivoDevolucion] = useState('');

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!token) return;
    cargarClientes();
    cargarProductos();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    cargarVentas();
  }, [token, pagination.page, filtroCliente, filtroMetodoPago, fechaDesde, fechaHasta]);

  useEffect(() => {
    // Filtrar productos mientras se escribe
    if (!token) return;
    if (buscarProducto.trim()) {
      const busqueda = buscarProducto.toLowerCase();
      const filtrados = productos.filter(p =>
        p.nombre_producto.toLowerCase().includes(busqueda) ||
        p.codigo_producto.toLowerCase().includes(busqueda)
      ).slice(0, 10);
      setProductosFiltrados(filtrados);
    } else {
      setProductosFiltrados([]);
    }
  }, [token, buscarProducto, productos]);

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

  // Abrir modal para nueva venta
  const handleNuevaVenta = () => {
    setFormVenta({
      id_cliente: '',
      metodo_pago: 'efectivo',
      referencia_pago: '',
      observaciones: ''
    });
    setProductosVenta([]);
    setFormProducto({
      id_producto: '',
      id_variante: '',
      cantidad: '',
      precio_unitario: '',
      descuento: '0'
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
      precio_unitario: producto.precio_venta || ''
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

    if (!formProducto.precio_unitario || parseFloat(formProducto.precio_unitario) <= 0) {
      mostrarAlerta('error', 'Ingrese un precio válido');
      return;
    }

    // Validar variante si el producto la requiere
    if (productoSeleccionado.tiene_variantes && !formProducto.id_variante) {
      mostrarAlerta('error', 'Seleccione una variante');
      return;
    }

    // Verificar stock
    const cantidad = parseInt(formProducto.cantidad);
    const stockDisponible = productoSeleccionado.tiene_variantes 
      ? (variantes.find(v => v.id_variante === parseInt(formProducto.id_variante))?.stock_actual || 0)
      : productoSeleccionado.stock_actual;

    if (cantidad > stockDisponible) {
      mostrarAlerta('error', `Stock insuficiente. Disponible: ${stockDisponible}`);
      return;
    }

    const precioUnitario = parseFloat(formProducto.precio_unitario);
    const descuento = parseFloat(formProducto.descuento) || 0;
    const subtotal = (cantidad * precioUnitario) - descuento;

    if (subtotal < 0) {
      mostrarAlerta('error', 'El descuento no puede ser mayor al subtotal');
      return;
    }

    const varianteSeleccionada = variantes.find(v => v.id_variante === parseInt(formProducto.id_variante));

    const nuevoProducto = {
      id_temporal: Date.now(),
      id_producto: productoSeleccionado.id_producto,
      nombre_producto: productoSeleccionado.nombre_producto,
      id_variante: formProducto.id_variante || null,
      nombre_variante: varianteSeleccionada?.nombre_variante || null,
      cantidad,
      precio_unitario: precioUnitario,
      descuento,
      subtotal
    };

    setProductosVenta([...productosVenta, nuevoProducto]);

    // Limpiar formulario
    setFormProducto({
      id_producto: '',
      id_variante: '',
      cantidad: '',
      precio_unitario: '',
      descuento: '0'
    });
    setProductoSeleccionado(null);
    setVariantes([]);
    setBuscarProducto('');
    mostrarAlerta('success', 'Producto agregado a la lista');
  };

  // Eliminar producto de la lista
  const eliminarProductoLista = (idTemporal) => {
    setProductosVenta(productosVenta.filter(p => p.id_temporal !== idTemporal));
  };

  // Calcular totales
  const calcularSubtotal = () => {
    return productosVenta.reduce((total, p) => total + (p.cantidad * p.precio_unitario), 0);
  };

  const calcularDescuentoTotal = () => {
    return productosVenta.reduce((total, p) => total + p.descuento, 0);
  };

  const calcularTotal = () => {
    return calcularSubtotal() - calcularDescuentoTotal();
  };

  // Registrar venta
  const handleRegistrarVenta = async () => {
    if (!formVenta.metodo_pago) {
      mostrarAlerta('error', 'Seleccione un método de pago');
      return;
    }

    if (['tarjeta', 'transferencia'].includes(formVenta.metodo_pago) && !formVenta.referencia_pago.trim()) {
      mostrarAlerta('error', `Ingrese el número de ${formVenta.metodo_pago === 'tarjeta' ? 'autorización' : 'transacción'}`);
      return;
    }

    if (productosVenta.length === 0) {
      mostrarAlerta('error', 'Agregue al menos un producto');
      return;
    }

    try {
      setGuardando(true);

      const detalles = productosVenta.map(p => ({
        id_producto: p.id_producto,
        id_variante: p.id_variante,
        cantidad: p.cantidad,
        precio_unitario: p.precio_unitario,
        descuento: p.descuento
      }));

      const datosVenta = {
        id_cliente: formVenta.id_cliente || null,
        metodo_pago: formVenta.metodo_pago,
        referencia_pago: formVenta.referencia_pago || null,
        observaciones: formVenta.observaciones,
        detalles
      };

      await ventasService.crear(datosVenta);
      mostrarAlerta('success', 'Venta registrada exitosamente');
      setModalOpen(false);
      cargarVentas();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al registrar venta');
    } finally {
      setGuardando(false);
    }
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
    // Verificar que no sea mayor a 30 días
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
        <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
          row.activo ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
        }`}>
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
          <h1 className="text-2xl font-semibold text-gray-900">Ventas</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestiona las ventas a clientes
          </p>
        </div>
        <button
          onClick={handleNuevaVenta}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nueva Venta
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
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Filtro Cliente */}
          <select
            value={filtroCliente}
            onChange={(e) => {
              setFiltroCliente(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          >
            <option value="">Todos los clientes</option>
            {clientes.map(cli => (
              <option key={cli.id_cliente} value={cli.id_cliente}>
                {cli.nombre_completo}
              </option>
            ))}
          </select>

          {/* Filtro Método de Pago */}
          <select
            value={filtroMetodoPago}
            onChange={(e) => {
              setFiltroMetodoPago(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          >
            <option value="">Todos los métodos</option>
            <option value="efectivo">Efectivo</option>
            <option value="tarjeta">Tarjeta</option>
            <option value="transferencia">Transferencia</option>
          </select>

          {/* Fecha Desde */}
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

          {/* Fecha Hasta */}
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

      {/* Tabla */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-300 border-t-gray-900"></div>
          </div>
        ) : ventas.length === 0 ? (
          <div className="text-center py-12">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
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
            <p className="mt-2 text-sm text-gray-500">No hay ventas registradas</p>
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
                  {ventas.map((venta) => (
                    <tr key={venta.id_venta} className="hover:bg-gray-50 transition-colors">
                      {columns.map((column) => (
                        <td key={column.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {column.render ? column.render(venta) : venta[column.key]}
                        </td>
                      ))}
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => verDetalle(venta)}
                            className="p-1 text-blue-600 hover:text-blue-800 rounded transition-colors"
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
                                className="p-1 text-amber-600 hover:text-amber-800 rounded transition-colors"
                                title="Registrar devolución"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleAnular(venta)}
                                className="p-1 text-red-600 hover:text-red-800 rounded transition-colors"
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
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Mostrando {ventas.length} de {pagination.total} ventas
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

      {/* Modal de Nueva Venta */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nueva Venta"
        size="xl"
      >
        <div className="space-y-4">
          {/* Cliente y Método de Pago */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cliente
              </label>
              <select
                value={formVenta.id_cliente}
                onChange={(e) => setFormVenta(prev => ({ ...prev, id_cliente: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              >
                <option value="">Consumidor Final</option>
                {clientes.map(cli => (
                  <option key={cli.id_cliente} value={cli.id_cliente}>
                    {cli.nombre_completo} - {cli.nit || 'C/F'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Método de Pago <span className="text-red-500">*</span>
              </label>
              <select
                value={formVenta.metodo_pago}
                onChange={(e) => setFormVenta(prev => ({ ...prev, metodo_pago: e.target.value, referencia_pago: '' }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              >
                <option value="efectivo">Efectivo</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
          </div>

          {/* Referencia de Pago (solo si no es efectivo) */}
          {['tarjeta', 'transferencia'].includes(formVenta.metodo_pago) && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {formVenta.metodo_pago === 'tarjeta' ? 'Número de Autorización' : 'Número de Transacción'} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formVenta.referencia_pago}
                onChange={(e) => setFormVenta(prev => ({ ...prev, referencia_pago: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                placeholder={formVenta.metodo_pago === 'tarjeta' ? 'AUTH-123456' : 'TRANS-789012'}
              />
            </div>
          )}

          {/* Observaciones */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Observaciones
            </label>
            <input
              type="text"
              value={formVenta.observaciones}
              onChange={(e) => setFormVenta(prev => ({ ...prev, observaciones: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              placeholder="Observaciones opcionales"
            />
          </div>

          {/* Agregar Productos */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h4 className="text-sm font-medium text-gray-900 mb-3">Agregar Productos</h4>
            
            {/* Buscador de productos */}
            <div className="relative mb-3">
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Buscar Producto (por código o nombre) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={buscarProducto}
                onChange={(e) => setBuscarProducto(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                placeholder="Ej: PROD-000001 o Coca Cola"
              />
              
              {/* Producto seleccionado */}
              {productoSeleccionado && (
                <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium text-blue-900">{productoSeleccionado.nombre_producto}</p>
                  <p className="text-xs text-blue-600">{productoSeleccionado.codigo_producto} | Stock: {productoSeleccionado.stock_actual}</p>
                </div>
              )}
              
              {/* Resultados de búsqueda */}
              {productosFiltrados.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {productosFiltrados.map(producto => (
                    <button
                      key={producto.id_producto}
                      onClick={() => seleccionarProducto(producto)}
                      type="button"
                      className="w-full px-4 py-2 text-left hover:bg-gray-50 border-b border-gray-100 last:border-0 transition-colors"
                    >
                      <div className="font-medium text-sm text-gray-900">{producto.nombre_producto}</div>
                      <div className="text-xs text-gray-500">{producto.codigo_producto} | Stock: {producto.stock_actual} | {formatearPrecio(producto.precio_venta)}</div>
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
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Variante <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formProducto.id_variante}
                      onChange={(e) => setFormProducto(prev => ({ ...prev, id_variante: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                    >
                      <option value="">Seleccione una variante</option>
                      {variantes.map(v => (
                        <option key={v.id_variante} value={v.id_variante}>
                          {v.nombre_variante} - {formatearPrecio(v.precio_final)} - Stock: {v.stock_actual}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Cantidad <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formProducto.cantidad}
                      onChange={(e) => setFormProducto(prev => ({ ...prev, cantidad: e.target.value }))}
                      min="1"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Precio Unitario <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formProducto.precio_unitario}
                      onChange={(e) => setFormProducto(prev => ({ ...prev, precio_unitario: e.target.value }))}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Descuento
                    </label>
                    <input
                      type="number"
                      value={formProducto.descuento}
                      onChange={(e) => setFormProducto(prev => ({ ...prev, descuento: e.target.value }))}
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <button
                  onClick={agregarProducto}
                  className="w-full px-4 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 transition-colors"
                >
                  Agregar a la Lista
                </button>
              </div>
            )}
          </div>

          {/* Lista de Productos Agregados */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-2">
              Productos Agregados ({productosVenta.length})
            </h4>
            {productosVenta.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4 bg-gray-50 rounded-lg">
                No hay productos agregados
              </p>
            ) : (
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Producto</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Variante</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Cant.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">P. Unit.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Desc.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Subtotal</th>
                      <th className="px-4 py-2 text-center text-xs font-medium text-gray-500">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {productosVenta.map(producto => (
                      <tr key={producto.id_temporal}>
                        <td className="px-4 py-2 text-sm text-gray-900">{producto.nombre_producto}</td>
                        <td className="px-4 py-2 text-sm text-gray-600">{producto.nombre_variante || '-'}</td>
                        <td className="px-4 py-2 text-sm text-right text-gray-900">{producto.cantidad}</td>
                        <td className="px-4 py-2 text-sm text-right text-gray-900">{formatearPrecio(producto.precio_unitario)}</td>
                        <td className="px-4 py-2 text-sm text-right text-gray-600">{formatearPrecio(producto.descuento)}</td>
                        <td className="px-4 py-2 text-sm text-right font-medium text-gray-900">{formatearPrecio(producto.subtotal)}</td>
                        <td className="px-4 py-2 text-center">
                          <button
                            onClick={() => eliminarProductoLista(producto.id_temporal)}
                            className="text-red-600 hover:text-red-800"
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
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan="5" className="px-4 py-2 text-right text-xs text-gray-600">
                        Subtotal:
                      </td>
                      <td className="px-4 py-2 text-right text-sm font-medium text-gray-900">
                        {formatearPrecio(calcularSubtotal())}
                      </td>
                      <td></td>
                    </tr>
                    <tr>
                      <td colSpan="5" className="px-4 py-2 text-right text-xs text-gray-600">
                        Descuento:
                      </td>
                      <td className="px-4 py-2 text-right text-sm text-red-600">
                        - {formatearPrecio(calcularDescuentoTotal())}
                      </td>
                      <td></td>
                    </tr>
                    <tr>
                      <td colSpan="5" className="px-4 py-3 text-right text-sm font-semibold text-gray-900">
                        TOTAL:
                      </td>
                      <td className="px-4 py-3 text-right text-base font-bold text-gray-900">
                        {formatearPrecio(calcularTotal())}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Botones */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleRegistrarVenta}
              disabled={guardando || productosVenta.length === 0}
              className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {guardando ? 'Registrando...' : 'Registrar Venta'}
            </button>
          </div>
        </div>
      </Modal>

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
          <div className="space-y-4">
            {/* Información General */}
            <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
              <div>
                <p className="text-xs text-gray-500">Cliente</p>
                <p className="text-sm font-medium text-gray-900">
                  {ventaDetalle.cliente?.nombre_completo || 'Consumidor Final'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Fecha</p>
                <p className="text-sm font-medium text-gray-900">{formatearFecha(ventaDetalle.fecha_venta)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Método de Pago</p>
                <p className="text-sm font-medium text-gray-900">
                  {getNombreMetodoPago(ventaDetalle.metodo_pago)}
                  {ventaDetalle.referencia_pago && (
                    <span className="text-xs text-gray-500 ml-2">({ventaDetalle.referencia_pago})</span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Usuario</p>
                <p className="text-sm font-medium text-gray-900">{ventaDetalle.usuario?.nombre_completo}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Estado</p>
                <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                  ventaDetalle.activo ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                }`}>
                  {ventaDetalle.activo ? 'Activa' : 'Anulada'}
                </span>
              </div>
              {ventaDetalle.observaciones && (
                <div className="col-span-2">
                  <p className="text-xs text-gray-500">Observaciones</p>
                  <p className="text-sm text-gray-900">{ventaDetalle.observaciones}</p>
                </div>
              )}
            </div>

            {/* Detalle de Productos */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">
                Productos ({ventaDetalle.cantidad_items})
              </h4>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Producto</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Variante</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Lote</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Cant.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">P. Unit.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Desc.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {ventaDetalle.detalles?.map(detalle => (
                      <tr key={detalle.id_detalle_venta}>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {detalle.producto?.nombre_producto}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-600">
                          {detalle.variante?.nombre_variante || '-'}
                        </td>
                        <td className="px-4 py-2 text-xs text-gray-500 font-mono">
                          {detalle.lote?.numero_lote || '-'}
                        </td>
                        <td className="px-4 py-2 text-sm text-right text-gray-900">{detalle.cantidad}</td>
                        <td className="px-4 py-2 text-sm text-right text-gray-900">{formatearPrecio(detalle.precio_unitario)}</td>
                        <td className="px-4 py-2 text-sm text-right text-gray-600">{formatearPrecio(detalle.descuento)}</td>
                        <td className="px-4 py-2 text-sm text-right font-medium text-gray-900">{formatearPrecio(detalle.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan="6" className="px-4 py-2 text-right text-xs text-gray-600">
                        Subtotal:
                      </td>
                      <td className="px-4 py-2 text-right text-sm font-medium text-gray-900">
                        {formatearPrecio(ventaDetalle.subtotal)}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan="6" className="px-4 py-2 text-right text-xs text-gray-600">
                        Descuento:
                      </td>
                      <td className="px-4 py-2 text-right text-sm text-red-600">
                        - {formatearPrecio(ventaDetalle.descuento)}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan="6" className="px-4 py-3 text-right text-sm font-semibold text-gray-900">
                        TOTAL:
                      </td>
                      <td className="px-4 py-3 text-right text-base font-bold text-gray-900">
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
          <div className="space-y-4">
            {/* Info de la venta */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-900">
                <strong>Cliente:</strong> {ventaDevolucion.cliente?.nombre_completo || 'Consumidor Final'} | 
                <strong> Fecha:</strong> {formatearFecha(ventaDevolucion.fecha_venta)} | 
                <strong> Total:</strong> {formatearPrecio(ventaDevolucion.total_venta)}
              </p>
            </div>

            {/* Motivo */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Motivo de Devolución <span className="text-red-500">*</span>
              </label>
              <textarea
                value={motivoDevolucion}
                onChange={(e) => setMotivoDevolucion(e.target.value)}
                rows="2"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                placeholder="Ej: Producto defectuoso, error en pedido..."
              />
            </div>

            {/* Productos de la venta */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">
                Productos a Devolver
              </h4>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Producto</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Variante</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Vendido</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Devolver</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {ventaDevolucion.detalles?.map(detalle => (
                      <tr key={detalle.id_detalle_venta}>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {detalle.producto?.nombre_producto}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-600">
                          {detalle.variante?.nombre_variante || '-'}
                        </td>
                        <td className="px-4 py-2 text-sm text-right text-gray-900">
                          {detalle.cantidad}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <input
                            type="number"
                            min="0"
                            max={detalle.cantidad}
                            onChange={(e) => handleCantidadDevolver(detalle.id_detalle_venta, e.target.value)}
                            className="w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-gray-900 focus:border-transparent text-right"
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
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <button
                onClick={() => {
                  setModalDevolucion(false);
                  setVentaDevolucion(null);
                  setProductosDevolver([]);
                  setMotivoDevolucion('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleRegistrarDevolucion}
                disabled={guardando || productosDevolver.length === 0}
                className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              ¿Estás seguro de que deseas anular la venta{' '}
              <span className="font-semibold">{confirmAnular.numero_venta}</span>?
            </p>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm text-amber-800">
                <strong>Importante:</strong> El inventario NO será revertido. Para recuperar inventario, debe registrar una devolución.
              </p>
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <button
                onClick={() => setConfirmAnular(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarAnulacion}
                className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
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