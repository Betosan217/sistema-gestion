/**
 * Componente para proteger rutas
 * Redirige al login si no está autenticado
 * Soporta control de acceso por roles
 */

import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, requireAdmin = false, rolesPermitidos = null }) => {
  const { isAuthenticated, loading, isAdmin, user } = useAuth();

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

  const idRolUsuario = user?.rol?.id_rol;

  // Sistema antiguo: requireAdmin (mantener compatibilidad)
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

  // Sistema nuevo: rolesPermitidos por ID
  if (rolesPermitidos && !rolesPermitidos.includes(idRolUsuario)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">403</h1>
          <p className="text-xl text-gray-600">Acceso denegado</p>
          <p className="text-gray-500 mt-2">No tienes permisos para acceder a esta página</p>
          <button
            onClick={() => window.history.back()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Volver
          </button>
        </div>
      </div>
    );
  }

  // Todo bien - mostrar contenido
  return children;
};

export default ProtectedRoute;