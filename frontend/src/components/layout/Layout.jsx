/**
 * Layout principal
 * Wrapper que contiene Navbar, Sidebar y el contenido
 */

import { useState } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <Navbar toggleSidebar={toggleSidebar} />
      <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />

      {/* Contenido principal */}
      <div className="p-4 lg:ml-64 mt-14">
        <div className="mt-4">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Layout;