import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import ActivateAccountPage from './pages/ActivateAccountPage';
import AdminAttendancesPage from './pages/AdminAttendancesPage';
import AdminFormateursPage from './pages/AdminFormateursPage';
import AdminPlanCreatePage from './pages/AdminPlanCreatePage';
import AdminPlanningPage from './pages/AdminPlanningPage';
import AdminQrCodePage from './pages/AdminQrCodePage';
import AdminRoomsPage from './pages/AdminRoomsPage';
import AdminSettingsPage from './pages/AdminSettingsPage';
import FormateurDashboardPage from './pages/FormateurDashboardPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/activate" element={<ActivateAccountPage />} />

          <Route
            path="/admin-sgpfcinud"
            element={<Navigate to="/admin-sgpfcinud/formateurs" replace />}
          />
          <Route
            path="/admin-sgpfcinud/formateurs"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminFormateursPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-sgpfcinud/rooms"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminRoomsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-sgpfcinud/settings"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-sgpfcinud/qr-code"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminQrCodePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-sgpfcinud/attendances"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminAttendancesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-sgpfcinud/planning"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminPlanningPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-sgpfcinud/planning/new"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminPlanCreatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-sgpfcinud/profil"
            element={
              <ProtectedRoute requiredRole="admin">
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/formateur/dashboard"
            element={
              <ProtectedRoute requiredRole="formateur">
                <FormateurDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/formateur/profil"
            element={
              <ProtectedRoute requiredRole="formateur">
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
