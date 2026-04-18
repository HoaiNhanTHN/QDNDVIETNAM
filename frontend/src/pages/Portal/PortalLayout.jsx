import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import PortalSidebar from './PortalSidebar.jsx';
import PortalHeader from './PortalHeader.jsx';
import './PortalLayout.css';

function PortalLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleSidebar = () => setSidebarCollapsed(c => !c);
  const toggleMobileSidebar = () => setMobileSidebarOpen(o => !o);
  const closeMobileSidebar = () => setMobileSidebarOpen(false);

  return (
    <div className={`portal-shell${sidebarCollapsed ? ' portal-shell--collapsed' : ''}`}>
      <PortalSidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={closeMobileSidebar}
      />
      {mobileSidebarOpen && <div className="portal-overlay" onClick={closeMobileSidebar} />}
      <main className="portal-main">
        <PortalHeader
          onToggleSidebar={toggleSidebar}
          onToggleMobile={toggleMobileSidebar}
        />
        <div className="portal-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default PortalLayout;
