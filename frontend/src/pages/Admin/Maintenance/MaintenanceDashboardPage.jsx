import { lazy, Suspense } from 'react';
import './MaintenanceDashboardPage.css';

const ModuleComponent = lazy(() => import('../../../modules/AiMaintenanceModule.jsx'));

function MaintenanceDashboardPage() {
  return (
    <Suspense fallback={<div className="admin-module-loader">Đang tải module...</div>}>
      <ModuleComponent />
    </Suspense>
  );
}

export default MaintenanceDashboardPage;