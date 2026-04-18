import { lazy, Suspense } from 'react';
import './ReportsDashboardPage.css';

const ModuleComponent = lazy(() => import('../../../modules/ReportModule.jsx'));

function ReportsDashboardPage() {
  return (
    <Suspense fallback={<div className="admin-module-loader">Đang tải module...</div>}>
      <ModuleComponent />
    </Suspense>
  );
}

export default ReportsDashboardPage;