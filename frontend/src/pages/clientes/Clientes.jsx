/**
 * Módulo de Clientes
 * CRUD completo basado en la plantilla de Categorías
 */

import { useState, useEffect } from 'react';
import Table from '../../components/common/Table';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import clientesService from '../../services/clientesService';

const Clientes = () => {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [clienteActual, setClienteActual] = useState(null);
  const [buscar, setBuscar] = useState('');
  const [alert, setAlert] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total: 0,
    pages: 1
  });

  const [formData, setFormData] = useState({
    nombres: '',
    apellidos: '',
    nit: '',
    dpi: '',
    telefono: '',
    email: '',
    direccion: ''
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    cargarClientes();
  }, [pagination.page, buscar]);

  const cargarClientes = async () => {
    try {
      setLoading(true);
      const response = await clientesService.listar(pagination.page, pagination.per_page, buscar);
      
      if (response.success) {
        setClientes(response.data);
        setPagination(response.pagination);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar clientes');
    } finally {
      setLoading(false);
    }
  };

  const mostrarAlerta = (tipo, mensaje) => {
    setAlert({ type: tipo, message: mensaje });
    setTimeout(() => setAlert(null), 5000);
  };

  const handleNuevo = () => {
    setModoEdicion(false);
    setClienteActual(null);
    setFormData({
      nombres: '',
      apellidos: '',
      nit: '',
      dpi: '',
      telefono: '',
      email: '',
      direccion: ''
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleEditar = (cliente) => {
    setModoEdicion(true);
    setClienteActual(cliente);
    setFormData({
      nombres: cliente.nombres,
      apellidos: cliente.apellidos,
      nit: cliente.nit || '',
      dpi: cliente.dpi || '',
      telefono: cliente.telefono || '',
      email: cliente.email || '',
      direccion: cliente.direccion || ''
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const validarFormulario = () => {
    const newErrors = {};

    if (!formData.nombres.trim()) {
      newErrors.nombres = 'Los nombres son requeridos';
    }

    if (!formData.apellidos.trim()) {
      newErrors.apellidos = 'Los apellidos son requeridos';
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleGuardar = async () => {
    if (!validarFormulario()) return;

    try {
      setGuardando(true);
      setErrors({});

      if (modoEdicion) {
        await clientesService.actualizar(clienteActual.id_cliente, formData);
        mostrarAlerta('success', 'Cliente actualizado correctamente');
      } else {
        await clientesService.crear(formData);
        mostrarAlerta('success', 'Cliente creado correctamente');
      }

      setModalOpen(false);
      cargarClientes();
    } catch (error) {
      setErrors({
        submit: error.message || 'Error al guardar cliente'
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = (cliente) => {
    setConfirmDelete(cliente);
  };

  const confirmarEliminacion = async () => {
    try {
      await clientesService.eliminar(confirmDelete.id_cliente);
      mostrarAlerta('success', 'Cliente eliminado correctamente');
      setConfirmDelete(null);
      cargarClientes();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al eliminar cliente');
    }
  };

  const handleBuscar = (e) => {
    setBuscar(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const columns = [
    { key: 'codigo_cliente', label: 'Código' },
    { 
      key: 'nombre_completo', 
      label: 'Nombre Completo'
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
                <p className="text-sm text-gray-500 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                  Gestiona la información de tus clientes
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
            Nuevo Cliente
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
          <h3 className="text-sm font-semibold text-gray-900">Buscar cliente</h3>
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
            placeholder="Buscar por nombre, código o NIT..."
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
          data={clientes}
          loading={loading}
          onEdit={handleEditar}
          onDelete={handleEliminar}
        />

        {/* Paginación */}
        {!loading && clientes.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200/70 bg-gradient-to-r from-gray-50/50 via-teal-50/20 to-gray-50/50">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Mostrando <span className="font-semibold text-gray-900">{clientes.length}</span> de{' '}
                <span className="font-semibold text-gray-900">{pagination.total}</span> clientes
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
        title={modoEdicion ? 'Editar Cliente' : 'Nuevo Cliente'}
        size="lg"
      >
        <div className="space-y-4">
          {/* Error general */}
          {errors.submit && (
            <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-red-50 to-red-100/50 border border-red-200 rounded-xl">
              <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-red-800 font-medium">{errors.submit}</p>
            </div>
          )}

          {/* Información Personal */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <h4 className="text-sm font-bold text-gray-900">Información Personal</h4>
              <div className="flex-1 h-px bg-gradient-to-r from-teal-200/50 to-transparent ml-2"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Nombres */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nombres <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="nombres"
                  value={formData.nombres}
                  onChange={handleChange}
                  className={`w-full px-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 ${
                    errors.nombres ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Ej: Juan Carlos"
                />
                {errors.nombres && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {errors.nombres}
                  </p>
                )}
              </div>

              {/* Apellidos */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Apellidos <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="apellidos"
                  value={formData.apellidos}
                  onChange={handleChange}
                  className={`w-full px-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 ${
                    errors.apellidos ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Ej: Pérez López"
                />
                {errors.apellidos && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {errors.apellidos}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Documentos de Identificación */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
              </svg>
              <h4 className="text-sm font-bold text-gray-900">Documentos de Identificación</h4>
              <div className="flex-1 h-px bg-gradient-to-r from-teal-200/50 to-transparent ml-2"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* NIT */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  NIT <span className="text-xs font-normal text-gray-500">(opcional)</span>
                </label>
                <input
                  type="text"
                  name="nit"
                  value={formData.nit}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
                  placeholder="12345678-9"
                />
              </div>

              {/* DPI */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  DPI <span className="text-xs font-normal text-gray-500">(opcional)</span>
                </label>
                <input
                  type="text"
                  name="dpi"
                  value={formData.dpi}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
                  placeholder="1234 56789 0101"
                />
              </div>
            </div>
          </div>

          {/* Información de Contacto */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <h4 className="text-sm font-bold text-gray-900">Información de Contacto</h4>
              <div className="flex-1 h-px bg-gradient-to-r from-teal-200/50 to-transparent ml-2"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Teléfono */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Teléfono <span className="text-xs font-normal text-gray-500">(opcional)</span>
                </label>
                <input
                  type="tel"
                  name="telefono"
                  value={formData.telefono}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
                  placeholder="5555-5555"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email <span className="text-xs font-normal text-gray-500">(opcional)</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`w-full px-4 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200 ${
                    errors.email ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="cliente@ejemplo.com"
                />
                {errors.email && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {errors.email}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Dirección - Ancho completo */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Dirección <span className="text-xs font-normal text-gray-500">(opcional)</span>
            </label>
            <textarea
              name="direccion"
              value={formData.direccion}
              onChange={handleChange}
              rows="2"
              className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A]/20 focus:border-[#16C79A] transition-all duration-200"
              placeholder="Dirección completa del cliente..."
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
                modoEdicion ? 'Actualizar Cliente' : 'Crear Cliente'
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
            <p className="text-sm text-gray-600">
              ¿Estás seguro de que deseas eliminar al cliente{' '}
              <span className="font-semibold">{confirmDelete.nombre_completo}</span>?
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

export default Clientes;