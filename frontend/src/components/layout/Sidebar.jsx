/**
 * Sidebar de navegación
 * Menú lateral con opciones según el rol del usuario
 */

import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { user, isAdmin, isEmpleado } = useAuth();

  // Estilos para ocultar el scrollbar
  const scrollbarHideStyle = {
    scrollbarWidth: 'none', // Firefox
    msOverflowStyle: 'none', // IE y Edge
  };

  const menuItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
      rolesPermitidos: [1, 2] // Admin y Empleado
    },
    {
      name: 'POS',
      path: '/pos',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      rolesPermitidos: [1, 2] // Admin y Empleado
    },
    {
      name: 'Productos',
      path: '/productos',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      rolesPermitidos: [1, 2] // Admin y Empleado
    },
    {
      name: 'Categorías',
      path: '/categorias',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
        </svg>
      ),
      rolesPermitidos: [1] // Solo Admin
    },
    {
      name: 'Clientes',
      path: '/clientes',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      rolesPermitidos: [1, 2] // Admin y Empleado
    },
    {
      name: 'Proveedores',
      path: '/proveedores',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
        </svg>
      ),
      rolesPermitidos: [1] // Solo Admin
    },
    {
      name: 'Empleados',
      path: '/empleados',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      rolesPermitidos: [1] // Solo Admin
    },
    {
      name: 'Compras',
      path: '/compras',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      rolesPermitidos: [1] // Solo Admin
    },
    {
      name: 'Ventas',
      path: '/ventas',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      rolesPermitidos: [1, 2] // Admin y Empleado
    },
    {
      name: 'Caja',
      path: '/caja',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      rolesPermitidos: [1, 2] // Admin y Empleado
    },
    {
      name: 'Reportes',
      path: '/reportes',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      rolesPermitidos: [1] // Solo Admin
    }
  ];

  // Filtrar menú según el rol del usuario
  const filteredMenu = menuItems.filter(item => {
    const idRolUsuario = user?.rol?.id_rol;
    return item.rolesPermitidos.includes(idRolUsuario);
  });

  return (
    <>
      {/* Overlay para móvil */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-gray-900/60 backdrop-blur-sm lg:hidden transition-all duration-300"
          onClick={toggleSidebar}
        ></div>
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 w-64 h-screen pt-20 transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } bg-gradient-to-b from-white via-teal-50/20 to-white border-r border-gray-200/70 lg:translate-x-0 shadow-xl lg:shadow-none`}
      >
        <div 
          className="h-full px-4 pb-6 overflow-y-auto"
          style={scrollbarHideStyle}
        >
          <style>
            {`
              .h-full.px-4::-webkit-scrollbar {
                display: none;
              }
            `}
          </style>
          {/* Etiqueta de MENÚ */}
          <div className="mb-3 mt-1">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider px-2 flex items-center gap-2">
              <span className="w-6 h-px bg-gradient-to-r from-transparent via-[#16C79A] to-transparent"></span>
              Menú
              <span className="flex-1 h-px bg-gradient-to-r from-[#16C79A] to-transparent"></span>
            </span>
          </div>

          {/* Lista de navegación */}
          <ul className="space-y-1">
            {filteredMenu.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 group ${
                      isActive
                        ? 'bg-gradient-to-r from-[#16C79A] to-[#19456B] text-white shadow-lg shadow-teal-500/30 scale-105'
                        : 'text-gray-600 hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 hover:text-[#19456B] hover:shadow-sm hover:scale-102'
                    }`
                  }
                  onClick={() => {
                    // Cerrar sidebar en móvil al hacer click
                    if (window.innerWidth < 1024) {
                      toggleSidebar();
                    }
                  }}
                >
                  <span className="flex-shrink-0 transition-transform duration-200 group-hover:scale-110">
                    {item.icon}
                  </span>
                  <span className="flex-1 text-sm">{item.name}</span>
                  <span className="w-1 h-1 rounded-full bg-current opacity-0 group-hover:opacity-100 transition-opacity duration-200"></span>
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Información del usuario (opcional) */}
          {user && (
            <div className="mt-2 pt-2 border-t border-gray-200/70">
              <div className="px-2">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="w-6 h-px bg-gradient-to-r from-transparent via-[#16C79A] to-transparent"></span>
                  Usuario
                  <span className="flex-1 h-px bg-gradient-to-r from-[#16C79A] to-transparent"></span>
                </p>
                <div className="bg-gradient-to-br from-teal-50 via-cyan-50 to-teal-50 rounded-xl p-3 border border-teal-100/50 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#16C79A] to-[#19456B] flex items-center justify-center text-white text-sm font-bold shadow-md">
                      {user.nombres?.charAt(0)}{user.apellidos?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {user.nombres} {user.apellidos}
                      </p>
                      <p className="text-xs text-[#19456B] font-medium flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-teal-600 rounded-full"></span>
                        {user.rol?.nombre_rol || 'Sin rol'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;