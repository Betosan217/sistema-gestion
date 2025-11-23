/**
 * Módulo de Compras
 * Registro de compras a proveedores con gestión de inventario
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
      const response = await productosService.listar(1, 1000); // Cargar todos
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
      id_temporal: Date.now(), // ID único para identificar en la lista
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

      // Preparar detalles para el backend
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
    // Verificar que no sea mayor a 30 días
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

  // Columnas de la tabla
  const columns = [
    { key: 'numero_compra', label: 'Número' },
    {
      key: 'proveedor',
      label: 'Proveedor',
      render: (row) => row.proveedor?.nombre_empresa || '-'
    },
    {
      key: 'fecha_compra',
      label: 'Fecha',
      render: (row) => formatearFecha(row.fecha_compra)
    },
    {
      key: 'total_compra',
      label: 'Total',
      render: (row) => formatearPrecio(row.total_compra)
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

  // Acciones personalizadas para la tabla
  const accionesPersonalizadas = (row) => (
    <>
      <button
        onClick={() => verDetalle(row)}
        className="p-1 text-blue-600 hover:text-blue-800 rounded transition-colors"
        title="Ver detalle"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      </button>
      {row.activo && (
        <button
          onClick={() => handleAnular(row)}
          className="p-1 text-red-600 hover:text-red-800 rounded transition-colors ml-2"
          title="Anular compra"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Compras</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestiona las compras a proveedores
          </p>
        </div>
        <button
          onClick={handleNuevaCompra}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Filtro Proveedor */}
          <select
            value={filtroProveedor}
            onChange={(e) => {
              setFiltroProveedor(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          >
            <option value="">Todos los proveedores</option>
            {proveedores.map(prov => (
              <option key={prov.id_proveedor} value={prov.id_proveedor}>
                {prov.nombre_empresa}
              </option>
            ))}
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
        ) : compras.length === 0 ? (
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
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
            <p className="mt-2 text-sm text-gray-500">No hay compras registradas</p>
          </div>
        ) : (
          <>
            {/* TABLA ÚNICA CON ACCIONES */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Número
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Proveedor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Fecha
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Usuario
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {compras.map((compra) => (
                    <tr key={compra.id_compra} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {compra.numero_compra}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {compra.proveedor?.nombre_empresa || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {formatearFecha(compra.fecha_compra)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatearPrecio(compra.total_compra)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {compra.usuario?.nombre_completo || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                          compra.activo ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                        }`}>
                          {compra.activo ? 'Activa' : 'Anulada'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => verDetalle(compra)}
                            className="p-1 text-blue-600 hover:text-blue-800 rounded transition-colors"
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
                              className="p-1 text-red-600 hover:text-red-800 rounded transition-colors"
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
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Mostrando {compras.length} de {pagination.total} compras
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
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Proveedor <span className="text-red-500">*</span>
              </label>
              <select
                value={formCompra.id_proveedor}
                onChange={(e) => setFormCompra(prev => ({ ...prev, id_proveedor: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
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
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Observaciones
              </label>
              <input
                type="text"
                value={formCompra.observaciones}
                onChange={(e) => setFormCompra(prev => ({ ...prev, observaciones: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                placeholder="Observaciones opcionales"
              />
            </div>
          </div>

          {/* Agregar Productos */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h4 className="text-sm font-medium text-gray-900 mb-3">Agregar Productos</h4>
            
            {/* Buscador de productos - MEJORADO */}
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
                      <div className="text-xs text-gray-500">{producto.codigo_producto} | Stock: {producto.stock_actual}</div>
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
                          {v.nombre_variante} - {formatearPrecio(v.precio_final)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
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
                </div>

                {/* Fechas de lote si aplica */}
                {productoSeleccionado.requiere_lote && (
                  <div className="grid grid-cols-2 gap-3 border-t border-gray-200 pt-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Fecha Fabricación
                      </label>
                      <input
                        type="date"
                        value={formProducto.fecha_fabricacion}
                        onChange={(e) => setFormProducto(prev => ({ ...prev, fecha_fabricacion: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Fecha Vencimiento {productoSeleccionado.requiere_vencimiento && <span className="text-red-500">*</span>}
                      </label>
                      <input
                        type="date"
                        value={formProducto.fecha_vencimiento}
                        onChange={(e) => setFormProducto(prev => ({ ...prev, fecha_vencimiento: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                      />
                    </div>
                  </div>
                )}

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
              Productos Agregados ({productosCompra.length})
            </h4>
            {productosCompra.length === 0 ? (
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
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Cantidad</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">P. Unit.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Subtotal</th>
                      <th className="px-4 py-2 text-center text-xs font-medium text-gray-500">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {productosCompra.map(producto => (
                      <tr key={producto.id_temporal}>
                        <td className="px-4 py-2 text-sm text-gray-900">{producto.nombre_producto}</td>
                        <td className="px-4 py-2 text-sm text-gray-600">{producto.nombre_variante || '-'}</td>
                        <td className="px-4 py-2 text-sm text-right text-gray-900">{producto.cantidad}</td>
                        <td className="px-4 py-2 text-sm text-right text-gray-900">{formatearPrecio(producto.precio_unitario)}</td>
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
                      <td colSpan="4" className="px-4 py-3 text-right text-sm font-semibold text-gray-900">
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
              onClick={handleRegistrarCompra}
              disabled={guardando || productosCompra.length === 0}
              className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
            <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
              <div>
                <p className="text-xs text-gray-500">Proveedor</p>
                <p className="text-sm font-medium text-gray-900">{compraDetalle.proveedor?.nombre_empresa}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Fecha</p>
                <p className="text-sm font-medium text-gray-900">{formatearFecha(compraDetalle.fecha_compra)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Usuario</p>
                <p className="text-sm font-medium text-gray-900">{compraDetalle.usuario?.nombre_completo}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Estado</p>
                <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                  compraDetalle.activo ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                }`}>
                  {compraDetalle.activo ? 'Activa' : 'Anulada'}
                </span>
              </div>
              {compraDetalle.observaciones && (
                <div className="col-span-2">
                  <p className="text-xs text-gray-500">Observaciones</p>
                  <p className="text-sm text-gray-900">{compraDetalle.observaciones}</p>
                </div>
              )}
            </div>

            {/* Detalle de Productos */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">
                Productos ({compraDetalle.cantidad_items})
              </h4>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Producto</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Variante</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Lote</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Cantidad</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">P. Unit.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {compraDetalle.detalles?.map(detalle => (
                      <tr key={detalle.id_detalle_compra}>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {detalle.producto?.nombre_producto}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-600">
                          {detalle.variante?.nombre_variante || '-'}
                        </td>
                        <td className="px-4 py-2 text-xs text-gray-500 font-mono">
                          {detalle.lote?.numero_lote || '-'}
                          {detalle.lote?.fecha_vencimiento && (
                            <div className="text-xs text-gray-400">
                              Vence: {detalle.lote.fecha_vencimiento}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-2 text-sm text-right text-gray-900">{detalle.cantidad}</td>
                        <td className="px-4 py-2 text-sm text-right text-gray-900">{formatearPrecio(detalle.precio_unitario)}</td>
                        <td className="px-4 py-2 text-sm text-right font-medium text-gray-900">{formatearPrecio(detalle.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan="5" className="px-4 py-3 text-right text-sm font-semibold text-gray-900">
                        TOTAL:
                      </td>
                      <td className="px-4 py-3 text-right text-base font-bold text-gray-900">
                        {formatearPrecio(compraDetalle.total_compra)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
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
            <p className="text-sm text-gray-600">
              ¿Estás seguro de que deseas anular la compra{' '}
              <span className="font-semibold">{confirmAnular.numero_compra}</span>?
            </p>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm text-amber-800">
                <strong>Importante:</strong> El inventario NO será revertido por auditoría.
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