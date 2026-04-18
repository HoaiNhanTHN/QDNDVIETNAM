import { lazy, Suspense } from 'react';
import './TrainingDashboardPage.css';

const ModuleComponent = lazy(() => import('../../../modules/TrainingOpsModule.jsx'));

function TrainingDashboardPage() {
  return (
    <Suspense fallback={<div className="admin-module-loader">Đang tải module...</div>}>
      <ModuleComponent />
    </Suspense>
  );
}

export default TrainingDashboardPage;