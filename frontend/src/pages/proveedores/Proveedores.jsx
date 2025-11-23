/**
 * Módulo de Proveedores
 * CRUD completo con tabla, modal y validaciones
 * Diseño moderno, minimalista y profesional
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
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg ${
          row.activo 
            ? 'bg-gradient-to-r from-teal-50 to-cyan-50 text-[#16C79A] border border-teal-100' 
            : 'bg-gray-50 text-gray-500 border border-gray-200'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${row.activo ? 'bg-[#16C79A]' : 'bg-gray-400'}`}></span>
          {row.activo ? 'Activo' : 'Inactivo'}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-5 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#16C79A] to-[#19456B] rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Proveedores</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Gestiona los proveedores del negocio
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={handleNuevo}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white rounded-xl font-medium text-sm shadow-lg shadow-teal-500/30 hover:shadow-xl hover:shadow-teal-500/40 hover:scale-105 transition-all duration-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
      <div className="bg-gradient-to-br from-white via-teal-50/30 to-white border border-teal-100/50 rounded-xl p-4 shadow-sm">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Buscar por empresa, código o NIT..."
            value={buscar}
            onChange={handleBuscar}
            className="block w-full pl-10 pr-4 py-2.5 bg-white border border-teal-100 rounded-lg text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 placeholder-gray-400"
          />
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white border border-gray-200/70 rounded-xl overflow-hidden shadow-sm">
        <Table
          columns={columns}
          data={proveedores}
          loading={loading}
          onEdit={handleEditar}
          onDelete={handleEliminar}
        />

        {/* Paginación */}
        {!loading && proveedores.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200/70 bg-gradient-to-r from-gray-50/50 to-teal-50/20">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Mostrando <span className="font-semibold text-[#19456B]">{proveedores.length}</span> de <span className="font-semibold text-[#19456B]">{pagination.total}</span> proveedores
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
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Nombre de la Empresa <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nombre_empresa"
              value={formData.nombre_empresa}
              onChange={handleChange}
              className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                errors.nombre_empresa ? 'border-red-300 bg-red-50/30' : 'border-gray-200'
              }`}
              placeholder="Ej: Distribuidora XYZ"
            />
            {errors.nombre_empresa && (
              <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.nombre_empresa}
              </p>
            )}
          </div>

          {/* Nombre Contacto */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Nombre del Contacto
            </label>
            <input
              type="text"
              name="nombre_contacto"
              value={formData.nombre_contacto}
              onChange={handleChange}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              placeholder="Ej: Juan Pérez"
            />
          </div>

          {/* NIT y Teléfono */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                NIT
              </label>
              <input
                type="text"
                name="nit"
                value={formData.nit}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                placeholder="Ej: 1234567-8"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Teléfono
              </label>
              <input
                type="text"
                name="telefono"
                value={formData.telefono}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                placeholder="Ej: 1234-5678"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                errors.email ? 'border-red-300 bg-red-50/30' : 'border-gray-200'
              }`}
              placeholder="Ej: contacto@empresa.com"
            />
            {errors.email && (
              <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.email}
              </p>
            )}
          </div>

          {/* Dirección */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Dirección
            </label>
            <textarea
              name="direccion"
              value={formData.direccion}
              onChange={handleChange}
              rows="3"
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 resize-none"
              placeholder="Dirección completa..."
            />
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
              onClick={handleGuardar}
              disabled={guardando}
              className="px-5 py-2.5 bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white rounded-xl text-sm font-medium shadow-lg shadow-teal-500/30 hover:shadow-xl hover:shadow-teal-500/40 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-200"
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
            <div className="bg-red-50 border border-red-100 rounded-xl p-4">
              <div className="flex gap-3">
                <div className="flex-shrink-0">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    ¿Estás seguro de que deseas eliminar el proveedor{' '}
                    <span className="font-bold text-red-600">{confirmDelete.nombre_empresa}</span>?
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    Esta acción no se puede deshacer.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarEliminacion}
                className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl text-sm font-medium shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/40 hover:scale-105 transition-all duration-200"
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