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

  // Búsqueda de productos
  const [busquedaProducto, setBusquedaProducto] = useState('');
  const [productosFiltrados, setProductosFiltrados] = useState([]);
  const [mostrarResultados, setMostrarResultados] = useState(false);
  const [buscandoProductos, setBuscandoProductos] = useState(false);

  // Modal de confirmación de pago
  const [modalPago, setModalPago] = useState(false);
  const [pagoRecibido, setPagoRecibido] = useState('');

  // Modal de comprobante
  const [modalComprobante, setModalComprobante] = useState(false);
  const [ventaCompletada, setVentaCompletada] = useState(null);
  const [urlComprobante, setUrlComprobante] = useState(null);

  // Modal de cliente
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
  const pagoInputRef = useRef(null);

  useEffect(() => {
    cargarDatos();
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  useEffect(() => {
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

  useEffect(() => {
    if (modalPago && pagoInputRef.current && metodoPago === 'efectivo') {
      setTimeout(() => {
        pagoInputRef.current.focus();
        pagoInputRef.current.select();
      }, 100);
    }
  }, [modalPago, metodoPago]);

  // Cargar datos iniciales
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

  // Buscar productos en tiempo real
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

  // Agregar producto al carrito
  const agregarAlCarrito = async (producto) => {
    let variantes = [];
    if (producto.tiene_variantes) {
      try {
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

    const itemExistente = carrito.find(item =>
      item.id_producto === producto.id_producto &&
      !item.id_variante
    );

    if (itemExistente) {
      const stockDisponible = producto.stock_actual;
      if (itemExistente.cantidad < stockDisponible) {
        actualizarCantidadCarrito(itemExistente.id_temporal, itemExistente.cantidad + 1);
      } else {
        mostrarAlerta('error', 'No hay más stock disponible');
      }
    } else {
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

    setBusquedaProducto('');
    setProductosFiltrados([]);
    setMostrarResultados(false);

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

  // Calcular vuelto
  const calcularVuelto = () => {
    const pago = parseFloat(pagoRecibido) || 0;
    const total = calcularTotal();
    return pago - total;
  };

  // Establecer pago rápido con botones de billetes
  const establecerPagoRapido = (monto) => {
    setPagoRecibido(monto.toFixed(2));
  };

  // Validar si puede completar la venta
  const puedeCompletarVenta = () => {
    const vuelto = calcularVuelto();
    return vuelto >= 0;
  };

  // Abrir modal de pago
  const abrirModalPago = () => {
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

    // Si no es efectivo, procesar directamente
    if (metodoPago !== 'efectivo') {
      procesarVenta();
      return;
    }

    // Si es efectivo, abrir modal de cálculo de vuelto
    setPagoRecibido('');
    setModalPago(true);
  };

  // Procesar venta
  const procesarVenta = async () => {
    try {
      setProcesando(true);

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

      const response = await posService.crearVenta(datosVenta);

      if (response.success) {
        setVentaCompletada(response.data);
        
        try {
          const comprobanteRes = await posService.generarComprobanteBlob(response.data.id_venta);
          if (comprobanteRes.success) {
            setUrlComprobante(comprobanteRes.url);
          }
        } catch (error) {
          console.error('Error al generar comprobante:', error);
        }

        setModalPago(false);
        setModalComprobante(true);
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

  // Seleccionar cliente desde el modal
  const abrirModalCliente = () => {
    setClienteSeleccionadoModal(clienteSeleccionado ? clienteSeleccionado.id_cliente : null);
    setBusquedaCliente('');
    setModalCliente(true);
  };

  const confirmarSeleccionCliente = () => {
    if (clienteSeleccionadoModal === null) {
      setClienteSeleccionado(null);
    } else {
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

  // Guardar nuevo cliente
  const guardarNuevoCliente = async () => {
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
        const clienteCreado = response.data;
        setClientes([...clientes, clienteCreado]);
        setClienteSeleccionado(clienteCreado);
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
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-teal-50 via-white to-cyan-50">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#16C79A] to-[#19456B] rounded-2xl shadow-lg shadow-teal-500/30 mb-4">
            <div className="animate-spin rounded-full h-8 w-8 border-3 border-white border-t-transparent"></div>
          </div>
          <p className="text-sm font-medium text-gray-600">Cargando POS...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-gray-50 via-teal-50/20 to-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200/70 px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#16C79A] to-[#19456B] flex items-center justify-center shadow-lg shadow-teal-500/20">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Punto de Venta</h1>
              <p className="text-sm text-gray-500 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                Cajero: {user?.nombres} {user?.apellidos}
              </p>
            </div>
          </div>
          <button
            onClick={vaciarCarrito}
            disabled={carrito.length === 0}
            className="group inline-flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-red-100 hover:border-red-300 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300 disabled:hover:text-gray-700 transition-all duration-200 shadow-sm hover:shadow"
          >
            <svg className="w-5 h-5 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Limpiar Carrito
          </button>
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
            <div className="relative group">
              <input
                ref={searchInputRef}
                type="text"
                value={busquedaProducto}
                onChange={(e) => setBusquedaProducto(e.target.value)}
                placeholder="Buscar producto por código o nombre..."
                className="w-full px-4 py-3.5 pl-12 border-2 border-gray-300 rounded-xl text-lg focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 shadow-sm group-hover:shadow-md"
              />
              <svg className="w-6 h-6 text-gray-400 group-focus-within:text-[#16C79A] absolute left-3.5 top-4 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {buscandoProductos && (
                <div className="absolute right-3.5 top-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-300 border-t-[#16C79A]"></div>
                </div>
              )}
            </div>

            {/* Resultados de búsqueda */}
            {mostrarResultados && productosFiltrados.length > 0 && (
              <div className="absolute z-20 w-full mt-2 bg-white border border-gray-200/70 rounded-xl shadow-2xl max-h-96 overflow-y-auto">
                {productosFiltrados.map(producto => (
                  <button
                    key={producto.id_producto}
                    onClick={() => agregarAlCarrito(producto)}
                    className="w-full px-4 py-3 text-left hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 border-b border-gray-100 last:border-0 transition-all duration-150 group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900 group-hover:text-[#19456B] transition-colors">{producto.nombre_producto}</p>
                        <p className="text-sm text-gray-500">{producto.codigo_producto}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[#16C79A]">{formatearPrecio(producto.precio_venta)}</p>
                        <p className="text-xs text-gray-500">Stock: <span className="font-medium">{producto.stock_actual}</span></p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {mostrarResultados && productosFiltrados.length === 0 && !buscandoProductos && (
              <div className="absolute z-20 w-full mt-2 bg-white border border-gray-200/70 rounded-xl shadow-xl p-4 text-center">
                <svg className="w-12 h-12 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-gray-500 font-medium">No se encontraron productos</p>
              </div>
            )}
          </div>

          {/* Carrito */}
          <div className="flex-1 max-h-[280px] overflow-y-auto mb-4 bg-white rounded-xl border border-gray-200/70 shadow-sm">
            <div className="sticky top-0 bg-gradient-to-r from-teal-50/50 to-cyan-50/50 border-b border-gray-200/70 px-4 py-3 z-10">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Carrito de Compra
                </h3>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white shadow-sm">
                  {carrito.length} {carrito.length === 1 ? 'item' : 'items'}
                </span>
              </div>
            </div>
            
            {carrito.length === 0 ? (
              <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl mb-4">
                  <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <p className="text-gray-500 text-sm font-medium">El carrito está vacío</p>
                <p className="text-gray-400 text-xs mt-1">Busca y agrega productos para comenzar</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100/50 border-b border-gray-200 sticky top-0">
                    <tr>
                      <th className="px-2 py-2 text-left text-xs font-bold text-gray-700 w-8">#</th>
                      <th className="px-2 py-2 text-left text-xs font-bold text-gray-700">Producto</th>
                      <th className="px-2 py-2 text-center text-xs font-bold text-gray-700 w-28">Cantidad</th>
                      <th className="px-2 py-2 text-right text-xs font-bold text-gray-700 w-24">Precio</th>
                      <th className="px-2 py-2 text-right text-xs font-bold text-gray-700 w-24">Desc.</th>
                      <th className="px-2 py-2 text-right text-xs font-bold text-gray-700 w-24">Subtotal</th>
                      <th className="px-2 py-2 text-center text-xs font-bold text-gray-700 w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {carrito.map((item, index) => (
                      <tr key={item.id_temporal} className="hover:bg-gradient-to-r hover:from-teal-50/30 hover:to-cyan-50/30 transition-colors duration-150">
                        <td className="px-2 py-3 text-gray-600 font-semibold">{index + 1}</td>
                        <td className="px-2 py-3">
                          <div>
                            <p className="font-semibold text-gray-900 text-xs leading-tight">{item.nombre_producto}</p>
                            {item.nombre_variante && (
                              <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                                <span className="w-1 h-1 bg-[#16C79A] rounded-full"></span>
                                {item.nombre_variante}
                              </p>
                            )}
                            {item.tiene_variantes && item.variantes_disponibles.length > 1 && (
                              <select
                                value={item.id_variante || ''}
                                onChange={(e) => cambiarVariante(item.id_temporal, e.target.value)}
                                className="mt-1.5 w-full px-2 py-1 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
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
                        <td className="px-2 py-3">
                          <div className="flex items-center justify-center border-2 border-gray-300 rounded-lg shadow-sm overflow-hidden">
                            <button
                              onClick={() => actualizarCantidadCarrito(item.id_temporal, item.cantidad - 1)}
                              className="px-2 py-1.5 hover:bg-gradient-to-r hover:from-red-50 hover:to-red-100 text-gray-900 font-bold transition-colors"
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
                              className="w-12 text-center text-gray-900 font-semibold border-0 focus:ring-0 text-sm py-1"
                            />
                            <button
                              onClick={() => actualizarCantidadCarrito(item.id_temporal, item.cantidad + 1)}
                              className="px-2 py-1.5 hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-100 text-gray-900 font-bold transition-colors"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="px-2 py-3 text-right font-bold text-gray-900">
                          {formatearPrecio(item.precio_unitario)}
                        </td>
                        <td className="px-2 py-3">
                          <input
                            type="text"
                            value={item.descuento}
                            onChange={(e) => {
                              const valor = e.target.value.replace(/[^0-9.]/g, '');
                              actualizarDescuento(item.id_temporal, valor);
                            }}
                            placeholder="0.00"
                            className="w-full px-2 py-1.5 text-xs text-right border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
                            style={{
                              MozAppearance: 'textfield',
                              WebkitAppearance: 'none',
                              appearance: 'textfield'
                            }}
                          />
                        </td>
                        <td className="px-2 py-3 text-right font-bold text-[#16C79A]">
                          {formatearPrecio((item.cantidad * item.precio_unitario) - item.descuento)}
                        </td>
                        <td className="px-2 py-3 text-center">
                          <button
                            onClick={() => eliminarDelCarrito(item.id_temporal)}
                            className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-all duration-200"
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
          <div className="border-t-2 border-gray-200/70 pt-4">
            <div className="flex items-center gap-2 mb-3">
              <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <h3 className="text-sm font-bold text-gray-900">Productos Rápidos</h3>
              <div className="flex-1 h-px bg-gradient-to-r from-teal-200/50 to-transparent ml-2"></div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-48 overflow-y-auto">
              {productosRapidos.map(producto => (
                <button
                  key={producto.id_producto}
                  onClick={() => agregarAlCarrito(producto)}
                  disabled={producto.stock_actual === 0}
                  className="group bg-white border-2 border-gray-200 rounded-xl p-3 hover:shadow-lg hover:border-[#16C79A]/50 hover:bg-gradient-to-br hover:from-teal-50/30 hover:to-cyan-50/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none disabled:hover:border-gray-200 text-left shadow-sm"
                >
                  <p className="font-semibold text-gray-900 text-sm mb-1 truncate group-hover:text-[#19456B] transition-colors">{producto.nombre_producto}</p>
                  <p className="text-xs text-gray-500 mb-2 font-medium">{producto.codigo_producto}</p>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#16C79A] text-sm">{formatearPrecio(producto.precio_venta)}</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-lg ${
                      producto.stock_actual > 10 
                        ? 'bg-green-100 text-green-700' 
                        : producto.stock_actual > 0 
                        ? 'bg-amber-100 text-amber-700' 
                        : 'bg-red-100 text-red-700'
                    }`}>
                      Stock: {producto.stock_actual}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Cliente y Pago */}
        <div className="w-96 h-2/3 bg-white border-l border-gray-200/70 flex flex-col shadow-sm">
          {/* Cliente */}
          <div className="p-4 border-b border-gray-200/70">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-700 mb-2">
              <svg className="w-4 h-4 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              Cliente
            </label>
            {clienteSeleccionado ? (
              <div className="flex items-center justify-between bg-gradient-to-br from-teal-50 via-cyan-50/50 to-teal-50 rounded-xl p-3 border border-teal-100/50 shadow-sm">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-gray-900 truncate">{clienteSeleccionado.nombre_completo}</p>
                  <p className="text-xs text-gray-600 flex items-center gap-1 mt-0.5">
                    <span className="font-medium">NIT:</span> {clienteSeleccionado.nit || 'C/F'}
                  </p>
                </div>
                <button
                  onClick={() => setClienteSeleccionado(null)}
                  className="ml-2 text-gray-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-all duration-200"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <button
                onClick={abrirModalCliente}
                className="w-full px-4 py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 hover:border-[#16C79A]/50 transition-all duration-200 shadow-sm hover:shadow flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                Seleccionar Cliente
              </button>
            )}
          </div>

          {/* Método de Pago */}
          <div className="p-4 border-b border-gray-200/70">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-700 mb-2">
              <svg className="w-4 h-4 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              Método de Pago
            </label>
            <select
              value={metodoPago}
              onChange={(e) => {
                setMetodoPago(e.target.value);
                setReferenciaPago('');
              }}
              className="w-full px-3 py-2.5 text-sm font-medium border-2 border-gray-300 rounded-xl mb-3 focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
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
                className="w-full px-3 py-2.5 text-sm border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
              />
            )}
          </div>

          {/* Totales y Botón de Pago */}
          <div className="mt-auto p-4 border-t-2 border-gray-300 bg-gradient-to-br from-gray-50 via-teal-50/20 to-gray-50">
            <div className="space-y-2.5 mb-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 font-medium">Subtotal:</span>
                <span className="font-semibold text-gray-900">{formatearPrecio(calcularSubtotal())}</span>
              </div>
              {calcularDescuentoTotal() > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 font-medium">Descuento:</span>
                  <span className="font-semibold text-red-600">- {formatearPrecio(calcularDescuentoTotal())}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-2xl pt-2 border-t-2 border-gray-300">
                <span className="font-bold text-gray-900">TOTAL:</span>
                <span className="font-bold bg-gradient-to-r from-[#16C79A] to-[#19456B] bg-clip-text text-transparent">
                  {formatearPrecio(calcularTotal())}
                </span>
              </div>
            </div>

            <button
              onClick={abrirModalPago}
              disabled={carrito.length === 0 || procesando}
              className="group w-full px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-300 disabled:to-gray-400 text-white font-bold text-lg rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-lg"
            >
              {procesando ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-3 border-white border-t-transparent mr-2"></div>
                  Procesando...
                </div>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-6 h-6 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Cobrar {formatearPrecio(calcularTotal())}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Confirmación de Pago */}
      {modalPago && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-slideUp">
            <div className="px-6 py-4 border-b border-gray-200/70 bg-gradient-to-r from-teal-50/50 to-cyan-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#16C79A] to-[#19456B] flex items-center justify-center shadow-lg shadow-teal-500/20">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900">Confirmar Pago</h3>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* Total a pagar destacado */}
              <div className="bg-gradient-to-br from-green-50 via-emerald-50/50 to-green-50 rounded-xl p-4 border-2 border-green-200/50 shadow-sm">
                <p className="text-xs font-bold text-green-700 mb-1 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  Total a Pagar
                </p>
                <p className="text-4xl font-black text-green-700">{formatearPrecio(calcularTotal())}</p>
              </div>

              {/* Botones de billetes rápidos */}
              <div>
                <p className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                  <svg className="w-4 h-4 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Pago Rápido
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[50, 100, 200].map(monto => (
                    <button
                      key={monto}
                      onClick={() => establecerPagoRapido(monto)}
                      className="px-3 py-2.5 bg-white border-2 border-gray-300 rounded-xl text-sm font-bold text-gray-700 hover:border-[#16C79A] hover:bg-gradient-to-br hover:from-teal-50 hover:to-cyan-50 hover:text-[#19456B] transition-all shadow-sm hover:shadow"
                    >
                      Q{monto}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input de pago recibido */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Pago Recibido
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-gray-500 font-bold text-lg">Q</span>
                  <input
                    ref={pagoInputRef}
                    type="text"
                    value={pagoRecibido}
                    onChange={(e) => {
                      const valor = e.target.value.replace(/[^0-9.]/g, '');
                      setPagoRecibido(valor);
                    }}
                    placeholder="0.00"
                    className="w-full pl-10 pr-4 py-3 text-xl font-bold border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
                  />
                </div>
              </div>

              {/* Cálculo de vuelto */}
              <div className={`rounded-xl p-4 border-2 shadow-sm transition-all ${
                !pagoRecibido ? 'bg-gray-50 border-gray-200' :
                puedeCompletarVenta() ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300' : 'bg-gradient-to-br from-red-50 to-red-100 border-red-300'
              }`}>
                <p className={`text-xs font-bold mb-1 flex items-center gap-1 ${
                  !pagoRecibido ? 'text-gray-600' :
                  puedeCompletarVenta() ? 'text-green-700' : 'text-red-700'
                }`}>
                  {!pagoRecibido ? (
                    <>
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                      Vuelto a Entregar
                    </>
                  ) : puedeCompletarVenta() ? (
                    <>
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Vuelto a Entregar
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      Monto Insuficiente
                    </>
                  )}
                </p>
                <p className={`text-3xl font-black ${
                  !pagoRecibido ? 'text-gray-400' :
                  puedeCompletarVenta() ? 'text-green-700' : 'text-red-700'
                }`}>
                  {!pagoRecibido ? 'Q0.00' :
                   puedeCompletarVenta() ? formatearPrecio(calcularVuelto()) : 
                   `Falta ${formatearPrecio(Math.abs(calcularVuelto()))}`}
                </p>
              </div>

              {/* Botones de acción */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setModalPago(false);
                    setPagoRecibido('');
                  }}
                  disabled={procesando}
                  className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-xl text-sm font-bold text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all shadow-sm hover:shadow disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={procesarVenta}
                  disabled={!puedeCompletarVenta() || procesando}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-300 disabled:to-gray-400 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-xl hover:scale-105 disabled:cursor-not-allowed disabled:hover:scale-100 text-sm"
                >
                  {procesando ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                      Procesando...
                    </div>
                  ) : (
                    'Completar Pago'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Selección de Cliente */}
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
        <div className="space-y-2">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Buscar cliente
            </label>
            <div className="relative">
              <input
                type="text"
                value={busquedaCliente}
                onChange={(e) => setBusquedaCliente(e.target.value)}
                placeholder="Buscar por nombre o NIT..."
                className="w-full px-4 py-2.5 pl-10 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
              />
              <svg className="w-5 h-5 text-gray-400 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          <div>
            <label className="flex items-center text-sm font-bold text-gray-700 mb-2  justify-between">
              <span>Seleccionar Cliente</span>
              <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-lg">
                {clientesFiltrados.length} disponibles
              </span>
            </label>
            <select
              value={clienteSeleccionadoModal || ''}
              onChange={(e) => setClienteSeleccionadoModal(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full h-48 px-2 py-2 text-gray-900 font-medium border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
              size="8"
            >
              <option value="" className="font-semibold">Consumidor Final (C/F)</option>
              {clientesFiltrados.map(cliente => (
                <option key={cliente.id_cliente} value={cliente.id_cliente} className="py-2">
                  {cliente.nombre_completo} - NIT: {cliente.nit || 'C/F'}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={abrirModalNuevoCliente}
            className="w-full px-4 py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-sm font-bold text-gray-600 hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 hover:border-[#16C79A]/50 transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
            Crear Nuevo Cliente
          </button>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => {
                setModalCliente(false);
                setBusquedaCliente('');
                setClienteSeleccionadoModal(clienteSeleccionado ? clienteSeleccionado.id_cliente : null);
              }}
              className="flex-1 px-4 py-2.5 border-2 border-gray-300 rounded-xl text-sm font-bold text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all shadow-sm hover:shadow"
            >
              Cancelar
            </button>
            <button
              onClick={confirmarSeleccionCliente}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white font-bold rounded-xl hover:shadow-lg hover:shadow-teal-500/30 hover:scale-105 transition-all text-sm"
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
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Nombres <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={nuevoCliente.nombres}
              onChange={(e) => setNuevoCliente({ ...nuevoCliente, nombres: e.target.value })}
              placeholder="Ej: Juan Carlos"
              className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Apellidos <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={nuevoCliente.apellidos}
              onChange={(e) => setNuevoCliente({ ...nuevoCliente, apellidos: e.target.value })}
              placeholder="Ej: Pérez López"
              className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              NIT <span className="text-xs font-normal text-gray-500">(opcional, por defecto C/F)</span>
            </label>
            <input
              type="text"
              value={nuevoCliente.nit}
              onChange={(e) => setNuevoCliente({ ...nuevoCliente, nit: e.target.value })}
              placeholder="Ej: 12345678"
              className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Teléfono <span className="text-xs font-normal text-gray-500">(opcional)</span>
            </label>
            <input
              type="text"
              value={nuevoCliente.telefono}
              onChange={(e) => setNuevoCliente({ ...nuevoCliente, telefono: e.target.value })}
              placeholder="Ej: 12345678"
              className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all shadow-sm"
            />
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => {
                setModalNuevoCliente(false);
                setNuevoCliente({ nombres: '', apellidos: '', nit: '', telefono: '' });
              }}
              disabled={guardandoCliente}
              className="flex-1 px-4 py-2.5 border-2 border-gray-300 rounded-xl text-sm font-bold text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all disabled:opacity-50 shadow-sm hover:shadow"
            >
              Cancelar
            </button>
            <button
              onClick={guardarNuevoCliente}
              disabled={guardandoCliente}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold rounded-xl hover:shadow-lg hover:scale-105 transition-all disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed disabled:hover:scale-100 text-sm"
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

      {/* Modal de Comprobante */}
      {modalComprobante && ventaCompletada && (
        <Modal
          isOpen={true}
          onClose={() => {}}
          title="Venta Completada"
          size="lg"
        >
          <div className="space-y-5">
            <div className="text-center">
              <div className="mx-auto w-16 h-16 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-green-500/20">
                <svg className="w-9 h-9 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-1">¡Venta Registrada!</h3>
              <p className="text-sm text-gray-600 font-medium">Comprobante #{ventaCompletada.numero_venta}</p>
            </div>

            <div className="bg-gradient-to-br from-gray-50 via-teal-50/30 to-gray-50 rounded-xl p-5 border border-gray-200/70 shadow-sm">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-white rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold mb-1 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    Cliente
                  </p>
                  <p className="font-bold text-gray-900">
                    {ventaCompletada.cliente?.nombre_completo || 'CONSUMIDOR FINAL'}
                  </p>
                </div>
                <div className="bg-white rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold mb-1 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                      <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                    </svg>
                    Método de Pago
                  </p>
                  <p className="font-bold text-gray-900 uppercase">{ventaCompletada.metodo_pago}</p>
                </div>
                <div className="bg-white rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold mb-1 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                    </svg>
                    Productos
                  </p>
                  <p className="font-bold text-gray-900">{ventaCompletada.cantidad_items || ventaCompletada.detalles?.length || 0} items</p>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-3 border border-green-200">
                  <p className="text-xs text-green-700 font-semibold mb-1 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    Total
                  </p>
                  <p className="font-black text-xl text-green-700">{formatearPrecio(ventaCompletada.total_venta)}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={descargarComprobante}
                className="group px-4 py-3 border-2 border-gray-300 rounded-xl text-sm font-bold text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 hover:border-gray-400 transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow"
              >
                <svg className="w-5 h-5 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Descargar
              </button>
              <button
                onClick={imprimirComprobante}
                className="group px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:scale-105 text-sm"
              >
                <svg className="w-5 h-5 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Imprimir
              </button>
            </div>

            <button
              onClick={nuevaVenta}
              className="group w-full px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-black text-lg rounded-xl transition-all flex items-center justify-center gap-2 shadow-xl hover:shadow-2xl hover:scale-105"
            >
              <svg className="w-6 h-6 transition-transform group-hover:rotate-90 duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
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