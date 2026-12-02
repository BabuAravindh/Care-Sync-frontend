import AppLayout from './AppLayout';

const LINKS = [
  { to: '/doctor', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/doctor/profile', label: 'Profile', icon: 'badge' },
  { to: '/doctor/slots', label: 'My slots', icon: 'schedule' },
  { to: '/doctor/appointments', label: 'Appointments', icon: 'calendar_month' },
  { to: '/doctor/notifications', label: 'Notifications', icon: 'notifications' },
];

// DoctorGate (pending/rejected status screen) wraps these routes starting Level 2.
export default function DoctorLayout() {
  return <AppLayout links={LINKS} />;
}
