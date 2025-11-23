/**
 * Componente para proteger rutas
 * Redirige al login si no está autenticado
 */

import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { isAuthenticated, loading, isAdmin } = useAuth();

  // Mostrar loading mientras verifica autenticación
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // No autenticado - redirigir a login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Requiere admin pero no lo es
  if (requireAdmin && !isAdmin()) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">403</h1>
          <p className="text-xl text-gray-600">Acceso denegado</p>
          <p className="text-gray-500 mt-2">No tienes permisos para acceder a esta página</p>
        </div>
      </div>
    );
  }

  // Todo bien - mostrar contenido
  return children;
};

export default ProtectedRoute;