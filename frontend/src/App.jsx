import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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

function App() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}

export default App;