/**
 * Módulo de Categorías
 * CRUD completo con tabla, modal y validaciones
 */

import { useState, useEffect } from 'react';
import Table from '../../components/common/Table';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import categoriasService from '../../services/categoriasService';

const Categorias = () => {
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [categoriaActual, setCategoriaActual] = useState(null);
  const [buscar, setBuscar] = useState('');
  const [alert, setAlert] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Paginación
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total: 0,
    pages: 1
  });

  // Formulario
  const [formData, setFormData] = useState({
    nombre_categoria: '',
    descripcion: ''
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    cargarCategorias();
  }, [pagination.page, buscar]);

  // Cargar categorías
  const cargarCategorias = async () => {
    try {
      setLoading(true);
      const response = await categoriasService.listar(pagination.page, pagination.per_page, buscar);
      
      if (response.success) {
        setCategorias(response.data);
        setPagination(response.pagination);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar categorías');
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
    setCategoriaActual(null);
    setFormData({
      nombre_categoria: '',
      descripcion: ''
    });
    setErrors({});
    setModalOpen(true);
  };

  // Abrir modal para editar
  const handleEditar = (categoria) => {
    setModoEdicion(true);
    setCategoriaActual(categoria);
    setFormData({
      nombre_categoria: categoria.nombre_categoria,
      descripcion: categoria.descripcion || ''
    });
    setErrors({});
    setModalOpen(true);
  };

  // Manejar cambios en el formulario
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Limpiar error del campo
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

    if (!formData.nombre_categoria.trim()) {
      newErrors.nombre_categoria = 'El nombre es requerido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Guardar (crear o actualizar)
  const handleGuardar = async () => {
    if (!validarFormulario()) return;

    try {
      setGuardando(true);

      if (modoEdicion) {
        await categoriasService.actualizar(categoriaActual.id_categoria, formData);
        mostrarAlerta('success', 'Categoría actualizada correctamente');
      } else {
        await categoriasService.crear(formData);
        mostrarAlerta('success', 'Categoría creada correctamente');
      }

      setModalOpen(false);
      cargarCategorias();
    } catch (error) {
      setModalOpen(false);
      mostrarAlerta('error', error.message || 'Error al guardar categoría');
    } finally {
      setGuardando(false);
    }
  };

  // Confirmar eliminación
  const handleEliminar = (categoria) => {
    setConfirmDelete(categoria);
  };

  // Ejecutar eliminación
  const confirmarEliminacion = async () => {
    try {
      await categoriasService.eliminar(confirmDelete.id_categoria);
      mostrarAlerta('success', 'Categoría eliminada correctamente');
      setConfirmDelete(null);
      cargarCategorias();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al eliminar categoría');
    }
  };

  // Búsqueda
  const handleBuscar = (e) => {
    setBuscar(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  // Columnas de la tabla
  const columns = [
    { key: 'codigo_categoria', label: 'Código' },
    { key: 'nombre_categoria', label: 'Nombre' },
    { 
      key: 'descripcion', 
      label: 'Descripción',
      render: (row) => row.descripcion || '-'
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Categorías</h1>
                <p className="text-sm text-gray-500 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                  Gestiona las categorías de productos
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
            Nueva Categoría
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

      {/* Buscador */}
      <div className="bg-white border border-gray-200/70 rounded-xl shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <h3 className="text-sm font-semibold text-gray-900">Buscar categoría</h3>
          <div className="flex-1 h-px bg-gradient-to-r from-teal-200/50 to-transparent ml-2"></div>
        </div>
        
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
      </div>

      {/* Tabla */}
      <div className="bg-white border border-gray-200/70 rounded-xl overflow-hidden shadow-sm">
        <Table
          columns={columns}
          data={categorias}
          loading={loading}
          onEdit={handleEditar}
          onDelete={handleEliminar}
        />

        {/* Paginación */}
        {!loading && categorias.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200/70 bg-gradient-to-r from-gray-50/50 via-teal-50/20 to-gray-50/50">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Mostrando <span className="font-semibold text-gray-900">{categorias.length}</span> de{' '}
                <span className="font-semibold text-gray-900">{pagination.total}</span> categorías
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

      {/* Modal de Crear/Editar */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modoEdicion ? 'Editar Categoría' : 'Nueva Categoría'}
      >
        <div className="space-y-4">
          {/* Nombre */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Nombre de la Categoría <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nombre_categoria"
              value={formData.nombre_categoria}
              onChange={handleChange}
              className={`w-full px-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 ${
                errors.nombre_categoria ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ej: Bebidas, Snacks, Lácteos..."
            />
            {errors.nombre_categoria && (
              <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.nombre_categoria}
              </p>
            )}
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Descripción <span className="text-xs font-normal text-gray-500">(opcional)</span>
            </label>
            <textarea
              name="descripcion"
              value={formData.descripcion}
              onChange={handleChange}
              rows="3"
              className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
              placeholder="Describe brevemente esta categoría..."
            />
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
                modoEdicion ? 'Actualizar Categoría' : 'Crear Categoría'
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
                  ¿Estás seguro de que deseas eliminar la categoría{' '}
                  <span className="font-semibold text-gray-900">{confirmDelete.nombre_categoria}</span>?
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
    </div>
  );
};

export default Categorias;