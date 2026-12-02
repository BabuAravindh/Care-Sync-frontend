import AppLayout from './AppLayout';

const LINKS = [
  { to: '/user', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/user/doctors', label: 'Find a doctor', icon: 'medical_services' },
  { to: '/user/appointments', label: 'My appointments', icon: 'calendar_month' },
  { to: '/user/prescriptions', label: 'Prescriptions', icon: 'description' },
  { to: '/user/notifications', label: 'Notifications', icon: 'notifications' },
];

export default function UserLayout() {
  return <AppLayout links={LINKS} />;
}
