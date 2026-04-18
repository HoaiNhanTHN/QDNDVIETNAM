import { lazy, Suspense } from 'react';
import './SoldierDashboardPage.css';

const ModuleComponent = lazy(() => import('../../../modules/SoldierModule.jsx'));

function SoldierDashboardPage() {
  return (
    <Suspense fallback={<div className="admin-module-loader">Đang tải module...</div>}>
      <ModuleComponent />
    </Suspense>
  );
}

export default SoldierDashboardPage;