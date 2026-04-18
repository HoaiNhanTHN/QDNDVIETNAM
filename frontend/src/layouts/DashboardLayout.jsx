import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar/Sidebar.jsx';
import Header from '../components/Header/Header.jsx';

function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleSidebar = () => setSidebarCollapsed((prev) => !prev);
  const toggleMobileSidebar = () => setMobileSidebarOpen((prev) => !prev);
  const closeMobileSidebar = () => setMobileSidebarOpen(false);

  return (
    <div className={`dashboard-shell${sidebarCollapsed ? ' dashboard-shell--collapsed' : ''}`}>
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={closeMobileSidebar}
      />
      {mobileSidebarOpen && <div className="dashboard-shell__overlay" onClick={closeMobileSidebar} />}
      <main className="main-panel">
        <Header onToggleSidebar={toggleSidebar} onToggleMobile={toggleMobileSidebar} />
        <div className="content-shell">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default DashboardLayout;
