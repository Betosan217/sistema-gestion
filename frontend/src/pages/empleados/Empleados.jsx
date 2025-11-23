/**
 * Módulo de Empleados
 * CRUD completo con tabla, modal y validaciones
 * Diseño moderno, minimalista y profesional
 */

import { useState, useEffect } from 'react';
import Table from '../../components/common/Table';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import empleadosService from '../../services/empleadosService';

const Empleados = () => {
  const [empleados, setEmpleados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [empleadoActual, setEmpleadoActual] = useState(null);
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
    nombres: '',
    apellidos: '',
    dpi: '',
    telefono: '',
    email: '',
    direccion: '',
    puesto: '',
    salario: '',
    fecha_contratacion: ''
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    cargarEmpleados();
  }, [pagination.page, buscar]);

  // Cargar empleados
  const cargarEmpleados = async () => {
    try {
      setLoading(true);
      const response = await empleadosService.listar(pagination.page, pagination.per_page, buscar);
      
      if (response.success) {
        setEmpleados(response.data);
        setPagination(response.pagination);
      }
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al cargar empleados');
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
    setEmpleadoActual(null);
    setFormData({
      nombres: '',
      apellidos: '',
      dpi: '',
      telefono: '',
      email: '',
      direccion: '',
      puesto: '',
      salario: '',
      fecha_contratacion: ''
    });
    setErrors({});
    setModalOpen(true);
  };

  // Abrir modal para editar
  const handleEditar = (empleado) => {
    setModoEdicion(true);
    setEmpleadoActual(empleado);
    setFormData({
      nombres: empleado.nombres,
      apellidos: empleado.apellidos,
      dpi: empleado.dpi,
      telefono: empleado.telefono || '',
      email: empleado.email || '',
      direccion: empleado.direccion || '',
      puesto: empleado.puesto || '',
      salario: empleado.salario || '',
      fecha_contratacion: empleado.fecha_contratacion || ''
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

    if (!formData.nombres.trim()) {
      newErrors.nombres = 'Los nombres son requeridos';
    }

    if (!formData.apellidos.trim()) {
      newErrors.apellidos = 'Los apellidos son requeridos';
    }

    if (!formData.dpi.trim()) {
      newErrors.dpi = 'El DPI es requerido';
    } else if (!/^\d{13}$/.test(formData.dpi.replace(/\s/g, ''))) {
      newErrors.dpi = 'El DPI debe tener 13 dígitos';
    }

    // Validar email si se proporciona
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    // Validar salario si se proporciona
    if (formData.salario && (isNaN(formData.salario) || parseFloat(formData.salario) < 0)) {
      newErrors.salario = 'Salario inválido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Guardar (crear o actualizar)
  const handleGuardar = async () => {
    if (!validarFormulario()) return;

    try {
      setGuardando(true);

      // Preparar datos (convertir salario a número si existe)
      const datosEnviar = { ...formData };
      if (datosEnviar.salario) {
        datosEnviar.salario = parseFloat(datosEnviar.salario);
      }

      if (modoEdicion) {
        await empleadosService.actualizar(empleadoActual.id_empleado, datosEnviar);
        mostrarAlerta('success', 'Empleado actualizado correctamente');
      } else {
        await empleadosService.crear(datosEnviar);
        mostrarAlerta('success', 'Empleado creado correctamente');
      }

      setModalOpen(false);
      cargarEmpleados();
    } catch (error) {
      setModalOpen(false);
      mostrarAlerta('error', error.message || 'Error al guardar empleado');
    } finally {
      setGuardando(false);
    }
  };

  // Confirmar eliminación
  const handleEliminar = (empleado) => {
    setConfirmDelete(empleado);
  };

  // Ejecutar eliminación
  const confirmarEliminacion = async () => {
    try {
      await empleadosService.eliminar(confirmDelete.id_empleado);
      mostrarAlerta('success', 'Empleado eliminado correctamente');
      setConfirmDelete(null);
      cargarEmpleados();
    } catch (error) {
      mostrarAlerta('error', error.message || 'Error al eliminar empleado');
    }
  };

  // Búsqueda
  const handleBuscar = (e) => {
    setBuscar(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  // Formatear salario
  const formatearSalario = (salario) => {
    if (!salario) return '-';
    return `Q ${parseFloat(salario).toFixed(2)}`;
  };

  // Columnas de la tabla
  const columns = [
    { key: 'codigo_empleado', label: 'Código' },
    { 
      key: 'nombre_completo', 
      label: 'Nombre Completo'
    },
    { 
      key: 'dpi', 
      label: 'DPI'
    },
    { 
      key: 'puesto', 
      label: 'Puesto',
      render: (row) => row.puesto || '-'
    },
    { 
      key: 'telefono', 
      label: 'Teléfono',
      render: (row) => row.telefono || '-'
    },
    { 
      key: 'salario', 
      label: 'Salario',
      render: (row) => (
        <span className="inline-flex items-center gap-1 text-sm font-medium text-[#19456B]">
          <svg className="w-4 h-4 text-[#16C79A]" fill="currentColor" viewBox="0 0 20 20">
            <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
          </svg>
          {formatearSalario(row.salario)}
        </span>
      )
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Empleados</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Gestiona los empleados del negocio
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
          Nuevo Empleado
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
            placeholder="Buscar por nombre, código o DPI..."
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
          data={empleados}
          loading={loading}
          onEdit={handleEditar}
          onDelete={handleEliminar}
        />

        {/* Paginación */}
        {!loading && empleados.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200/70 bg-gradient-to-r from-gray-50/50 to-teal-50/20">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Mostrando <span className="font-semibold text-[#19456B]">{empleados.length}</span> de <span className="font-semibold text-[#19456B]">{pagination.total}</span> empleados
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
        title={modoEdicion ? 'Editar Empleado' : 'Nuevo Empleado'}
        size="lg"
      >
        <div className="space-y-4">
          {/* Nombres y Apellidos */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Nombres <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="nombres"
                value={formData.nombres}
                onChange={handleChange}
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                  errors.nombres ? 'border-red-300 bg-red-50/30' : 'border-gray-200'
                }`}
                placeholder="Ej: Juan Carlos"
              />
              {errors.nombres && (
                <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.nombres}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Apellidos <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="apellidos"
                value={formData.apellidos}
                onChange={handleChange}
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                  errors.apellidos ? 'border-red-300 bg-red-50/30' : 'border-gray-200'
                }`}
                placeholder="Ej: Pérez López"
              />
              {errors.apellidos && (
                <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.apellidos}
                </p>
              )}
            </div>
          </div>

          {/* DPI */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              DPI <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="dpi"
              value={formData.dpi}
              onChange={handleChange}
              className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                errors.dpi ? 'border-red-300 bg-red-50/30' : 'border-gray-200'
              }`}
              placeholder="Ej: 1234567890123"
              maxLength="13"
            />
            {errors.dpi && (
              <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.dpi}
              </p>
            )}
          </div>

          {/* Teléfono y Email */}
          <div className="grid grid-cols-2 gap-4">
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
                placeholder="Ej: empleado@empresa.com"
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
          </div>

          {/* Puesto y Salario */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Puesto
              </label>
              <input
                type="text"
                name="puesto"
                value={formData.puesto}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
                placeholder="Ej: Vendedor"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Salario
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Q</span>
                <input
                  type="number"
                  name="salario"
                  value={formData.salario}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className={`w-full pl-8 pr-4 py-2.5 bg-white border rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200 ${
                    errors.salario ? 'border-red-300 bg-red-50/30' : 'border-gray-200'
                  }`}
                  placeholder="3000.00"
                />
              </div>
              {errors.salario && (
                <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {errors.salario}
                </p>
              )}
            </div>
          </div>

          {/* Fecha de Contratación */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Fecha de Contratación
            </label>
            <input
              type="date"
              name="fecha_contratacion"
              value={formData.fecha_contratacion}
              onChange={handleChange}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
            />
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
                    ¿Estás seguro de que deseas eliminar al empleado{' '}
                    <span className="font-bold text-red-600">{confirmDelete.nombre_completo}</span>?
                  </p>
                  <p className="text-sm text-gray-600 mt-2">
                    Esta acción no se puede deshacer. Si tiene un usuario asociado, también será desactivado.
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

export default Empleados;