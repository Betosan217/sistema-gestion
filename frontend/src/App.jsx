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

          {/* Rutas protegidas con Layout */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/categorias"
            element={
              <ProtectedRoute requireAdmin={true}>
                <Layout>
                  <Categorias />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/clientes"
            element={
              <ProtectedRoute>
                <Layout>
                  <Clientes />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route 
            path="/proveedores" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Proveedores />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/empleados" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Empleados />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/productos" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Productos />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/compras" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Compras />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/ventas" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Ventas />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/caja" 
            element={
              <ProtectedRoute>
                <Layout>
                  <Caja />
                </Layout>
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/reportes" 
              element={
              <ProtectedRoute>
                <Layout>
                  <Reportes />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/pos" 
              element={
              <ProtectedRoute>
                <Layout>
                  <POS />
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