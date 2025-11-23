import { useAuth } from '../../context/AuthContext';
import veraxLogo from '../../assets/verax_logo.png';
const Navbar = ({ toggleSidebar }) => {
  const { user, logout } = useAuth();

  return (
    <nav className="fixed top-0 z-50 w-full bg-gradient-to-r from-white via-teal-50/30 to-white border-b border-gray-200/50 shadow-md backdrop-blur-sm">
      <div className="px-4 py-3 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Sección Izquierda */}
          <div className="flex items-center gap-4">
            {/* Botón hamburguesa móvil */}
            <button
              onClick={toggleSidebar}
              className="p-2.5 text-gray-700 rounded-xl lg:hidden hover:bg-teal-50 hover:text-[#16C79A] transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm hover:shadow"
              aria-label="Toggle sidebar"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Logo y título */}
            <div className="flex items-center gap-3">
              
                <img src={veraxLogo} alt="Mi Logo" className="w-12 h-12 object-contain transition-all duration-300 hover:scale-150"/>
             
              <div className="hidden sm:block">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-[#19456B] via-[#16C79A] to-[#19456B] bg-clip-text text-transparent">
                  VERAX
                </h1>
              </div>
            </div>
          </div>

          {/* Sección Derecha */}
          <div className="flex items-center gap-3">
            {/* Botón de notificaciones (opcional) */}
            <button 
              className="hidden md:flex p-2.5 text-gray-600 rounded-xl hover:bg-teal-50 hover:text-[#16C79A] transition-all duration-200 hover:scale-105 active:scale-95 relative shadow-sm hover:shadow"
              title="Notificaciones"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {/* Badge de notificación */}
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-gradient-to-br from-[#16C79A] to-[#19456B] rounded-full ring-2 ring-white animate-pulse"></span>
            </button>

            {/* Botón de configuración (opcional) */}
            <button 
              className="hidden md:flex p-2.5 text-gray-600 rounded-xl hover:bg-teal-50 hover:text-[#16C79A] transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm hover:shadow"
              title="Configuración"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>

            {/* Separador */}
            <div className="hidden md:block w-px h-8 bg-gradient-to-b from-transparent via-gray-300 to-transparent"></div>

            {/* Información del usuario */}
            <div className="hidden sm:flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">
                  {user?.nombre_completo}
                </p>
                <p className="text-xs text-gray-500 flex items-center justify-end gap-1">
                  <span className="w-1.5 h-1.5 bg-gradient-to-br from-[#16C79A] to-emerald-600 rounded-full animate-pulse"></span>
                  {user?.rol?.nombre_rol}
                </p>
              </div>

              {/* Avatar */}
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#16C79A] to-[#19456B] flex items-center justify-center text-white text-sm font-bold shadow-lg shadow-teal-500/40 ring-2 ring-teal-100 hover:ring-teal-200 transition-all duration-300 hover:scale-105">
                  {user?.nombres?.charAt(0)}{user?.apellidos?.charAt(0)}
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-gradient-to-br from-[#16C79A] to-emerald-600 rounded-full ring-2 ring-white"></span>
              </div>
            </div>

            {/* Avatar móvil */}
            <div className="sm:hidden relative">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#16C79A] to-[#19456B] flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-teal-500/40">
                {user?.nombres?.charAt(0)}{user?.apellidos?.charAt(0)}
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-gradient-to-br from-[#16C79A] to-emerald-600 rounded-full ring-2 ring-white"></span>
            </div>

            {/* Botón de logout */}
            <button
              onClick={logout}
              className="p-2.5 text-gray-600 rounded-xl hover:bg-red-50 hover:text-red-600 transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm hover:shadow"
              title="Cerrar sesión"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;