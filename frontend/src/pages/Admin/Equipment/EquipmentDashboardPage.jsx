import { lazy, Suspense } from 'react';
import './EquipmentDashboardPage.css';

const ModuleComponent = lazy(() => import('../../../modules/EquipmentModule.jsx'));

function EquipmentDashboardPage() {
  return (
    <Suspense fallback={<div className="admin-module-loader">Đang tải module...</div>}>
      <ModuleComponent />
    </Suspense>
  );
}

export default EquipmentDashboardPage;