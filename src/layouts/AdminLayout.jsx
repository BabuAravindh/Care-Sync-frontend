import AppLayout from './AppLayout';

const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/admin/doctors', label: 'Doctors', icon: 'stethoscope' },
  { to: '/admin/users', label: 'Users', icon: 'group' },
  { to: '/admin/appointments', label: 'Appointments', icon: 'calendar_month' },
  { to: '/admin/settings', label: 'Settings', icon: 'settings' },
];

export default function AdminLayout() {
  return <AppLayout links={LINKS} />;
}
