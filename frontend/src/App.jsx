import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import PublicLayout from './components/PublicLayout.jsx';
import PublicHome from './pages/Homepage/PublicHome.jsx';
import MilitaryNewsPage from './pages/Homepage/MilitaryNewsPage.jsx';
import HistoryPage from './pages/Homepage/HistoryPage.jsx';
import EquipmentShowcasePage from './pages/Homepage/EquipmentShowcasePage.jsx';
import SoldierLifePage from './pages/Homepage/SoldierLifePage.jsx';
import RecruitmentPage from './pages/Homepage/RecruitmentPage.jsx';
import ContactPage from './pages/Homepage/ContactPage.jsx';
import ForcesPage from './pages/Homepage/ForcesPage.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './services/eventRouter.js';
import './services/centralSubscribers.js';
import './services/realtimeStatus.js';
import Overview from './pages/Admin/Overview.jsx';
import SoldierDashboardPage from './pages/Admin/Soldiers/SoldierDashboardPage.jsx';
import TrainingDashboardPage from './pages/Admin/Training/TrainingDashboardPage.jsx';
import EquipmentDashboardPage from './pages/Admin/Equipment/EquipmentDashboardPage.jsx';
import MaintenanceDashboardPage from './pages/Admin/Maintenance/MaintenanceDashboardPage.jsx';
import ReportsDashboardPage from './pages/Admin/Reports/ReportsDashboardPage.jsx';
import NotificationsPage from './pages/Admin/NotificationsPage.jsx';
import UserModule from './pages/Admin/UserModule.jsx';
import SystemLogModule from './pages/Admin/SystemLogModule.jsx';
import ProfilePage from './pages/Admin/ProfilePage.jsx';

import SettingsPage from './pages/Admin/SettingsPage.jsx';

// Portal imports
import PortalLayout from './pages/Portal/PortalLayout.jsx';
import PortalDashboard from './pages/Portal/PortalDashboard.jsx';
import PortalTrainingSchedule from './pages/Portal/PortalTrainingSchedule.jsx';
import PortalTrainingResults from './pages/Portal/PortalTrainingResults.jsx';
import PortalHealthPage from './pages/Portal/PortalHealthPage.jsx';
import PortalDutyPage from './pages/Portal/PortalDutyPage.jsx';
import PortalEquipmentPage from './pages/Portal/PortalEquipmentPage.jsx';
import PortalRequestsPage from './pages/Portal/PortalRequestsPage.jsx';
import PortalNotificationsPage from './pages/Portal/PortalNotificationsPage.jsx';
import PortalActivityPage from './pages/Portal/PortalActivityPage.jsx';
import PortalProfilePage from './pages/Portal/ProfilePage.jsx';
import PortalPersonalInfoPage from './pages/Portal/PortalPersonalInfoPage.jsx';
import { applySystemSettings, readSystemSettings, SETTINGS_STORAGE_KEY, SYSTEM_SETTINGS_EVENT } from './utils/systemSettings.js';

const SoldierModule = lazy(() => import('./modules/SoldierModule.jsx'));
const EquipmentModule = lazy(() => import('./modules/EquipmentModule.jsx'));
const AiMaintenanceModule = lazy(() => import('./modules/AiMaintenanceModule.jsx'));
const TrainingOpsModule = lazy(() => import('./modules/TrainingOpsModule.jsx'));
const ReportModule = lazy(() => import('./modules/ReportModule.jsx'));

function AdminModuleFallback() {
  return <div className="admin-module-loader">Đang tải module...</div>;
}

function withLazyModule(Component) {
  return (
    <Suspense fallback={<AdminModuleFallback />}>
      <Component />
    </Suspense>
  );
}

function App() {
  useEffect(() => {
    const syncSettings = (nextSettings) => {
      applySystemSettings(nextSettings || readSystemSettings(), { broadcast: false });
    };

    const handleSettingsEvent = (event) => {
      syncSettings(event.detail);
    };

    const handleStorage = (event) => {
      if (!event.key || event.key === SETTINGS_STORAGE_KEY) {
        syncSettings();
      }
    };

    syncSettings();
    window.addEventListener(SYSTEM_SETTINGS_EVENT, handleSettingsEvent);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(SYSTEM_SETTINGS_EVENT, handleSettingsEvent);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return (
    <AuthProvider>
      <Routes>
        {/* Public Pages with military layout */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<PublicHome />} />
          <Route path="/tin-tuc-quan-su" element={<MilitaryNewsPage />} />
          <Route path="/lich-su-truyen-thong" element={<HistoryPage />} />
          <Route path="/trang-bi-khi-tai" element={<EquipmentShowcasePage />} />
          <Route path="/doi-song-chien-si" element={<SoldierLifePage />} />
          <Route path="/luc-luong" element={<ForcesPage />} />
          <Route path="/tuyen-sinh" element={<RecruitmentPage />} />
          <Route path="/lien-he" element={<ContactPage />} />
        </Route>
        
        {/* Personal Portal — accessible to all authenticated users */}
        <Route
          path="/app"
          element={(
            <ProtectedRoute>
              <PortalLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<PortalDashboard />} />
          <Route path="personal-info" element={<PortalPersonalInfoPage />} />
          <Route path="profile" element={<PortalProfilePage />} />
          <Route path="account-security" element={<PortalProfilePage />} />
          <Route path="training-schedule" element={<PortalTrainingSchedule />} />
          <Route path="training-results" element={<PortalTrainingResults />} />
          <Route path="health" element={<PortalHealthPage />} />
          <Route path="duty" element={<PortalDutyPage />} />
          <Route path="equipment" element={<PortalEquipmentPage />} />
          <Route path="requests" element={<PortalRequestsPage />} />
          <Route path="notifications" element={<PortalNotificationsPage />} />
          <Route path="activity" element={<PortalActivityPage />} />
        </Route>

        {/* Admin Management — admin-only, heavy management modules */}
        <Route
          path="/admin"
          element={(
            <ProtectedRoute requireAdmin={true}>
              <DashboardLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<Overview />} />
          <Route path="soldiers" element={<SoldierDashboardPage />} />
          <Route path="soldiers/:section" element={withLazyModule(SoldierModule)} />
          <Route path="training" element={<TrainingDashboardPage />} />
          <Route path="training/:section" element={withLazyModule(TrainingOpsModule)} />
          <Route path="equipment" element={<EquipmentDashboardPage />} />
          <Route path="equipment/:section" element={withLazyModule(EquipmentModule)} />
          <Route path="ai-maintenance" element={<MaintenanceDashboardPage />} />
          <Route path="ai-maintenance/:section" element={withLazyModule(AiMaintenanceModule)} />
          <Route path="reports" element={<ReportsDashboardPage />} />
          <Route path="reports/:section" element={withLazyModule(ReportModule)} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="profile" element={<ProfilePage showAccountSecurity={true} />} />
          <Route path="users" element={<UserModule />} />
          <Route path="logs" element={<SystemLogModule />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        <Route path="*" element={<PublicLayout />}>
          <Route path="*" element={<PublicHome />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
