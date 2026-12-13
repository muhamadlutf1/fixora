import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { RegistrationPage } from './pages/RegistrationPage';
import { RequestTicketPage } from './pages/RequestTicketPage';
import { TicketDetailPage } from './pages/TicketDetailPage';
import { TicketHistoryPage } from './pages/TicketHistoryPage';
import { TicketStatusPage } from './pages/TicketStatusPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegistrationPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/tickets/create" element={<RequestTicketPage />} />
      <Route path="/tickets/status" element={<TicketStatusPage />} />
      <Route path="/tickets/history" element={<TicketHistoryPage />} />
      <Route path="/tickets/:ticketId" element={<TicketDetailPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
