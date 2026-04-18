import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function ProtectedRoute({ children, requireAdmin = false }) {
  const auth = useAuth() || {};
  const user = auth.user || null;
  const loading = Boolean(auth.loading);
  
  // Wait for auth to load before deciding
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        background: '#0a0f1a',
        color: '#9ca3af'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(99, 102, 241, 0.3)',
            borderTopColor: '#6366f1',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }}></div>
          <p>Đang xác thực...</p>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // Check admin permission
  if (requireAdmin && user.role !== 'system_admin' && user.role !== 'admin' && user.role !== 'commander') {
    return <Navigate to="/app" replace />;
  }

  return children;
}

export default ProtectedRoute;
