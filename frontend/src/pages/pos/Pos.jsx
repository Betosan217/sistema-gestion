/**
 * Módulo POS (Punto de Venta)
 * Interfaz optimizada para registro rápido de ventas con generación automática de comprobantes
 */

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/common/Alert';
import Modal from '../../components/common/Modal';
import posService from '../../services/posService';
import clientesService from '../../services/clientesService';

const POS = () => {
  const { user } = useAuth();
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(false);
  const [procesando, setProcesando] = useState(false);

  // Datos
  const [clientes, setClientes] = useState([]);
  const [productosRapidos, setProductosRapidos] = useState([]);

  // Carrito
  const [carrito, setCarrito] = useState([]);

  // Formulario de venta
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [referenciaPago, setReferenciaPago] = useState('');
  const [observaciones, setObservaciones] = useState('');

  // Búsqueda de productos (NUEVA LÓGICA)
  const [busquedaProducto, setBusquedaProducto] = useState('');
  const [productosFiltrados, setProductosFiltrados] = useState([]);
  const [mostrarResultados, setMostrarResultados] = useState(false);
  const [buscandoProductos, setBuscandoProductos] = useState(false);

  // Modal de comprobante
  const [modalComprobante, setModalComprobante] = useState(false);
  const [ventaCompletada, setVentaCompletada] = useState(null);
  const [urlComprobante, setUrlComprobante] = useState(null);

  // Modal de cliente (MEJORADO)
  const [modalCliente, setModalCliente] = useState(false);
  const [busquedaCliente, setBusquedaCliente] = useState('');
  const [clienteSeleccionadoModal, setClienteSeleccionadoModal] = useState(null);

  // Modal de nuevo cliente
  const [modalNuevoCliente, setModalNuevoCliente] = useState(false);
  const [nuevoCliente, setNuevoCliente] = useState({
    nombres: '',
    apellidos: '',
    nit: '',
    telefono: ''
  });
  const [guardandoCliente, setGuardandoCliente] = useState(false);

  // Referencias
  const searchInputRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  useEffect(() => {
    cargarDatos();
    // Enfocar búsqueda al cargar
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    // Búsqueda de productos con debounce (NUEVA LÓGICA - búsqueda en tiempo real)
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      if (busquedaProducto.trim().length >= 1) {
        buscarProductosEnTiempoReal(busquedaProducto);
      } else {
        setProductosFiltrados([]);
        setMostrarResultados(false);
      }
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [busquedaProducto]);

  // Cargar datos iniciales (SIN productos, solo clientes y productos rápidos)
  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [clientesRes, rapidosRes] = await Promise.all([
        clientesService.listarTodos(),
        posService.obtenerProductosRapidos()
      ]);

      if (clientesRes.success) setClientes(clientesRes.data);
      if (rapidosRes.success) setProductosRapidos(rapidosRes.data);
    } catch (error) {
      mostrarAlerta('error', 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  // Buscar productos en tiempo real (NUEVA FUNCIÓN)
  const buscarProductosEnTiempoReal = async (termino) => {
    try {
      setBuscandoProductos(true);
      const response = await posService.buscarProductos(termino);
      
      if (response.success) {
        setProductosFiltrados(response.data);
        setMostrarResultados(response.data.length > 0);
      }
    } catch (error) {
      console.error('Error al buscar productos:', error);
      setProductosFiltrados([]);
      setMostrarResultados(false);
    } finally {
      setBuscandoProductos(false);
    }
  };

  // Agregar producto al carrito (MEJORADA - usa función de búsqueda en tiempo real)
  const agregarAlCarrito = async (producto) => {
    // Verificar si tiene variantes
    let variantes = [];
    if (producto.tiene_variantes) {
      try {
        // Necesitamos importar productosService solo para variantes
        const productosService = (await import('../../services/productosService')).default;
        const res = await productosService.listarVariantes(producto.id_producto);
        if (res.success && res.data.length > 0) {
          variantes = res.data.filter(v => v.stock_actual > 0);
          if (variantes.length === 0) {
            mostrarAlerta('error', 'No hay variantes con stock disponible');
            return;
          }
        }
      } catch (error) {
        mostrarAlerta('error', 'Error al cargar variantes');
        return;
      }
    }

    // Verificar si ya está en el carrito
    const itemExistente = carrito.find(item =>
      item.id_producto === producto.id_producto &&
      !item.id_variante
    );

    if (itemExistente) {
      // Incrementar cantidad
      const stockDisponible = producto.stock_actual;
      if (itemExistente.cantidad < stockDisponible) {
        actualizarCantidadCarrito(itemExistente.id_temporal, itemExistente.cantidad + 1);
      } else {
        mostrarAlerta('error', 'No hay más stock disponible');
      }
    } else {
      // Agregar nuevo item
      const nuevoItem = {
        id_temporal: Date.now(),
        id_producto: producto.id_producto,
        nombre_producto: producto.nombre_producto,
        codigo_producto: producto.codigo_producto,
        id_variante: variantes.length === 1 ? variantes[0].id_variante : null,
        nombre_variante: variantes.length === 1 ? variantes[0].nombre_variante : null,
        precio_unitario: variantes.length === 1 ? parseFloat(variantes[0].precio_final) : parseFloat(producto.precio_venta),
        cantidad: 1,
        descuento: 0,
        stock_disponible: variantes.length === 1 ? variantes[0].stock_actual : producto.stock_actual,
        variantes_disponibles: variantes,
        tiene_variantes: producto.tiene_variantes
      };

      setCarrito([...carrito, nuevoItem]);
      mostrarAlerta('success', `${producto.nombre_producto} agregado al carrito`);
    }

    // Limpiar búsqueda
    setBusquedaProducto('');
    setProductosFiltrados([]);
    setMostrarResultados(false);

    // Volver a enfocar búsqueda
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  // Actualizar cantidad en carrito
  const actualizarCantidadCarrito = (idTemporal, nuevaCantidad) => {
    if (nuevaCantidad <= 0) {
      eliminarDelCarrito(idTemporal);
      return;
    }

    setCarrito(carrito.map(item => {
      if (item.id_temporal === idTemporal) {
        if (nuevaCantidad > item.stock_disponible) {
          mostrarAlerta('error', `Stock máximo: ${item.stock_disponible}`);
          return item;
        }
        return { ...item, cantidad: nuevaCantidad };
      }
      return item;
    }));
  };

  // Actualizar precio unitario
  const actualizarPrecio = (idTemporal, nuevoPrecio) => {
    const precio = parseFloat(nuevoPrecio) || 0;
    if (precio < 0) return;

    setCarrito(carrito.map(item =>
      item.id_temporal === idTemporal
        ? { ...item, precio_unitario: precio }
        : item
    ));
  };

  // Actualizar descuento
  const actualizarDescuento = (idTemporal, nuevoDescuento) => {
    const descuento = parseFloat(nuevoDescuento) || 0;
    if (descuento < 0) return;

    setCarrito(carrito.map(item => {
      if (item.id_temporal === idTemporal) {
        const subtotal = item.cantidad * item.precio_unitario;
        if (descuento > subtotal) {
          mostrarAlerta('error', 'El descuento no puede ser mayor al subtotal');
          return item;
        }
        return { ...item, descuento };
      }
      return item;
    }));
  };

  // Cambiar variante
  const cambiarVariante = (idTemporal, idVariante) => {
    setCarrito(carrito.map(item => {
      if (item.id_temporal === idTemporal) {
        const variante = item.variantes_disponibles.find(v => v.id_variante === parseInt(idVariante));
        if (variante) {
          return {
            ...item,
            id_variante: variante.id_variante,
            nombre_variante: variante.nombre_variante,
            precio_unitario: parseFloat(variante.precio_final),
            stock_disponible: variante.stock_actual,
            cantidad: Math.min(item.cantidad, variante.stock_actual)
          };
        }
      }
      return item;
    }));
  };

  // Eliminar del carrito
  const eliminarDelCarrito = (idTemporal) => {
    setCarrito(carrito.filter(item => item.id_temporal !== idTemporal));
  };

  // Vaciar carrito
  const vaciarCarrito = () => {
    setCarrito([]);
    setClienteSeleccionado(null);
    setMetodoPago('efectivo');
    setReferenciaPago('');
    setObservaciones('');
  };

  // Calcular totales
  const calcularSubtotal = () => {
    return carrito.reduce((total, item) => total + (item.cantidad * item.precio_unitario), 0);
  };

  const calcularDescuentoTotal = () => {
    return carrito.reduce((total, item) => total + item.descuento, 0);
  };

  const calcularTotal = () => {
    return calcularSubtotal() - calcularDescuentoTotal();
  };

  // Procesar venta
  const procesarVenta = async () => {
    // Validaciones
    if (carrito.length === 0) {
      mostrarAlerta('error', 'El carrito está vacío');
      return;
    }

    if (metodoPago !== 'efectivo' && !referenciaPago.trim()) {
      mostrarAlerta('error', `Ingrese el número de ${metodoPago === 'tarjeta' ? 'autorización' : 'transacción'}`);
      return;
    }

    // Validar variantes
    const itemsSinVariante = carrito.filter(item => item.tiene_variantes && !item.id_variante);
    if (itemsSinVariante.length > 0) {
      mostrarAlerta('error', 'Seleccione una variante para todos los productos');
      return;
    }

    try {
      setProcesando(true);

      // Preparar datos
      const detalles = carrito.map(item => ({
        id_producto: item.id_producto,
        id_variante: item.id_variante,
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario,
        descuento: item.descuento
      }));

      const datosVenta = {
        id_cliente: clienteSeleccionado?.id_cliente || null,
        metodo_pago: metodoPago,
        referencia_pago: referenciaPago || null,
        observaciones: observaciones || null,
        detalles
      };

      // Crear venta
      const response = await posService.crearVenta(datosVenta);

      if (response.success) {
        setVentaCompletada(response.data);
        
        // Generar comprobante
        try {
          const comprobanteRes = await posService.generarComprobanteBlob(response.data.id_venta);
          if (comprobanteRes.success) {
            setUrlComprobante(comprobanteRes.url);
          }
        } catch (error) {
          console.error('Error al generar comprobante:', error);
        }

        // Mostrar modal de comprobante
        setModalComprobante(true);
        
        // Limpiar carrito
        vaciarCarrito();
        
        mostrarAlerta('success', '¡Venta registrada exitosamente!');
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al procesar la venta');
    } finally {
      setProcesando(false);
    }
  };

  // Descargar comprobante
  const descargarComprobante = async () => {
    if (!ventaCompletada) return;
    
    try {
      await posService.descargarComprobante(ventaCompletada.id_venta);
      mostrarAlerta('success', 'Comprobante descargado');
    } catch (error) {
      mostrarAlerta('error', 'Error al descargar comprobante');
    }
  };

  // Imprimir comprobante
  const imprimirComprobante = async () => {
    if (!ventaCompletada) return;
    
    try {
      await posService.imprimirComprobante(ventaCompletada.id_venta);
      mostrarAlerta('success', 'Comprobante enviado a imprimir');
    } catch (error) {
      mostrarAlerta('error', 'Error al imprimir comprobante');
    }
  };

  // Nueva venta
  const nuevaVenta = () => {
    setModalComprobante(false);
    setVentaCompletada(null);
    if (urlComprobante) {
      window.URL.revokeObjectURL(urlComprobante);
      setUrlComprobante(null);
    }
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  // Mostrar alerta
  const mostrarAlerta = (tipo, mensaje) => {
    setAlert({ type: tipo, message: mensaje });
    setTimeout(() => setAlert(null), 4000);
  };

  // Seleccionar cliente desde el modal (MEJORADA)
  const abrirModalCliente = () => {
    setClienteSeleccionadoModal(clienteSeleccionado ? clienteSeleccionado.id_cliente : null);
    setBusquedaCliente('');
    setModalCliente(true);
  };

  const confirmarSeleccionCliente = () => {
    if (clienteSeleccionadoModal === null) {
      // Consumidor Final
      setClienteSeleccionado(null);
    } else {
      // Buscar cliente en la lista
      const cliente = clientes.find(c => c.id_cliente === clienteSeleccionadoModal);
      if (cliente) {
        setClienteSeleccionado(cliente);
      }
    }
    setModalCliente(false);
    setBusquedaCliente('');
  };

  // Abrir modal de nuevo cliente
  const abrirModalNuevoCliente = () => {
    setNuevoCliente({
      nombres: '',
      apellidos: '',
      nit: '',
      telefono: ''
    });
    setModalNuevoCliente(true);
  };

  // Guardar nuevo cliente (NUEVA FUNCIÓN)
  const guardarNuevoCliente = async () => {
    // Validaciones
    if (!nuevoCliente.nombres.trim() || !nuevoCliente.apellidos.trim()) {
      mostrarAlerta('error', 'Nombres y apellidos son requeridos');
      return;
    }

    try {
      setGuardandoCliente(true);
      
      const datosCliente = {
        nombres: nuevoCliente.nombres.trim(),
        apellidos: nuevoCliente.apellidos.trim(),
        nit: nuevoCliente.nit.trim() || 'CF',
        telefono: nuevoCliente.telefono.trim() || null
      };

      const response = await posService.crearClienteRapido(datosCliente);

      if (response.success) {
        // Agregar a la lista de clientes
        const clienteCreado = response.data;
        setClientes([...clientes, clienteCreado]);
        
        // Seleccionar el cliente recién creado
        setClienteSeleccionado(clienteCreado);
        
        // Cerrar modales
        setModalNuevoCliente(false);
        setModalCliente(false);
        
        mostrarAlerta('success', 'Cliente creado y seleccionado correctamente');
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al crear cliente');
    } finally {
      setGuardandoCliente(false);
    }
  };

  // Filtrar clientes para el dropdown
  const clientesFiltrados = clientes.filter(c =>
    c.nombre_completo.toLowerCase().includes(busquedaCliente.toLowerCase()) ||
    (c.nit && c.nit.toLowerCase().includes(busquedaCliente.toLowerCase()))
  );

  // Formatear precio
  const formatearPrecio = (precio) => {
    return `Q ${parseFloat(precio).toFixed(2)}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Punto de Venta</h1>
            <p className="text-sm text-gray-500">Cajero: {user?.nombres} {user?.apellidos}</p>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={vaciarCarrito}
              disabled={carrito.length === 0}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Limpiar
            </button>
          </div>
        </div>
      </div>

      {/* Alertas */}
      {alert && (
        <div className="px-6 pt-4">
          <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
        </div>
      )}

      {/* Contenido Principal */}
      <div className="flex-1 flex overflow-hidden">
        {/* Columna Izquierda: Búsqueda, Carrito y Productos Rápidos */}
        <div className="flex-1 flex flex-col p-6 overflow-hidden">
          {/* Búsqueda de Productos */}
          <div className="mb-4 relative">
            <div className="relative">
              <input
                ref={searchInputRef}
                type="text"
                value={busquedaProducto}
                onChange={(e) => setBusquedaProducto(e.target.value)}
                placeholder="Buscar producto por código o nombre..."
                className="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg text-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              />
              <svg className="w-6 h-6 text-gray-400 absolute left-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {buscandoProductos && (
                <div className="absolute right-3 top-3.5">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-300 border-t-gray-900"></div>
                </div>
              )}
            </div>

            {/* Resultados de búsqueda */}
            {mostrarResultados && productosFiltrados.length > 0 && (
              <div className="absolute z-20 w-full mt-2 bg-white border border-gray-300 rounded-lg shadow-xl max-h-96 overflow-y-auto">
                {productosFiltrados.map(producto => (
                  <button
                    key={producto.id_producto}
                    onClick={() => agregarAlCarrito(producto)}
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-0 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{producto.nombre_producto}</p>
                        <p className="text-sm text-gray-500">{producto.codigo_producto}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">{formatearPrecio(producto.precio_venta)}</p>
                        <p className="text-xs text-gray-500">Stock: {producto.stock_actual}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {mostrarResultados && productosFiltrados.length === 0 && !buscandoProductos && (
              <div className="absolute z-20 w-full mt-2 bg-white border border-gray-300 rounded-lg shadow-xl p-4 text-center text-gray-500">
                No se encontraron productos
              </div>
            )}
          </div>

          {/* Carrito - Formato Tabla */}
          <div className="flex-1 overflow-y-auto mb-4 bg-white rounded-lg border border-gray-200">
            <div className="sticky top-0 bg-gray-50 border-b border-gray-200 px-4 py-2">
              <h3 className="text-sm font-semibold text-gray-700">Carrito ({carrito.length})</h3>
            </div>
            
            {carrito.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <p className="text-gray-500 text-sm">El carrito está vacío</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100 border-b border-gray-200 sticky top-0">
                    <tr>
                      <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 w-8">#</th>
                      <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700">Producto</th>
                      <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 w-28">Cantidad</th>
                      <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 w-24">Precio</th>
                      <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 w-24">Desc.</th>
                      <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 w-24">Subtotal</th>
                      <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {carrito.map((item, index) => (
                      <tr key={item.id_temporal} className="hover:bg-gray-50">
                        {/* Número */}
                        <td className="px-2 py-3 text-gray-600 font-medium">{index + 1}</td>
                        
                        {/* Producto */}
                        <td className="px-2 py-3">
                          <div>
                            <p className="font-medium text-gray-900 text-xs leading-tight">{item.nombre_producto}</p>
                            {item.nombre_variante && (
                              <p className="text-xs text-gray-500">{item.nombre_variante}</p>
                            )}
                            {/* Selector de variantes si tiene múltiples */}
                            {item.tiene_variantes && item.variantes_disponibles.length > 1 && (
                              <select
                                value={item.id_variante || ''}
                                onChange={(e) => cambiarVariante(item.id_temporal, e.target.value)}
                                className="mt-1 w-full px-1 py-0.5 text-xs border border-gray-300 rounded"
                              >
                                <option value="">Seleccionar variante</option>
                                {item.variantes_disponibles.map(v => (
                                  <option key={v.id_variante} value={v.id_variante}>
                                    {v.nombre_variante} - {formatearPrecio(v.precio_final)}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </td>
                        
                        {/* Cantidad con botones */}
                        <td className="px-2 py-3">
                          <div className="flex items-center justify-center border border-gray-300 rounded">
                            <button
                              onClick={() => actualizarCantidadCarrito(item.id_temporal, item.cantidad - 1)}
                              className="px-2 py-1 hover:bg-gray-500 text-gray-900 font-bold"
                            >
                              −
                            </button>
                            <input
                              type="text"
                              value={item.cantidad}
                              onChange={(e) => {
                                const valor = e.target.value.replace(/[^0-9]/g, '');
                                actualizarCantidadCarrito(item.id_temporal, parseInt(valor) || 0);
                              }}
                              className="w-12 text-center text-black border-0 focus:ring-0 text-sm py-1"
                            />
                            <button
                              onClick={() => actualizarCantidadCarrito(item.id_temporal, item.cantidad + 1)}
                              className="px-2 py-1 hover:bg-gray-500 text-gray-900 font-bold"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        
                        {/* Precio */}
                        <td className="px-2 py-3 text-right font-medium text-gray-900">
                          {formatearPrecio(item.precio_unitario)}
                        </td>
                        
                        {/* Descuento */}
                        <td className="px-2 py-3">
                          <input
                            type="text"
                            value={item.descuento}
                            onChange={(e) => {
                              const valor = e.target.value.replace(/[^0-9.]/g, '');
                              actualizarDescuento(item.id_temporal, valor);
                            }}
                            placeholder="0.00"
                            className="w-full px-2 py-1 text-xs text-right border border-gray-300 rounded"
                            style={{
                              MozAppearance: 'textfield',
                              WebkitAppearance: 'none',
                              appearance: 'textfield'
                            }}
                          />
                        </td>
                        
                        {/* Subtotal */}
                        <td className="px-2 py-3 text-right font-semibold text-gray-900">
                          {formatearPrecio((item.cantidad * item.precio_unitario) - item.descuento)}
                        </td>
                        
                        {/* Acciones */}
                        <td className="px-2 py-3 text-center">
                          <button
                            onClick={() => eliminarDelCarrito(item.id_temporal)}
                            className="text-red-600 hover:text-red-800 p-1"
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
                </table>
              </div>
            )}
          </div>

          {/* Productos Rápidos */}
          <div className="border-t border-gray-200 pt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Productos Rápidos</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-48 overflow-y-auto">
              {productosRapidos.map(producto => (
                <button
                  key={producto.id_producto}
                  onClick={() => agregarAlCarrito(producto)}
                  disabled={producto.stock_actual === 0}
                  className="bg-white border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow disabled:opacity-50 disabled:cursor-not-allowed text-left"
                >
                  <p className="font-medium text-gray-900 text-sm mb-1 truncate">{producto.nombre_producto}</p>
                  <p className="text-xs text-gray-500 mb-2">{producto.codigo_producto}</p>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900 text-sm">{formatearPrecio(producto.precio_venta)}</span>
                    <span className="text-xs text-gray-500">Stock: {producto.stock_actual}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Cliente y Pago */}
        <div className="w-96 bg-white border-l border-gray-200 flex flex-col">
          {/* Cliente */}
          <div className="p-4 border-b border-gray-200">
            <label className="block text-xs font-medium text-gray-700 mb-2">Cliente</label>
            {clienteSeleccionado ? (
              <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                <div className="flex-1">
                  <p className="font-medium text-sm text-gray-900">{clienteSeleccionado.nombre_completo}</p>
                  <p className="text-xs text-gray-500">NIT: {clienteSeleccionado.nit || 'C/F'}</p>
                </div>
                <button
                  onClick={() => setClienteSeleccionado(null)}
                  className="text-red-600 hover:text-red-800"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <button
                onClick={abrirModalCliente}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                + Seleccionar Cliente
              </button>
            )}
          </div>

          {/* Método de Pago */}
          <div className="p-4 border-b border-gray-200">
            <label className="block text-xs font-medium text-gray-700 mb-2">Método de Pago</label>
            <select
              value={metodoPago}
              onChange={(e) => {
                setMetodoPago(e.target.value);
                setReferenciaPago('');
              }}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg mb-2"
            >
              <option value="efectivo">Efectivo</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="transferencia">Transferencia</option>
            </select>

            {metodoPago !== 'efectivo' && (
              <input
                type="text"
                value={referenciaPago}
                onChange={(e) => setReferenciaPago(e.target.value)}
                placeholder={metodoPago === 'tarjeta' ? 'Número de autorización' : 'Número de transacción'}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
              />
            )}
          </div>

          {/* Totales y Botón de Pago */}
          <div className="mt-auto p-4 border-t-2 border-gray-300 bg-gray-50">
            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium text-gray-900">{formatearPrecio(calcularSubtotal())}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Descuento:</span>
                <span className="font-medium text-red-600">- {formatearPrecio(calcularDescuentoTotal())}</span>
              </div>
              <div className="flex items-center justify-between text-xl pt-2 border-t border-gray-300">
                <span className="font-bold text-gray-900">TOTAL:</span>
                <span className="font-bold text-gray-900">{formatearPrecio(calcularTotal())}</span>
              </div>
            </div>

            <button
              onClick={procesarVenta}
              disabled={carrito.length === 0 || procesando}
              className="w-full px-6 py-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold text-lg rounded-lg shadow-lg transition-colors disabled:cursor-not-allowed"
            >
              {procesando ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent mr-2"></div>
                  Procesando...
                </div>
              ) : (
                <>
                  <svg className="w-6 h-6 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Cobrar {formatearPrecio(calcularTotal())}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Selección de Cliente - MEJORADO */}
      <Modal
        isOpen={modalCliente}
        onClose={() => {
          setModalCliente(false);
          setBusquedaCliente('');
          setClienteSeleccionadoModal(clienteSeleccionado ? clienteSeleccionado.id_cliente : null);
        }}
        title="Seleccionar Cliente"
        size="md"
      >
        <div className="space-y-4">
          {/* Búsqueda */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Buscar cliente
            </label>
            <input
              type="text"
              value={busquedaCliente}
              onChange={(e) => setBusquedaCliente(e.target.value)}
              placeholder="Buscar por nombre o NIT..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            />
          </div>

          {/* Dropdown de Clientes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cliente *
            </label>
            <select
              value={clienteSeleccionadoModal || ''}
              onChange={(e) => setClienteSeleccionadoModal(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full px-4 text-black py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              size="8"
            >
              <option value="">Consumidor Final (C/F)</option>
              {clientesFiltrados.map(cliente => (
                <option key={cliente.id_cliente} value={cliente.id_cliente}>
                  {cliente.nombre_completo} - NIT: {cliente.nit || 'C/F'}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              {clientesFiltrados.length} cliente(s) disponible(s)
            </p>
          </div>

          {/* Botón Nuevo Cliente */}
          <button
            onClick={abrirModalNuevoCliente}
            className="w-full px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:bg-gray-50 transition-colors flex items-center justify-center"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nuevo Cliente
          </button>

          {/* Botones de Acción */}
          <div className="flex space-x-3 pt-4">
            <button
              onClick={() => {
                setModalCliente(false);
                setBusquedaCliente('');
                setClienteSeleccionadoModal(clienteSeleccionado ? clienteSeleccionado.id_cliente : null);
              }}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={confirmarSeleccionCliente}
              className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
            >
              Seleccionar
            </button>
          </div>
        </div>
      </Modal>
      
      {/* Modal de Nuevo Cliente */}
      <Modal
        isOpen={modalNuevoCliente}
        onClose={() => {
          setModalNuevoCliente(false);
          setNuevoCliente({ nombres: '', apellidos: '', nit: '', telefono: '' });
        }}
        title="Nuevo Cliente Rápido"
        size="sm"
      >
        <div className="space-y-4">
          {/* Nombres */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombres *
            </label>
            <input
              type="text"
              value={nuevoCliente.nombres}
              onChange={(e) => setNuevoCliente({ ...nuevoCliente, nombres: e.target.value })}
              placeholder="Ej: Juan Carlos"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            />
          </div>

          {/* Apellidos */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Apellidos *
            </label>
            <input
              type="text"
              value={nuevoCliente.apellidos}
              onChange={(e) => setNuevoCliente({ ...nuevoCliente, apellidos: e.target.value })}
              placeholder="Ej: Pérez López"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            />
          </div>

          {/* NIT */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              NIT <span className="text-gray-500 text-xs">(opcional)</span>
            </label>
            <input
              type="text"
              value={nuevoCliente.nit}
              onChange={(e) => setNuevoCliente({ ...nuevoCliente, nit: e.target.value })}
              placeholder="Ej: 12345678 (dejar vacío para C/F)"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            />
          </div>

          {/* Teléfono */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Teléfono <span className="text-gray-500 text-xs">(opcional)</span>
            </label>
            <input
              type="text"
              value={nuevoCliente.telefono}
              onChange={(e) => setNuevoCliente({ ...nuevoCliente, telefono: e.target.value })}
              placeholder="Ej: 12345678"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            />
          </div>

          {/* Botones */}
          <div className="flex space-x-3 pt-4">
            <button
              onClick={() => {
                setModalNuevoCliente(false);
                setNuevoCliente({ nombres: '', apellidos: '', nit: '', telefono: '' });
              }}
              disabled={guardandoCliente}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={guardarNuevoCliente}
              disabled={guardandoCliente}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {guardandoCliente ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                  Guardando...
                </div>
              ) : (
                'Guardar y Usar'
              )}
            </button>
          </div>
        </div>
      </Modal>


      {/* Modal de Comprobante - MEJORADO Y MINIMALISTA */}
      {modalComprobante && ventaCompletada && (
        <Modal
          isOpen={true}
          onClose={() => {}}
          title="Venta Completada"
          size="lg"
        >
          <div className="space-y-4">
            {/* Icono de éxito compacto */}
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                <svg className="w-7 h-7 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">¡Venta Registrada!</h3>
              <p className="text-sm text-gray-600">Comprobante #{ventaCompletada.numero_venta}</p>
            </div>

            {/* Resumen compacto */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-600">Cliente:</p>
                  <p className="font-medium text-gray-900">
                    {ventaCompletada.cliente?.nombre_completo || 'CONSUMIDOR FINAL'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Método de Pago:</p>
                  <p className="font-medium text-gray-900">{ventaCompletada.metodo_pago.toUpperCase()}</p>
                </div>
                <div>
                  <p className="text-gray-600">Productos:</p>
                  <p className="font-medium text-gray-900">{ventaCompletada.cantidad_items || ventaCompletada.detalles?.length || 0} items</p>
                </div>
                <div>
                  <p className="text-gray-600">Total:</p>
                  <p className="font-bold text-lg text-green-600">{formatearPrecio(ventaCompletada.total_venta)}</p>
                </div>
              </div>
            </div>

            

            {/* Botones de Acción compactos */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={descargarComprobante}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 font-medium hover:bg-gray-50 transition-colors flex items-center justify-center"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Descargar
              </button>
              <button
                onClick={imprimirComprobante}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Imprimir
              </button>
            </div>

            {/* Botón Nueva Venta destacado */}
            <button
              onClick={nuevaVenta}
              className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-colors flex items-center justify-center"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Nueva Venta
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default POS;