/**
 * Módulo de Proveedores
 * CRUD completo con tabla, modal y validaciones
 */

import { useState, useEffect } from 'react';
import Table from '../../components/common/Table';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import proveedoresService from '../../services/proveedoresService';

const Proveedores = () => {
  const [proveedores, setProveedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [proveedorActual, setProveedorActual] = useState(null);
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
    nombre_empresa: '',
    nombre_contacto: '',
    nit: '',
    telefono: '',
    email: '',
    direccion: ''
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    cargarProveedores();
  }, [pagination.page, buscar]);

  // Cargar proveedores
  const cargarProveedores = async () => {
    try {
      setLoading(true);
      const response = await proveedoresService.listar(pagination.page, pagination.per_page, buscar);
      
      if (response.success) {
        setProveedores(response.data);
        setPagination(response.pagination);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar proveedores');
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
    setProveedorActual(null);
    setFormData({
      nombre_empresa: '',
      nombre_contacto: '',
      nit: '',
      telefono: '',
      email: '',
      direccion: ''
    });
    setErrors({});
    setModalOpen(true);
  };

  // Abrir modal para editar
  const handleEditar = (proveedor) => {
    setModoEdicion(true);
    setProveedorActual(proveedor);
    setFormData({
      nombre_empresa: proveedor.nombre_empresa,
      nombre_contacto: proveedor.nombre_contacto || '',
      nit: proveedor.nit || '',
      telefono: proveedor.telefono || '',
      email: proveedor.email || '',
      direccion: proveedor.direccion || ''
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

    if (!formData.nombre_empresa.trim()) {
      newErrors.nombre_empresa = 'El nombre de la empresa es requerido';
    }

    // Validar email si se proporciona
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email inválido';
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
        await proveedoresService.actualizar(proveedorActual.id_proveedor, formData);
        mostrarAlerta('success', 'Proveedor actualizado correctamente');
      } else {
        await proveedoresService.crear(formData);
        mostrarAlerta('success', 'Proveedor creado correctamente');
      }

      setModalOpen(false);
      cargarProveedores();
    } catch (error) {
      setModalOpen(false);
      mostrarAlerta('error', error.message || 'Error al guardar proveedor');
    } finally {
      setGuardando(false);
    }
  };

  // Confirmar eliminación
  const handleEliminar = (proveedor) => {
    setConfirmDelete(proveedor);
  };

  // Ejecutar eliminación
  const confirmarEliminacion = async () => {
    try {
      await proveedoresService.eliminar(confirmDelete.id_proveedor);
      mostrarAlerta('success', 'Proveedor eliminado correctamente');
      setConfirmDelete(null);
      cargarProveedores();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al eliminar proveedor');
    }
  };

  // Búsqueda
  const handleBuscar = (e) => {
    setBuscar(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  // Columnas de la tabla
  const columns = [
    { key: 'codigo_proveedor', label: 'Código' },
    { key: 'nombre_empresa', label: 'Empresa' },
    { 
      key: 'nombre_contacto', 
      label: 'Contacto',
      render: (row) => row.nombre_contacto || '-'
    },
    { 
      key: 'nit', 
      label: 'NIT',
      render: (row) => row.nit || '-'
    },
    { 
      key: 'telefono', 
      label: 'Teléfono',
      render: (row) => row.telefono || '-'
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
          <h1 className="text-2xl font-semibold text-gray-900">Proveedores</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestiona los proveedores del negocio
          </p>
        </div>
        <button
          onClick={handleNuevo}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nuevo Proveedor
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

      {/* Buscador */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Buscar por empresa, código o NIT..."
            value={buscar}
            onChange={handleBuscar}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          />
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <Table
          columns={columns}
          data={proveedores}
          loading={loading}
          onEdit={handleEditar}
          onDelete={handleEliminar}
        />

        {/* Paginación */}
        {!loading && proveedores.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Mostrando {proveedores.length} de {pagination.total} proveedores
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

      {/* Modal de Crear/Editar */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modoEdicion ? 'Editar Proveedor' : 'Nuevo Proveedor'}
        size="lg"
      >
        <div className="space-y-4">
          {/* Nombre Empresa */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre de la Empresa <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nombre_empresa"
              value={formData.nombre_empresa}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                errors.nombre_empresa ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ej: Distribuidora XYZ"
            />
            {errors.nombre_empresa && (
              <p className="mt-1 text-sm text-red-600">{errors.nombre_empresa}</p>
            )}
          </div>

          {/* Nombre Contacto */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre del Contacto
            </label>
            <input
              type="text"
              name="nombre_contacto"
              value={formData.nombre_contacto}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              placeholder="Ej: Juan Pérez"
            />
          </div>

          {/* NIT y Teléfono */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                NIT
              </label>
              <input
                type="text"
                name="nit"
                value={formData.nit}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                placeholder="Ej: 1234567-8"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Teléfono
              </label>
              <input
                type="text"
                name="telefono"
                value={formData.telefono}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                placeholder="Ej: 1234-5678"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                errors.email ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ej: contacto@empresa.com"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          {/* Dirección */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Dirección
            </label>
            <textarea
              name="direccion"
              value={formData.direccion}
              onChange={handleChange}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              placeholder="Dirección completa..."
            />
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
              ¿Estás seguro de que deseas eliminar el proveedor{' '}
              <span className="font-semibold">{confirmDelete.nombre_empresa}</span>?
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
    </div>
  );
};

export default Proveedores;