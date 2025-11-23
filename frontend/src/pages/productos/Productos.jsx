/**
 * Módulo de Productos
 * CRUD completo con gestión de variantes y lotes
 */

import { useState, useEffect } from 'react';
import Table from '../../components/common/Table';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import productosService from '../../services/productosService';
import categoriasService from '../../services/categoriasService';

const Productos = () => {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [productoActual, setProductoActual] = useState(null);
  const [buscar, setBuscar] = useState('');
  const [alert, setAlert] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Estados para filtros
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroBajoStock, setFiltroBajoStock] = useState(false);

  // Paginación
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total: 0,
    pages: 1
  });

  // Formulario de producto
  const [formData, setFormData] = useState({
    nombre_producto: '',
    descripcion: '',
    id_categoria: '',
    precio_compra: '',
    precio_venta: '',
    stock_minimo: '0',
    tiene_variantes: false,
    requiere_lote: false,
    requiere_vencimiento: false
  });

  // Estados para modales de variantes y lotes
  const [modalVariantes, setModalVariantes] = useState(false);
  const [modalLotes, setModalLotes] = useState(false);
  const [productoVariantes, setProductoVariantes] = useState(null);
  const [productoLotes, setProductoLotes] = useState(null);
  const [variantes, setVariantes] = useState([]);
  const [lotes, setLotes] = useState([]);
  const [loadingVariantes, setLoadingVariantes] = useState(false);
  const [loadingLotes, setLoadingLotes] = useState(false);

  // Formularios de variantes y lotes
  const [formVariante, setFormVariante] = useState({
    nombre_variante: '',
    precio_adicional: '0'
  });
  const [formLote, setFormLote] = useState({
    id_variante: '',
    fecha_fabricacion: '',
    fecha_vencimiento: '',
    cantidad_inicial: ''
  });

  // Estados para edición de variantes/lotes
  const [editandoVariante, setEditandoVariante] = useState(null);
  const [editandoLote, setEditandoLote] = useState(null);

  const [errors, setErrors] = useState({});

  useEffect(() => {
    cargarCategorias();
  }, []);

  useEffect(() => {
    cargarProductos();
  }, [pagination.page, buscar, filtroCategoria, filtroBajoStock]);

  // Cargar categorías
  const cargarCategorias = async () => {
    try {
      const response = await categoriasService.listarTodas();
      if (response.success) {
        setCategorias(response.data);
      }
    } catch (error) {
      console.error('Error al cargar categorías:', error);
    }
  };

  // Cargar productos
  const cargarProductos = async () => {
    try {
      setLoading(true);
      const filtros = {
        buscar,
        id_categoria: filtroCategoria || undefined,
        bajo_stock: filtroBajoStock ? 'true' : undefined
      };
      
      const response = await productosService.listar(pagination.page, pagination.per_page, filtros);
      
      if (response.success) {
        setProductos(response.data);
        setPagination(response.pagination);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar productos');
    } finally {
      setLoading(false);
    }
  };

  // Mostrar alerta
  const mostrarAlerta = (tipo, mensaje) => {
    setAlert({ type: tipo, message: mensaje });
    setTimeout(() => setAlert(null), 5000);
  };

  // Abrir modal para crear
  const handleNuevo = () => {
    setModoEdicion(false);
    setProductoActual(null);
    setFormData({
      nombre_producto: '',
      descripcion: '',
      id_categoria: '',
      precio_compra: '',
      precio_venta: '',
      stock_minimo: '0',
      tiene_variantes: false,
      requiere_lote: false,
      requiere_vencimiento: false
    });
    setErrors({});
    setModalOpen(true);
  };

  // Abrir modal para editar
  const handleEditar = (producto) => {
    setModoEdicion(true);
    setProductoActual(producto);
    setFormData({
      nombre_producto: producto.nombre_producto,
      descripcion: producto.descripcion || '',
      id_categoria: producto.categoria?.id_categoria || '',
      precio_compra: producto.precio_compra,
      precio_venta: producto.precio_venta,
      stock_minimo: producto.stock_minimo,
      tiene_variantes: producto.tiene_variantes,
      requiere_lote: producto.requiere_lote,
      requiere_vencimiento: producto.requiere_vencimiento
    });
    setErrors({});
    setModalOpen(true);
  };

  // Manejar cambios en el formulario
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  // Validar formulario
  const validarFormulario = () => {
    const newErrors = {};

    if (!formData.nombre_producto.trim()) {
      newErrors.nombre_producto = 'El nombre es requerido';
    }

    if (!formData.id_categoria) {
      newErrors.id_categoria = 'La categoría es requerida';
    }

    if (!formData.precio_compra || parseFloat(formData.precio_compra) < 0) {
      newErrors.precio_compra = 'Precio de compra inválido';
    }

    if (!formData.precio_venta || parseFloat(formData.precio_venta) < 0) {
      newErrors.precio_venta = 'Precio de venta inválido';
    }

    if (parseFloat(formData.precio_venta) < parseFloat(formData.precio_compra)) {
      newErrors.precio_venta = 'El precio de venta no puede ser menor al de compra';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Guardar (crear o actualizar)
  const handleGuardar = async () => {
    if (!validarFormulario()) return;

    try {
      setGuardando(true);

      const datosEnviar = {
        ...formData,
        precio_compra: parseFloat(formData.precio_compra),
        precio_venta: parseFloat(formData.precio_venta),
        stock_minimo: parseInt(formData.stock_minimo)
      };

      if (modoEdicion) {
        await productosService.actualizar(productoActual.id_producto, datosEnviar);
        mostrarAlerta('success', 'Producto actualizado correctamente');
      } else {
        await productosService.crear(datosEnviar);
        mostrarAlerta('success', 'Producto creado correctamente');
      }

      setModalOpen(false);
      cargarProductos();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al guardar producto');
    } finally {
      setGuardando(false);
    }
  };

  // Confirmar eliminación
  const handleEliminar = (producto) => {
    setConfirmDelete(producto);
  };

  // Ejecutar eliminación
  const confirmarEliminacion = async () => {
    try {
      await productosService.eliminar(confirmDelete.id_producto);
      mostrarAlerta('success', 'Producto eliminado correctamente');
      setConfirmDelete(null);
      cargarProductos();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al eliminar producto');
    }
  };

  // Búsqueda
  const handleBuscar = (e) => {
    setBuscar(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  // ============================================
  // GESTIÓN DE VARIANTES
  // ============================================

  const abrirModalVariantes = async (producto) => {
    if (!producto.tiene_variantes) {
      mostrarAlerta('warning', 'Este producto no maneja variantes');
      return;
    }

    setProductoVariantes(producto);
    setModalVariantes(true);
    await cargarVariantes(producto.id_producto);
  };

  const cargarVariantes = async (idProducto) => {
    try {
      setLoadingVariantes(true);
      const response = await productosService.listarVariantes(idProducto);
      if (response.success) {
        setVariantes(response.data);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar variantes');
    } finally {
      setLoadingVariantes(false);
    }
  };

  const handleCrearVariante = async () => {
    if (!formVariante.nombre_variante.trim()) {
      mostrarAlerta('error', 'El nombre de la variante es requerido');
      return;
    }

    try {
      const datos = {
        nombre_variante: formVariante.nombre_variante,
        precio_adicional: parseFloat(formVariante.precio_adicional) || 0
      };

      if (editandoVariante) {
        await productosService.actualizarVariante(editandoVariante.id_variante, datos);
        mostrarAlerta('success', 'Variante actualizada correctamente');
      } else {
        await productosService.crearVariante(productoVariantes.id_producto, datos);
        mostrarAlerta('success', 'Variante creada correctamente');
      }

      setFormVariante({ nombre_variante: '', precio_adicional: '0' });
      setEditandoVariante(null);
      cargarVariantes(productoVariantes.id_producto);
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al guardar variante');
    }
  };

  const handleEditarVariante = (variante) => {
    setEditandoVariante(variante);
    setFormVariante({
      nombre_variante: variante.nombre_variante,
      precio_adicional: variante.precio_adicional
    });
  };

  const handleEliminarVariante = async (idVariante) => {
    if (!confirm('¿Estás seguro de eliminar esta variante?')) return;

    try {
      await productosService.eliminarVariante(idVariante);
      mostrarAlerta('success', 'Variante eliminada correctamente');
      cargarVariantes(productoVariantes.id_producto);
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al eliminar variante');
    }
  };

  // ============================================
  // GESTIÓN DE LOTES
  // ============================================

  const abrirModalLotes = async (producto) => {
    if (!producto.requiere_lote) {
      mostrarAlerta('warning', 'Este producto no maneja lotes');
      return;
    }

    setProductoLotes(producto);
    setModalLotes(true);
    await cargarLotes(producto.id_producto);
    
    if (producto.tiene_variantes) {
      await cargarVariantes(producto.id_producto);
    }
  };

  const cargarLotes = async (idProducto) => {
    try {
      setLoadingLotes(true);
      const response = await productosService.listarLotes(idProducto);
      if (response.success) {
        setLotes(response.data);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar lotes');
    } finally {
      setLoadingLotes(false);
    }
  };

  const handleCrearLote = async () => {
    if (!formLote.cantidad_inicial || parseInt(formLote.cantidad_inicial) <= 0) {
      mostrarAlerta('error', 'La cantidad debe ser mayor a 0');
      return;
    }

    if (productoLotes.requiere_vencimiento && !formLote.fecha_vencimiento) {
      mostrarAlerta('error', 'La fecha de vencimiento es requerida');
      return;
    }

    if (productoLotes.tiene_variantes && !formLote.id_variante) {
      mostrarAlerta('error', 'Debe seleccionar una variante');
      return;
    }

    try {
      const datos = {
        cantidad_inicial: parseInt(formLote.cantidad_inicial),
        fecha_fabricacion: formLote.fecha_fabricacion || undefined,
        fecha_vencimiento: formLote.fecha_vencimiento || undefined,
        id_variante: formLote.id_variante || undefined
      };

      if (editandoLote) {
        await productosService.actualizarLote(editandoLote.id_lote, {
          fecha_fabricacion: datos.fecha_fabricacion,
          fecha_vencimiento: datos.fecha_vencimiento
        });
        mostrarAlerta('success', 'Lote actualizado correctamente');
      } else {
        await productosService.crearLote(productoLotes.id_producto, datos);
        mostrarAlerta('success', 'Lote creado correctamente');
      }

      setFormLote({
        id_variante: '',
        fecha_fabricacion: '',
        fecha_vencimiento: '',
        cantidad_inicial: ''
      });
      setEditandoLote(null);
      cargarLotes(productoLotes.id_producto);
      cargarProductos();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al guardar lote');
    }
  };

  const handleEditarLote = (lote) => {
    setEditandoLote(lote);
    setFormLote({
      id_variante: lote.id_variante || '',
      fecha_fabricacion: lote.fecha_fabricacion || '',
      fecha_vencimiento: lote.fecha_vencimiento || '',
      cantidad_inicial: lote.cantidad_inicial
    });
  };

  // Formatear precios
  const formatearPrecio = (precio) => {
    return `Q ${parseFloat(precio).toFixed(2)}`;
  };

  // Columnas de la tabla
  const columns = [
    { key: 'codigo_producto', label: 'Código' },
    { key: 'nombre_producto', label: 'Nombre' },
    { 
      key: 'categoria', 
      label: 'Categoría',
      render: (row) => row.categoria?.nombre_categoria || '-'
    },
    { 
      key: 'precio_venta', 
      label: 'Precio Venta',
      render: (row) => formatearPrecio(row.precio_venta)
    },
    { 
      key: 'stock_actual', 
      label: 'Stock',
      render: (row) => (
        <span className={`font-semibold ${row.bajo_stock ? 'text-red-600' : 'text-gray-900'}`}>
          {row.stock_actual}
        </span>
      )
    },
    {
      key: 'tiene_variantes',
      label: 'Variantes',
      render: (row) => row.tiene_variantes ? (
        <button
          onClick={() => abrirModalVariantes(row)}
          className="text-[#16C79A] hover:text-[#19456B] text-sm font-medium underline transition-colors"
        >
          Ver
        </button>
      ) : '-'
    },
    {
      key: 'requiere_lote',
      label: 'Lotes',
      render: (row) => row.requiere_lote ? (
        <button
          onClick={() => abrirModalLotes(row)}
          className="text-[#16C79A] hover:text-[#19456B] text-sm font-medium underline transition-colors"
        >
          Ver
        </button>
      ) : '-'
    },
    {
      key: 'activo',
      label: 'Estado',
      render: (row) => (
        <span className={`inline-flex px-2.5 py-1 text-xs font-medium rounded-lg ${
          row.activo 
            ? 'bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 border border-green-100' 
            : 'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-600 border border-gray-200'
        }`}>
          {row.activo ? 'Activo' : 'Inactivo'}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-white via-teal-50/30 to-white border-b border-gray-200/70 -mx-6 -mt-6 px-6 py-5 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#16C79A] to-[#19456B] flex items-center justify-center shadow-lg shadow-teal-500/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Productos</h1>
                <p className="text-sm text-gray-500 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                  Gestiona el inventario de productos
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={handleNuevo}
            className="group inline-flex items-center gap-2 px-5 py-2.5 border border-transparent rounded-xl shadow-lg text-sm font-semibold text-white bg-gradient-to-r from-[#16C79A] to-[#19456B] hover:shadow-xl hover:shadow-teal-500/30 hover:scale-105 transition-all duration-200"
          >
            <svg className="w-5 h-5 transition-transform group-hover:rotate-90 duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nuevo Producto
          </button>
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
      <div className="bg-white border border-gray-200/70 rounded-xl shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          <h3 className="text-sm font-semibold text-gray-900">Filtros de búsqueda</h3>
          <div className="flex-1 h-px bg-gradient-to-r from-teal-200/50 to-transparent ml-2"></div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Buscador */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400 group-focus-within:text-[#16C79A] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Buscar por nombre o código..."
              value={buscar}
              onChange={handleBuscar}
              className="block w-full pl-10 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
            />
          </div>

          {/* Filtro Categoría */}
          <select
            value={filtroCategoria}
            onChange={(e) => {
              setFiltroCategoria(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="block w-full px-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
          >
            <option value="">Todas las categorías</option>
            {categorias.map(cat => (
              <option key={cat.id_categoria} value={cat.id_categoria}>
                {cat.nombre_categoria}
              </option>
            ))}
          </select>

          {/* Filtro Stock Bajo */}
          <label className="flex items-center space-x-2 cursor-pointer group px-3 py-2.5 border border-gray-300 rounded-xl hover:bg-gradient-to-r hover:from-teal-50/50 hover:to-cyan-50/50 transition-all duration-200">
            <input
              type="checkbox"
              checked={filtroBajoStock}
              onChange={(e) => {
                setFiltroBajoStock(e.target.checked);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="rounded border-gray-300 text-[#16C79A] focus:ring-[#16C79A]/20 transition-all"
            />
            <span className="text-sm text-gray-700 font-medium group-hover:text-[#19456B] transition-colors">
              Solo productos con stock bajo
            </span>
          </label>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white border border-gray-200/70 rounded-xl overflow-hidden shadow-sm">
        <Table
          columns={columns}
          data={productos}
          loading={loading}
          onEdit={handleEditar}
          onDelete={handleEliminar}
        />

        {/* Paginación */}
        {!loading && productos.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200/70 bg-gradient-to-r from-gray-50/50 via-teal-50/20 to-gray-50/50">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Mostrando <span className="font-semibold text-gray-900">{productos.length}</span> de{' '}
                <span className="font-semibold text-gray-900">{pagination.total}</span> productos
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page === 1}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 hover:border-[#16C79A]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white transition-all duration-200"
                >
                  Anterior
                </button>
                <div className="px-4 py-2 text-sm">
                  <span className="text-gray-600">Página</span>{' '}
                  <span className="font-semibold text-[#19456B]">{pagination.page}</span>{' '}
                  <span className="text-gray-600">de</span>{' '}
                  <span className="font-semibold text-[#19456B]">{pagination.pages}</span>
                </div>
                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page >= pagination.pages}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 hover:border-[#16C79A]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white transition-all duration-200"
                >
                  Siguiente
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Crear/Editar Producto */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modoEdicion ? 'Editar Producto' : 'Nuevo Producto'}
        size="lg"
      >
        <div className="space-y-2">
          {/* Nombre */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Nombre del Producto <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nombre_producto"
              value={formData.nombre_producto}
              onChange={handleChange}
              className={`w-full px-4 py-2 text-sm border rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 ${
                errors.nombre_producto ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ej: Coca Cola 600ml"
            />
            {errors.nombre_producto && (
              <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.nombre_producto}
              </p>
            )}
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Descripción
            </label>
            <textarea
              name="descripcion"
              value={formData.descripcion}
              onChange={handleChange}
              rows="2"
              className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
              placeholder="Descripción opcional..."
            />
          </div>

          {/* Categoría */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Categoría <span className="text-red-500">*</span>
            </label>
            <select
              name="id_categoria"
              value={formData.id_categoria}
              onChange={handleChange}
              className={`w-full px-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 ${
                errors.id_categoria ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              <option value="">Seleccione una categoría</option>
              {categorias.map(cat => (
                <option key={cat.id_categoria} value={cat.id_categoria}>
                  {cat.nombre_categoria}
                </option>
              ))}
            </select>
            {errors.id_categoria && (
              <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.id_categoria}
              </p>
            )}
          </div>

          {/* Precios y Stock */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Precio Compra <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 text-sm">Q</span>
                <input
                  type="number"
                  name="precio_compra"
                  value={formData.precio_compra}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className={`w-full pl-8 pr-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 ${
                    errors.precio_compra ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="0.00"
                />
              </div>
              {errors.precio_compra && (
                <p className="mt-1.5 text-xs text-red-600">{errors.precio_compra}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Precio Venta <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 text-sm">Q</span>
                <input
                  type="number"
                  name="precio_venta"
                  value={formData.precio_venta}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className={`w-full pl-8 pr-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 ${
                    errors.precio_venta ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="0.00"
                />
              </div>
              {errors.precio_venta && (
                <p className="mt-1.5 text-xs text-red-600">{errors.precio_venta}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Stock Mínimo
              </label>
              <input
                type="number"
                name="stock_minimo"
                value={formData.stock_minimo}
                onChange={handleChange}
                min="0"
                className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
                placeholder="0"
              />
            </div>
          </div>

          {/* Checkboxes de configuración */}
          <div className="space-y-2 border-t border-gray-200 pt-2 mt-2">
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <h4 className="text-sm font-semibold text-gray-900">Configuración adicional</h4>
              <div className="flex-1 h-px bg-gradient-to-r from-teal-200/50 to-transparent ml-2"></div>
            </div>
            
            <label className="flex items-center gap-3 cursor-pointer group p-2 rounded-xl hover:bg-gradient-to-r hover:from-teal-50/50 hover:to-cyan-50/50 transition-all duration-200">
              <input
                type="checkbox"
                name="tiene_variantes"
                checked={formData.tiene_variantes}
                onChange={handleChange}
                className="rounded border-gray-300 text-[#16C79A] focus:ring-[#16C79A]/20 transition-all w-4 h-4"
              />
              <div className="flex-1">
                <span className="text-sm font-medium text-gray-700 group-hover:text-[#19456B] transition-colors block">
                  Producto con variantes
                </span>
                <span className="text-xs text-gray-500">Tallas, colores, sabores, etc.</span>
              </div>
            </label>
            
            <label className="flex items-center gap-3 cursor-pointer group p-2 rounded-xl hover:bg-gradient-to-r hover:from-teal-50/50 hover:to-cyan-50/50 transition-all duration-200">
              <input
                type="checkbox"
                name="requiere_lote"
                checked={formData.requiere_lote}
                onChange={handleChange}
                className="rounded border-gray-300 text-[#16C79A] focus:ring-[#16C79A]/20 transition-all w-4 h-4"
              />
              <div className="flex-1">
                <span className="text-sm font-medium text-gray-700 group-hover:text-[#19456B] transition-colors block">
                  Requiere control de lotes
                </span>
                <span className="text-xs text-gray-500">Para productos con número de lote</span>
              </div>
            </label>
            
            <label className="flex items-center gap-3 cursor-pointer group p-2 rounded-xl hover:bg-gradient-to-r hover:from-teal-50/50 hover:to-cyan-50/50 transition-all duration-200">
              <input
                type="checkbox"
                name="requiere_vencimiento"
                checked={formData.requiere_vencimiento}
                onChange={handleChange}
                disabled={!formData.requiere_lote}
                className="rounded border-gray-300 text-[#16C79A] focus:ring-[#16C79A]/20 transition-all w-4 h-4 disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <div className="flex-1">
                <span className={`text-sm font-medium group-hover:text-[#19456B] transition-colors block ${!formData.requiere_lote ? 'text-gray-400' : 'text-gray-700'}`}>
                  Requiere fecha de vencimiento
                </span>
                <span className="text-xs text-gray-500">Para productos perecederos</span>
              </div>
            </label>
          </div>

          {/* Botones */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 mt-6">
            <button
              onClick={() => setModalOpen(false)}
              className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all duration-200"
            >
              Cancelar
            </button>
            <button
              onClick={handleGuardar}
              disabled={guardando}
              className="px-5 py-2.5 border border-transparent rounded-xl shadow-lg text-sm font-semibold text-white bg-gradient-to-r from-[#16C79A] to-[#19456B] hover:shadow-xl hover:shadow-teal-500/30 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-200"
            >
              {guardando ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Guardando...
                </span>
              ) : (
                modoEdicion ? 'Actualizar Producto' : 'Crear Producto'
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal de Confirmación de Eliminación */}
      {confirmDelete && (
        <Modal
          isOpen={true}
          onClose={() => setConfirmDelete(null)}
          title="Confirmar Eliminación"
          size="sm"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-red-100 to-red-50 flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-600">
                  ¿Estás seguro de que deseas eliminar el producto{' '}
                  <span className="font-semibold text-gray-900">{confirmDelete.nombre_producto}</span>?
                </p>
                <p className="text-sm text-gray-500 mt-2 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Esta acción no se puede deshacer.
                </p>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all duration-200"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarEliminacion}
                className="px-5 py-2.5 border border-transparent rounded-xl shadow-lg text-sm font-semibold text-white bg-gradient-to-r from-red-500 to-red-600 hover:shadow-xl hover:shadow-red-500/30 hover:scale-105 transition-all duration-200"
              >
                Sí, Eliminar
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal de Gestión de Variantes */}
      {modalVariantes && productoVariantes && (
        <Modal
          isOpen={true}
          onClose={() => {
            setModalVariantes(false);
            setProductoVariantes(null);
            setVariantes([]);
            setFormVariante({ nombre_variante: '', precio_adicional: '0' });
            setEditandoVariante(null);
          }}
          title={`Variantes de ${productoVariantes.nombre_producto}`}
          size="lg"
        >
          <div className="space-y-4">
            {/* Formulario de crear/editar variante */}
            <div className="bg-gradient-to-br from-teal-50 via-cyan-50/50 to-teal-50 p-5 rounded-xl border border-teal-100/50 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#16C79A] to-[#19456B] flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <h4 className="text-sm font-semibold text-gray-900">
                  {editandoVariante ? 'Editar Variante' : 'Nueva Variante'}
                </h4>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Nombre <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formVariante.nombre_variante}
                    onChange={(e) => setFormVariante(prev => ({ ...prev, nombre_variante: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 bg-white rounded-lg focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
                    placeholder="Ej: Talla M, Color Rojo"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Precio Adicional
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 text-xs">Q</span>
                    <input
                      type="number"
                      value={formVariante.precio_adicional}
                      onChange={(e) => setFormVariante(prev => ({ ...prev, precio_adicional: e.target.value }))}
                      step="0.01"
                      min="0"
                      className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 bg-white rounded-lg focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end gap-2 mt-4">
                {editandoVariante && (
                  <button
                    onClick={() => {
                      setEditandoVariante(null);
                      setFormVariante({ nombre_variante: '', precio_adicional: '0' });
                    }}
                    className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  onClick={handleCrearVariante}
                  className="px-4 py-2 text-sm border border-transparent rounded-lg text-white bg-gradient-to-r from-[#16C79A] to-[#19456B] hover:shadow-lg hover:shadow-teal-500/20 transition-all duration-200 font-semibold"
                >
                  {editandoVariante ? 'Actualizar' : 'Agregar'}
                </button>
              </div>
            </div>

            {/* Lista de variantes */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-gray-900">
                  Variantes Registradas
                </h4>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-gradient-to-r from-teal-50 to-cyan-50 text-[#19456B] border border-teal-100">
                  {variantes.length} {variantes.length === 1 ? 'variante' : 'variantes'}
                </span>
              </div>
              
              {loadingVariantes ? (
                <div className="flex justify-center py-8">
                  <LoadingSpinner size="sm" />
                </div>
              ) : variantes.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-xl border border-gray-200">
                  <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
                  <p className="text-sm text-gray-500">No hay variantes registradas</p>
                  <p className="text-xs text-gray-400 mt-1">Agrega la primera variante usando el formulario de arriba</p>
                </div>
              ) : (
                <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Nombre</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Precio +</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Precio Final</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Stock</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {variantes.map(variante => (
                        <tr key={variante.id_variante} className="hover:bg-gradient-to-r hover:from-teal-50/30 hover:to-cyan-50/30 transition-colors duration-150">
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">{variante.nombre_variante}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {formatearPrecio(variante.precio_adicional)}
                          </td>
                          <td className="px-4 py-3 text-sm font-semibold text-[#19456B]">
                            {formatearPrecio(variante.precio_final)}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            <span className="inline-flex items-center px-2 py-1 rounded-lg text-xs font-medium bg-gray-100 text-gray-700">
                              {variante.stock_actual}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEditarVariante(variante)}
                                className="p-1.5 text-gray-600 hover:text-[#16C79A] hover:bg-teal-50 rounded-lg transition-all duration-200"
                                title="Editar"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleEliminarVariante(variante.id_variante)}
                                className="p-1.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                                title="Eliminar"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Modal de Gestión de Lotes */}
      {modalLotes && productoLotes && (
        <Modal
          isOpen={true}
          onClose={() => {
            setModalLotes(false);
            setProductoLotes(null);
            setLotes([]);
            setFormLote({
              id_variante: '',
              fecha_fabricacion: '',
              fecha_vencimiento: '',
              cantidad_inicial: ''
            });
            setEditandoLote(null);
          }}
          title={`Lotes de ${productoLotes.nombre_producto}`}
          size="xl"
        >
          <div className="space-y-4">
            {/* Formulario de crear/editar lote */}
            <div className="bg-gradient-to-br from-teal-50 via-cyan-50/50 to-teal-50 p-5 rounded-xl border border-teal-100/50 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#16C79A] to-[#19456B] flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <h4 className="text-sm font-semibold text-gray-900">
                  {editandoLote ? 'Editar Lote' : 'Nuevo Lote'}
                </h4>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                {productoLotes.tiene_variantes && (
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Variante <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formLote.id_variante}
                      onChange={(e) => setFormLote(prev => ({ ...prev, id_variante: e.target.value }))}
                      disabled={editandoLote}
                      className="w-full px-3 py-2 text-sm border border-gray-300 bg-white rounded-lg focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 disabled:bg-gray-100 disabled:cursor-not-allowed"
                    >
                      <option value="">Seleccione una variante</option>
                      {variantes.map(v => (
                        <option key={v.id_variante} value={v.id_variante}>
                          {v.nombre_variante}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Cantidad {!editandoLote && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="number"
                    value={formLote.cantidad_inicial}
                    onChange={(e) => setFormLote(prev => ({ ...prev, cantidad_inicial: e.target.value }))}
                    min="1"
                    disabled={editandoLote}
                    className="w-full px-3 py-2 text-sm border border-gray-300 bg-white rounded-lg focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 disabled:bg-gray-100 disabled:cursor-not-allowed"
                    placeholder="100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Fecha Fabricación
                  </label>
                  <input
                    type="date"
                    value={formLote.fecha_fabricacion}
                    onChange={(e) => setFormLote(prev => ({ ...prev, fecha_fabricacion: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 bg-white rounded-lg focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Fecha Vencimiento {productoLotes.requiere_vencimiento && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="date"
                    value={formLote.fecha_vencimiento}
                    onChange={(e) => setFormLote(prev => ({ ...prev, fecha_vencimiento: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 bg-white rounded-lg focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
                  />
                </div>
              </div>
              
              <div className="flex justify-end gap-2 mt-4">
                {editandoLote && (
                  <button
                    onClick={() => {
                      setEditandoLote(null);
                      setFormLote({
                        id_variante: '',
                        fecha_fabricacion: '',
                        fecha_vencimiento: '',
                        cantidad_inicial: ''
                      });
                    }}
                    className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  onClick={handleCrearLote}
                  className="px-4 py-2 text-sm border border-transparent rounded-lg text-white bg-gradient-to-r from-[#16C79A] to-[#19456B] hover:shadow-lg hover:shadow-teal-500/20 transition-all duration-200 font-semibold"
                >
                  {editandoLote ? 'Actualizar' : 'Agregar'}
                </button>
              </div>
            </div>

            {/* Lista de lotes */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-gray-900">
                  Lotes Registrados
                </h4>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-gradient-to-r from-teal-50 to-cyan-50 text-[#19456B] border border-teal-100">
                  {lotes.length} {lotes.length === 1 ? 'lote' : 'lotes'}
                </span>
              </div>
              
              {loadingLotes ? (
                <div className="flex justify-center py-8">
                  <LoadingSpinner size="sm" />
                </div>
              ) : lotes.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-xl border border-gray-200">
                  <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  <p className="text-sm text-gray-500">No hay lotes registrados</p>
                  <p className="text-xs text-gray-400 mt-1">Agrega el primer lote usando el formulario de arriba</p>
                </div>
              ) : (
                <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gradient-to-r from-gray-50 to-gray-100/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lote</th>
                          {productoLotes.tiene_variantes && (
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Variante</th>
                          )}
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Fabricación</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Vencimiento</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Cantidad</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Estado</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {lotes.map(lote => (
                          <tr 
                            key={lote.id_lote} 
                            className={`transition-colors duration-150 ${
                              lote.esta_vencido 
                                ? 'bg-red-50/50 hover:bg-red-50' 
                                : lote.proximo_vencer 
                                ? 'bg-amber-50/50 hover:bg-amber-50' 
                                : 'hover:bg-gradient-to-r hover:from-teal-50/30 hover:to-cyan-50/30'
                            }`}
                          >
                            <td className="px-4 py-3 text-xs text-gray-900 font-mono font-semibold">
                              {lote.numero_lote}
                            </td>
                            {productoLotes.tiene_variantes && (
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {lote.variante?.nombre_variante || '-'}
                              </td>
                            )}
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {lote.fecha_fabricacion || '-'}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-gray-600">{lote.fecha_vencimiento || '-'}</span>
                                {lote.dias_vencimiento !== null && (
                                  <span className={`text-xs font-medium ${
                                    lote.esta_vencido 
                                      ? 'text-red-600' 
                                      : lote.proximo_vencer 
                                      ? 'text-amber-600' 
                                      : 'text-gray-500'
                                  }`}>
                                    {lote.dias_vencimiento > 0 ? `Quedan ${lote.dias_vencimiento} días` : 'Vencido'}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-900">{lote.cantidad_actual}</span>
                                <span className="text-gray-400">/</span>
                                <span className="text-gray-500">{lote.cantidad_inicial}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {lote.esta_vencido ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-gradient-to-r from-red-100 to-red-50 text-red-700 border border-red-200">
                                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                  </svg>
                                  Vencido
                                </span>
                              ) : lote.proximo_vencer ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-gradient-to-r from-amber-100 to-amber-50 text-amber-700 border border-amber-200">
                                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                                  Por vencer
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-gradient-to-r from-green-100 to-emerald-50 text-green-700 border border-green-200">
                                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                  </svg>
                                  Vigente
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() => handleEditarLote(lote)}
                                className="p-1.5 text-gray-600 hover:text-[#16C79A] hover:bg-teal-50 rounded-lg transition-all duration-200"
                                title="Editar fechas"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Productos;