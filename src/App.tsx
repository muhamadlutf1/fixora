import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegistrationPage } from './pages/RegistrationPage';
import { RequestTicketPage } from './pages/RequestTicketPage';
import { SettingsPage } from './pages/SettingsPage';
import { TicketDetailPage } from './pages/TicketDetailPage';
import { TicketHistoryPage } from './pages/TicketHistoryPage';
import { TicketStatusPage } from './pages/TicketStatusPage';
import { UserManagementPage } from './pages/UserManagementPage';

export default function App() {
  const { user, loading, error } = useAuth();

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-500">Memeriksa sesi...</p>;
  }

  if (error) {
    return (
      <main className="mx-auto max-w-lg p-8 text-center">
        <p role="alert" className="text-sm text-red-700">
          Sesi tidak dapat diverifikasi: {error}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-[#0b69d1] px-4 py-2 text-sm font-semibold text-white"
        >
          Coba lagi
        </button>
      </main>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <RegistrationPage />} />
      <Route path="/dashboard" element={user ? <DashboardPage /> : <Navigate to="/login" replace />} />
      <Route
        path="/tickets/create"
        element={
          user && (user.role === 'EMPLOYEE' || user.role === 'SUPER_ADMIN')
            ? <RequestTicketPage />
            : user
              ? <Navigate to="/dashboard" replace />
              : <Navigate to="/login" replace />
        }
      />
      <Route path="/tickets/status" element={user ? <TicketStatusPage /> : <Navigate to="/login" replace />} />
      <Route path="/tickets/history" element={user ? <TicketHistoryPage /> : <Navigate to="/login" replace />} />
      <Route path="/tickets/:ticketId" element={user ? <TicketDetailPage /> : <Navigate to="/login" replace />} />
      <Route path="/settings" element={user ? <SettingsPage /> : <Navigate to="/login" replace />} />
      <Route path="/profile" element={user ? <ProfilePage /> : <Navigate to="/login" replace />} />
      <Route
        path="/users"
        element={
          user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')
            ? <UserManagementPage />
            : user
              ? <Navigate to="/dashboard" replace />
              : <Navigate to="/login" replace />
        }
      />
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
