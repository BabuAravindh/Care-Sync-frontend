import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import RegisterDoctorPage from './pages/auth/RegisterDoctorPage';
import NotFound from './pages/NotFound';
import ProtectedRoute, { homeFor } from './routes/ProtectedRoute';
import DoctorGate from './routes/DoctorGate';
import { useAuth } from './context/AuthContext';
import UserLayout from './layouts/UserLayout';
import DoctorLayout from './layouts/DoctorLayout';
import AdminLayout from './layouts/AdminLayout';
import DoctorProfilePage from './pages/doctor/DoctorProfilePage';
import DoctorSlotsPage from './pages/doctor/DoctorSlotsPage';
import AdminDoctorsPage from './pages/admin/AdminDoctorsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import UserDoctorsPage from './pages/user/UserDoctorsPage';
import UserDoctorDetailPage from './pages/user/UserDoctorDetailPage';
import UserAppointmentsPage from './pages/user/UserAppointmentsPage';
import DoctorAppointmentsPage from './pages/doctor/DoctorAppointmentsPage';
import UserPrescriptionsPage from './pages/user/UserPrescriptionsPage';
import NotificationsPage from './pages/NotificationsPage';
import UserDashboardPage from './pages/user/UserDashboardPage';
import DoctorDashboardPage from './pages/doctor/DoctorDashboardPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminAppointmentsPage from './pages/admin/AdminAppointmentsPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? homeFor(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/register-doctor" element={<RegisterDoctorPage />} />

      <Route
        element={
          <ProtectedRoute roles={['user']}>
            <UserLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/user" element={<UserDashboardPage />} />
        <Route path="/user/doctors" element={<UserDoctorsPage />} />
        <Route path="/user/doctors/:id" element={<UserDoctorDetailPage />} />
        <Route path="/user/appointments" element={<UserAppointmentsPage />} />
        <Route path="/user/prescriptions" element={<UserPrescriptionsPage />} />
        <Route path="/user/notifications" element={<NotificationsPage />} />
      </Route>

      <Route
        element={
          <ProtectedRoute roles={['doctor']}>
            <DoctorGate>
              <DoctorLayout />
            </DoctorGate>
          </ProtectedRoute>
        }
      >
        <Route path="/doctor" element={<DoctorDashboardPage />} />
        <Route path="/doctor/profile" element={<DoctorProfilePage />} />
        <Route path="/doctor/slots" element={<DoctorSlotsPage />} />
        <Route path="/doctor/appointments" element={<DoctorAppointmentsPage />} />
        <Route path="/doctor/notifications" element={<NotificationsPage />} />
      </Route>

      <Route
        element={
          <ProtectedRoute roles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/doctors" element={<AdminDoctorsPage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/appointments" element={<AdminAppointmentsPage />} />
        <Route path="/admin/settings" element={<AdminSettingsPage />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
