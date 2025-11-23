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
      cargarProductos(); // Recargar para actualizar stock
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
        <span className={`font-medium ${row.bajo_stock ? 'text-red-600' : 'text-gray-900'}`}>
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
          className="text-blue-600 hover:text-blue-800 text-sm underline"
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
          className="text-blue-600 hover:text-blue-800 text-sm underline"
        >
          Ver
        </button>
      ) : '-'
    },
    {
      key: 'activo',
      label: 'Estado',
      render: (row) => (
        <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
          row.activo ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
        }`}>
          {row.activo ? 'Activo' : 'Inactivo'}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Productos</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestiona el inventario de productos
          </p>
        </div>
        <button
          onClick={handleNuevo}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nuevo Producto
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
          {/* Buscador */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Buscar por nombre o código..."
              value={buscar}
              onChange={handleBuscar}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            />
          </div>

          {/* Filtro Categoría */}
          <select
            value={filtroCategoria}
            onChange={(e) => {
              setFiltroCategoria(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          >
            <option value="">Todas las categorías</option>
            {categorias.map(cat => (
              <option key={cat.id_categoria} value={cat.id_categoria}>
                {cat.nombre_categoria}
              </option>
            ))}
          </select>

          {/* Filtro Stock Bajo */}
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filtroBajoStock}
              onChange={(e) => {
                setFiltroBajoStock(e.target.checked);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
            />
            <span className="text-sm text-gray-700">Solo productos con stock bajo</span>
          </label>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <Table
          columns={columns}
          data={productos}
          loading={loading}
          onEdit={handleEditar}
          onDelete={handleEliminar}
        />

        {/* Paginación */}
        {!loading && productos.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Mostrando {productos.length} de {pagination.total} productos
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
        )}
      </div>

      {/* Modal de Crear/Editar Producto */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modoEdicion ? 'Editar Producto' : 'Nuevo Producto'}
        size="lg"
      >
        <div className="space-y-4">
          {/* Nombre */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre del Producto <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nombre_producto"
              value={formData.nombre_producto}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                errors.nombre_producto ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ej: Coca Cola 600ml"
            />
            {errors.nombre_producto && (
              <p className="mt-1 text-sm text-red-600">{errors.nombre_producto}</p>
            )}
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Descripción
            </label>
            <textarea
              name="descripcion"
              value={formData.descripcion}
              onChange={handleChange}
              rows="2"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              placeholder="Descripción opcional..."
            />
          </div>

          {/* Categoría */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Categoría <span className="text-red-500">*</span>
            </label>
            <select
              name="id_categoria"
              value={formData.id_categoria}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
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
              <p className="mt-1 text-sm text-red-600">{errors.id_categoria}</p>
            )}
          </div>

          {/* Precios y Stock */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Precio Compra <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="precio_compra"
                value={formData.precio_compra}
                onChange={handleChange}
                step="0.01"
                min="0"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                  errors.precio_compra ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="0.00"
              />
              {errors.precio_compra && (
                <p className="mt-1 text-sm text-red-600">{errors.precio_compra}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Precio Venta <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="precio_venta"
                value={formData.precio_venta}
                onChange={handleChange}
                step="0.01"
                min="0"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                  errors.precio_venta ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="0.00"
              />
              {errors.precio_venta && (
                <p className="mt-1 text-sm text-red-600">{errors.precio_venta}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Stock Mínimo
              </label>
              <input
                type="number"
                name="stock_minimo"
                value={formData.stock_minimo}
                onChange={handleChange}
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                placeholder="0"
              />
            </div>
          </div>

          {/* Checkboxes de configuración */}
          <div className="space-y-2 border-t border-gray-200 pt-4">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                name="tiene_variantes"
                checked={formData.tiene_variantes}
                onChange={handleChange}
                className="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
              />
              <span className="text-sm text-gray-700">Producto con variantes (tallas, colores, etc.)</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                name="requiere_lote"
                checked={formData.requiere_lote}
                onChange={handleChange}
                className="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
              />
              <span className="text-sm text-gray-700">Requiere control de lotes</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                name="requiere_vencimiento"
                checked={formData.requiere_vencimiento}
                onChange={handleChange}
                disabled={!formData.requiere_lote}
                className="rounded border-gray-300 text-gray-900 focus:ring-gray-900 disabled:opacity-50"
              />
              <span className="text-sm text-gray-700">Requiere fecha de vencimiento</span>
            </label>
          </div>

          {/* Botones */}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleGuardar}
              disabled={guardando}
              className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {guardando ? 'Guardando...' : (modoEdicion ? 'Actualizar' : 'Crear')}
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
            <p className="text-sm text-gray-600">
              ¿Estás seguro de que deseas eliminar el producto{' '}
              <span className="font-semibold">{confirmDelete.nombre_producto}</span>?
            </p>
            <p className="text-sm text-gray-500">
              Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end space-x-3 pt-4">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarEliminacion}
                className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                Eliminar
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
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <h4 className="text-sm font-medium text-gray-900 mb-3">
                {editandoVariante ? 'Editar Variante' : 'Nueva Variante'}
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Nombre <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formVariante.nombre_variante}
                    onChange={(e) => setFormVariante(prev => ({ ...prev, nombre_variante: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                    placeholder="Ej: Talla M, Color Rojo"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Precio Adicional
                  </label>
                  <input
                    type="number"
                    value={formVariante.precio_adicional}
                    onChange={(e) => setFormVariante(prev => ({ ...prev, precio_adicional: e.target.value }))}
                    step="0.01"
                    min="0"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 mt-3">
                {editandoVariante && (
                  <button
                    onClick={() => {
                      setEditandoVariante(null);
                      setFormVariante({ nombre_variante: '', precio_adicional: '0' });
                    }}
                    className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  onClick={handleCrearVariante}
                  className="px-3 py-1.5 text-sm border border-transparent rounded-lg text-white bg-gray-900 hover:bg-gray-800 transition-colors"
                >
                  {editandoVariante ? 'Actualizar' : 'Agregar'}
                </button>
              </div>
            </div>

            {/* Lista de variantes */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">
                Variantes Registradas ({variantes.length})
              </h4>
              {loadingVariantes ? (
                <LoadingSpinner size="sm" />
              ) : variantes.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  No hay variantes registradas
                </p>
              ) : (
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Nombre</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Precio +</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Precio Final</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Stock</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {variantes.map(variante => (
                        <tr key={variante.id_variante}>
                          <td className="px-4 py-2 text-sm text-gray-900">{variante.nombre_variante}</td>
                          <td className="px-4 py-2 text-sm text-gray-600">
                            {formatearPrecio(variante.precio_adicional)}
                          </td>
                          <td className="px-4 py-2 text-sm font-medium text-gray-900">
                            {formatearPrecio(variante.precio_final)}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-600">{variante.stock_actual}</td>
                          <td className="px-4 py-2 text-right text-sm">
                            <button
                              onClick={() => handleEditarVariante(variante)}
                              className="text-gray-600 hover:text-gray-900 mr-2"
                              title="Editar"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleEliminarVariante(variante.id_variante)}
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
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <h4 className="text-sm font-medium text-gray-900 mb-3">
                {editandoLote ? 'Editar Lote' : 'Nuevo Lote'}
              </h4>
              <div className="grid grid-cols-2 gap-3">
                {productoLotes.tiene_variantes && (
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Variante <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formLote.id_variante}
                      onChange={(e) => setFormLote(prev => ({ ...prev, id_variante: e.target.value }))}
                      disabled={editandoLote}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent disabled:bg-gray-100"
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
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Cantidad {!editandoLote && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="number"
                    value={formLote.cantidad_inicial}
                    onChange={(e) => setFormLote(prev => ({ ...prev, cantidad_inicial: e.target.value }))}
                    min="1"
                    disabled={editandoLote}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent disabled:bg-gray-100"
                    placeholder="100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Fecha Fabricación
                  </label>
                  <input
                    type="date"
                    value={formLote.fecha_fabricacion}
                    onChange={(e) => setFormLote(prev => ({ ...prev, fecha_fabricacion: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Fecha Vencimiento {productoLotes.requiere_vencimiento && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="date"
                    value={formLote.fecha_vencimiento}
                    onChange={(e) => setFormLote(prev => ({ ...prev, fecha_vencimiento: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 mt-3">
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
                    className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  onClick={handleCrearLote}
                  className="px-3 py-1.5 text-sm border border-transparent rounded-lg text-white bg-gray-900 hover:bg-gray-800 transition-colors"
                >
                  {editandoLote ? 'Actualizar' : 'Agregar'}
                </button>
              </div>
            </div>

            {/* Lista de lotes */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">
                Lotes Registrados ({lotes.length})
              </h4>
              {loadingLotes ? (
                <LoadingSpinner size="sm" />
              ) : lotes.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  No hay lotes registrados
                </p>
              ) : (
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Lote</th>
                        {productoLotes.tiene_variantes && (
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Variante</th>
                        )}
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Fabricación</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Vencimiento</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Cantidad</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Estado</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {lotes.map(lote => (
                        <tr key={lote.id_lote} className={lote.proximo_vencer ? 'bg-amber-50' : lote.esta_vencido ? 'bg-red-50' : ''}>
                          <td className="px-4 py-2 text-xs text-gray-900 font-mono">{lote.numero_lote}</td>
                          {productoLotes.tiene_variantes && (
                            <td className="px-4 py-2 text-sm text-gray-600">
                              {lote.variante?.nombre_variante || '-'}
                            </td>
                          )}
                          <td className="px-4 py-2 text-sm text-gray-600">
                            {lote.fecha_fabricacion || '-'}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-600">
                            {lote.fecha_vencimiento || '-'}
                            {lote.dias_vencimiento !== null && (
                              <span className={`ml-2 text-xs ${lote.proximo_vencer ? 'text-amber-600' : lote.esta_vencido ? 'text-red-600' : 'text-gray-500'}`}>
                                ({lote.dias_vencimiento > 0 ? `${lote.dias_vencimiento}d` : 'Vencido'})
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2 text-sm">
                            <span className="font-medium">{lote.cantidad_actual}</span>
                            <span className="text-gray-500"> / {lote.cantidad_inicial}</span>
                          </td>
                          <td className="px-4 py-2">
                            {lote.esta_vencido ? (
                              <span className="inline-flex px-2 py-1 text-xs rounded-full bg-red-100 text-red-700">
                                Vencido
                              </span>
                            ) : lote.proximo_vencer ? (
                              <span className="inline-flex px-2 py-1 text-xs rounded-full bg-amber-100 text-amber-700">
                                Por vencer
                              </span>
                            ) : (
                              <span className="inline-flex px-2 py-1 text-xs rounded-full bg-green-100 text-green-700">
                                Vigente
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2 text-right">
                            <button
                              onClick={() => handleEditarLote(lote)}
                              className="text-gray-600 hover:text-gray-900"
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
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Productos;