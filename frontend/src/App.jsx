import { useState, useEffect } from 'react';
import {  HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import Layout from './components/layout/Layout';
import Login from './pages/auth/Login';
import Dashboard from './pages/dashboard/Dashboard';
import Categorias from './pages/categorias/Categorias';
import Clientes from './pages/clientes/Clientes';
import Proveedores from './pages/proveedores/Proveedores';
import Empleados from './pages/empleados/Empleados'
import Productos from './pages/productos/Productos';
import Compras from './pages/compras/Compras';
import Ventas from './pages/ventas/Ventas';
import Caja from './pages/caja/Caja';
import Reportes from './pages/reportes/Reportes';
import POS from './pages/pos/Pos';
import InitialSetup from './pages/config/InitialSetup';
import api from './services/api';

function App() {
  const [isConfigured, setIsConfigured] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkConfig();
  }, []);

  const checkConfig = async () => {
    try {
      const response = await api.get('/api/config/check');
      setIsConfigured(response.data.configured);
    } catch (error) {
      console.error('Error al verificar configuración:', error);
      setIsConfigured(false);
    } finally {
      setLoading(false);
    }
  };

  const handleConfigComplete = () => {
  
  setIsConfigured(true);
  setLoading(false);
};

  // Pantalla de carga
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-700 font-medium text-lg">Iniciando Verax...</p>
        </div>
      </div>
    );
  }

  // Si no está configurado, mostrar pantalla de configuración inicial
  if (!isConfigured) {
    return <InitialSetup onConfigComplete={handleConfigComplete} />;
  }

  // Aplicación normal (ya configurada)
  return (
    <HashRouter>
      <AuthProvider>
        <Routes>
          {/* Ruta pública */}
          <Route path="/login" element={<Login />} />

          {/* ==================== RUTAS PARA ADMIN Y EMPLEADO ==================== */}
          
          {/* Dashboard - Admin y Empleado */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute rolesPermitidos={[1, 2]}>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* POS - Admin y Empleado */}
          <Route 
            path="/pos" 
            element={
              <ProtectedRoute rolesPermitidos={[1, 2]}>
                <Layout>
                  <POS />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* Productos - Admin y Empleado */}
          <Route 
            path="/productos" 
            element={
              <ProtectedRoute rolesPermitidos={[1, 2]}>
                <Layout>
                  <Productos />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* Clientes - Admin y Empleado */}
          <Route
            path="/clientes"
            element={
              <ProtectedRoute rolesPermitidos={[1, 2]}>
                <Layout>
                  <Clientes />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Ventas - Admin y Empleado */}
          <Route 
            path="/ventas" 
            element={
              <ProtectedRoute rolesPermitidos={[1, 2]}>
                <Layout>
                  <Ventas />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* Caja - Admin y Empleado */}
          <Route 
            path="/caja" 
            element={
              <ProtectedRoute rolesPermitidos={[1, 2]}>
                <Layout>
                  <Caja />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* ==================== RUTAS SOLO PARA ADMIN ==================== */}

          {/* Categorías - Solo Admin */}
          <Route
            path="/categorias"
            element={
              <ProtectedRoute rolesPermitidos={[1]}>
                <Layout>
                  <Categorias />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Proveedores - Solo Admin */}
          <Route 
            path="/proveedores" 
            element={
              <ProtectedRoute rolesPermitidos={[1]}>
                <Layout>
                  <Proveedores />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* Empleados - Solo Admin */}
          <Route 
            path="/empleados" 
            element={
              <ProtectedRoute rolesPermitidos={[1]}>
                <Layout>
                  <Empleados />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* Compras - Solo Admin */}
          <Route 
            path="/compras" 
            element={
              <ProtectedRoute rolesPermitidos={[1]}>
                <Layout>
                  <Compras />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* Reportes - Solo Admin */}
          <Route 
            path="/reportes" 
            element={
              <ProtectedRoute rolesPermitidos={[1]}>
                <Layout>
                  <Reportes />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* Redirecciones */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </HashRouter>
  );
}

export default App;