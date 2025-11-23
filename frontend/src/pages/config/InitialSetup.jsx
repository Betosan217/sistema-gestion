import React, { useState } from 'react';
import api from '../../services/api';

const InitialSetup = ({ onConfigComplete }) => {
  const [step, setStep] = useState('check'); // 'check' | 'configure' | 'no-sql'
  const [formData, setFormData] = useState({
    db_server: 'localhost',
    db_name: 'sistema_gestion_db',
    db_user: 'sa',
    db_password: '',
    db_driver: 'ODBC Driver 17 for SQL Server',
    groq_api_key: ''
  });

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSQLChoice = (hasSql) => {
    if (hasSql) {
      setStep('configure');
    } else {
      setStep('no-sql');
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setTestResult(null);
  };

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);

    try {
      const response = await api.post('/api/config/test', formData);
      setTestResult({ success: true, message: 'Conexión exitosa ✓' });
    } catch (error) {
      setTestResult({ 
        success: false, 
        message: error.response?.data?.message || 'Error de conexión' 
      });
    } finally {
      setTesting(false);
    }
  };

  const saveConfig = async () => {
    if (!testResult?.success) {
      alert('Por favor, prueba la conexión antes de guardar');
      return;
    }

    setSaving(true);
    try {
      await api.post('/api/config/save', formData);
      alert('Configuración guardada exitosamente. Verax se iniciará ahora.');
      onConfigComplete();
    } catch (error) {
      alert('Error al guardar: ' + (error.response?.data?.message || 'Error desconocido'));
    } finally {
      setSaving(false);
    }
  };

  // Pantalla inicial: ¿Tiene SQL Server?
  if (step === 'check') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-white via-teal-50/20 to-white flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200/70 p-10 max-w-lg w-full">
          <div className="text-center mb-6">
            {/* Icono de servidor */}
            <div className="mx-auto w-20 h-20 bg-gradient-to-br from-[#16C79A] to-[#19456B] rounded-2xl flex items-center justify-center mb-4 shadow-lg">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
              </svg>
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-[#19456B] to-[#16C79A] bg-clip-text text-transparent mb-3">
              Bienvenido a Verax
            </h1>
            <p className="text-gray-600 text-lg">
              Sistema de Gestión Empresarial
            </p>
          </div>

          <div className="mb-8 p-4 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-xl border border-teal-100/50">
            <p className="text-gray-700 font-medium text-center">
              ¿Tienes SQL Server instalado en este equipo?
            </p>
          </div>

          <div className="space-y-4">
            <button
              onClick={() => handleSQLChoice(true)}
              className="w-full bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white py-4 rounded-xl font-semibold text-lg hover:shadow-lg hover:shadow-teal-500/30 transition-all duration-200 flex items-center justify-center gap-2 group"
            >
              <svg className="w-6 h-6 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Sí, tengo SQL Server
            </button>

            <button
              onClick={() => handleSQLChoice(false)}
              className="w-full bg-gray-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-gray-700 transition-all duration-200 flex items-center justify-center gap-2 group"
            >
              <svg className="w-6 h-6 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              No, necesito instalarlo
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla: No tiene SQL Server
  if (step === 'no-sql') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-white via-red-50/20 to-white flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200/70 p-10 max-w-lg w-full">
          <div className="text-center mb-6">
            {/* Icono de error */}
            <div className="mx-auto w-20 h-20 bg-gradient-to-br from-red-500 to-orange-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-gray-800 mb-3">
              SQL Server Requerido
            </h2>
          </div>

          <div className="space-y-4 mb-8">
            <p className="text-gray-700 text-center">
              Verax requiere <strong className="text-[#19456B]">SQL Server</strong> para funcionar.
            </p>

            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 p-4 rounded-xl border border-blue-100/50">
              <p className="text-sm font-semibold text-blue-900 mb-2">
                📥 Descarga SQL Server Express (Gratis):
              </p>
              <a
                href="https://www.microsoft.com/es-es/sql-server/sql-server-downloads"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline text-sm break-all"
              >
                https://www.microsoft.com/es-es/sql-server/sql-server-downloads
              </a>
            </div>

            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-4 rounded-xl border border-yellow-100/50">
              <p className="text-sm font-semibold text-yellow-900 mb-2">
                📥 Descarga ODBC Driver 17:
              </p>
              <a
                href="https://learn.microsoft.com/en-us/sql/connect/odbc/download-odbc-driver-for-sql-server"
                target="_blank"
                rel="noopener noreferrer"
                className="text-yellow-700 hover:underline text-sm break-all"
              >
                https://learn.microsoft.com/sql/connect/odbc/download
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-center text-gray-600 text-sm">
              Después de instalar, reinicia Verax
            </p>
            <button
              onClick={() => window.close()}
              className="w-full bg-red-600 text-white py-3 rounded-xl font-semibold hover:bg-red-700 transition-all duration-200"
            >
              Cerrar Verax
            </button>
            <button
              onClick={() => setStep('check')}
              className="w-full bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-300 transition-all duration-200"
            >
              ← Volver
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla: Configuración de Base de Datos
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-teal-50/20 to-white flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200/70 p-8 max-w-2xl w-full">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-[#16C79A] to-[#19456B] rounded-xl flex items-center justify-center mb-4 shadow-lg">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-[#19456B] to-[#16C79A] bg-clip-text text-transparent mb-2">
            Configuración de Base de Datos
          </h1>
          <p className="text-gray-600">
            Ingresa los datos de conexión a SQL Server
          </p>
        </div>

        <div className="space-y-4">
          {/* Servidor */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Servidor SQL Server
            </label>
            <input
              type="text"
              name="db_server"
              value={formData.db_server}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              placeholder="localhost"
            />
          </div>

          {/* Base de datos */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Nombre de Base de Datos
            </label>
            <input
              type="text"
              name="db_name"
              value={formData.db_name}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              placeholder="sistema_gestion_db"
            />
          </div>

          {/* Usuario */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Usuario SQL
            </label>
            <input
              type="text"
              name="db_user"
              value={formData.db_user}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              placeholder="sa"
            />
          </div>

          {/* Contraseña */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Contraseña SQL
            </label>
            <input
              type="password"
              name="db_password"
              value={formData.db_password}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              placeholder="••••••••"
            />
          </div>

          {/* API Key Groq (Opcional) */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Groq API Key (Opcional)
            </label>
            <input
              type="text"
              name="groq_api_key"
              value={formData.groq_api_key}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16C79A] focus:border-transparent transition-all duration-200"
              placeholder="gsk_..."
            />
          </div>

          {/* Resultado del test */}
          {testResult && (
            <div className={`flex items-center gap-3 p-4 rounded-xl shadow-sm ${
              testResult.success 
                ? 'bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200/50 text-green-800' 
                : 'bg-gradient-to-r from-red-50 to-orange-50 border border-red-200/50 text-red-800'
            }`}>
              <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {testResult.success ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                )}
              </svg>
              <span className="font-medium">{testResult.message}</span>
            </div>
          )}

          {/* Botones */}
          <div className="flex gap-4 pt-4">
            <button
              onClick={() => setStep('check')}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-300 transition-all duration-200"
            >
              ← Volver
            </button>

            <button
              onClick={testConnection}
              disabled={testing}
              className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-xl font-medium hover:shadow-lg hover:shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {testing ? 'Probando...' : 'Probar Conexión'}
            </button>

            <button
              onClick={saveConfig}
              disabled={!testResult?.success || saving}
              className="flex-1 bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white py-3 rounded-xl font-medium hover:shadow-lg hover:shadow-teal-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {saving ? 'Guardando...' : 'Guardar y Continuar'}
            </button>
          </div>
        </div>

        <div className="mt-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-lg border border-teal-100/50">
            <svg className="w-5 h-5 text-[#16C79A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm text-gray-600">
              La configuración se guardará de forma segura en tu equipo
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InitialSetup;