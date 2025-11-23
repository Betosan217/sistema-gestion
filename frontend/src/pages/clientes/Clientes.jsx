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
          <h1 className="text-2xl font-semibold text-gray-900">Clientes</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestiona la información de tus clientes
          </p>
        </div>
        <button
          onClick={handleNuevo}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nuevo Cliente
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
            placeholder="Buscar por nombre, código o NIT..."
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
          data={clientes}
          loading={loading}
          onEdit={handleEditar}
          onDelete={handleEliminar}
        />

        {/* Paginación */}
        {!loading && clientes.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Mostrando {clientes.length} de {pagination.total} clientes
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
        title={modoEdicion ? 'Editar Cliente' : 'Nuevo Cliente'}
        size="lg"
      >
        <div className="space-y-4">
          {/* Error general */}
          {errors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800">{errors.submit}</p>
            </div>
          )}

          {/* Grid de 2 columnas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Nombres */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombres <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="nombres"
                value={formData.nombres}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                  errors.nombres ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.nombres && (
                <p className="mt-1 text-sm text-red-600">{errors.nombres}</p>
              )}
            </div>

            {/* Apellidos */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Apellidos <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="apellidos"
                value={formData.apellidos}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent ${
                  errors.apellidos ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.apellidos && (
                <p className="mt-1 text-sm text-red-600">{errors.apellidos}</p>
              )}
            </div>

            {/* NIT */}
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
                placeholder="12345678-9"
              />
            </div>

            {/* DPI */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                DPI
              </label>
              <input
                type="text"
                name="dpi"
                value={formData.dpi}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                placeholder="1234 56789 0101"
              />
            </div>

            {/* Teléfono */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                name="telefono"
                value={formData.telefono}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                placeholder="5555-5555"
              />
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
                placeholder="cliente@ejemplo.com"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>
          </div>

          {/* Dirección - Ancho completo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Dirección
            </label>
            <textarea
              name="direccion"
              value={formData.direccion}
              onChange={handleChange}
              rows="2"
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