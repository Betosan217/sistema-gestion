/**
 * Context de Autenticación
 * Maneja el estado global del usuario autenticado y el token JWT
 */

import { createContext, useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Cargar usuario del localStorage al iniciar
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  // ✅ FIX: Guardar token y usuario con timing correcto
  const login = async (tokenData, userData) => {
    // 1. Guardar en localStorage PRIMERO
    localStorage.setItem('token', tokenData);
    localStorage.setItem('user', JSON.stringify(userData));
    
    // 2. Actualizar estado
    setToken(tokenData);
    setUser(userData);
    
    // 3. Esperar un momento para asegurar que todo se guardó
    await new Promise(resolve => setTimeout(resolve, 50));
    
    // 4. AHORA SÍ navegar
    navigate('/dashboard');
  };

  // Cerrar sesión
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    navigate('/login');
  };

  // Verificar si es administrador
  const isAdmin = () => {
    return user?.rol?.id_rol === 1;
  };

  // Verificar si es empleado o admin
  const isEmpleado = () => {
    return user?.rol?.id_rol === 2 || user?.rol?.id_rol === 1;
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAdmin,
    isEmpleado,
    isAuthenticated: !!token
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Hook personalizado para usar el contexto
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};