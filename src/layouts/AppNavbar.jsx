import { useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import NotificationBell from '../components/NotificationBell';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

const FILES_URL = import.meta.env.VITE_FILES_URL;

export default function AppNavbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { appName, logoUrl } = useSettings();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-canvas/95 px-4 backdrop-blur-sm md:left-64 md:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Toggle navigation"
          className="rounded-xl p-2 text-text-muted hover:bg-surface-muted hover:text-text md:hidden"
        >
          <Icon name="menu" />
        </button>
        {logoUrl ? (
          <img src={`${FILES_URL}${logoUrl}`} alt={appName} className="h-8 w-8 rounded-xl object-cover" />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
            <Icon name="health_and_safety" size="20px" />
          </div>
        )}
        <span className="text-lg text-text">{appName}</span>
      </div>
      <div className="flex items-center gap-3">
        {(user?.role === 'user' || user?.role === 'doctor') && (
          <NotificationBell
            appointmentsPath={`/${user.role}/appointments`}
            notificationsPath={`/${user.role}/notifications`}
          />
        )}
        <span className="hidden text-sm text-text-muted sm:inline">{user?.name}</span>
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          <Icon name="logout" size="18px" />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}
