import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/api';
import Avatar from '../../components/Avatar';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Spinner from '../../components/Spinner';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime, formatTime, money, timeAgo } from '../../utils/format';

const ACTIVITY_ICON = {
  booked: { icon: 'check_circle', tone: 'bg-brand-tint/70 text-brand-dark' },
  rescheduled: { icon: 'edit_calendar', tone: 'bg-brand-tint/70 text-brand-dark' },
  cancelled: { icon: 'event_busy', tone: 'bg-danger-bg text-danger-dark' },
  completed: { icon: 'task_alt', tone: 'bg-surface-container text-text-muted' },
  reminder_1d: { icon: 'alarm', tone: 'bg-brand-tint/70 text-brand-dark' },
  reminder_1h: { icon: 'notifications_active', tone: 'bg-brand-tint/70 text-brand-dark' },
  reminder_15m: { icon: 'notifications_active', tone: 'bg-brand-tint/70 text-brand-dark' },
};

function dayLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  const diffDays = Math.round((d.setHours(0, 0, 0, 0) - new Date(today).setHours(0, 0, 0, 0)) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return formatDateTime(iso).split(',').slice(0, 2).join(',');
}

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setAppointments(null);
    try {
      const [appts, notes] = await Promise.all([api('/appointments'), api('/notifications')]);
      setAppointments(appts);
      setNotifications(notes);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time bootstrap fetch, not a render loop
  useEffect(() => { load(); }, [load]);

  async function markAllRead() {
    setMarkingAllRead(true);
    try {
      await api('/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      /* best-effort, the bell/notifications page will reconcile on next load */
    } finally {
      setMarkingAllRead(false);
    }
  }

  if (appointments === null && !error) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  // eslint-disable-next-line react-hooks/purity -- a dashboard snapshot of "now" is expected to change on reload, not a pure render concern
  const now = Date.now();
  const upcoming = appointments.filter((a) => a.status === 'booked' && new Date(a.slot.startTime).getTime() > now);
  const next = upcoming.sort((a, b) => new Date(a.slot.startTime) - new Date(b.slot.startTime))[0] || null;
  const activeNotes = appointments.filter((a) => a.hasPrescription);
  const activeSpecializations = [...new Set(activeNotes.map((a) => a.doctor?.specialization).filter(Boolean))];
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const history = appointments
    .filter((a) => a.status === 'completed' || a.status === 'cancelled')
    .sort((a, b) => new Date(b.slot.startTime) - new Date(a.slot.startTime))
    .slice(0, 5);

  return (
    <div className="flex flex-col pb-10 pt-2">
      <section className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-brand-light">CareSync Patient Hub</span>
            <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
            <span className="text-xs text-text-muted">MediCare Central</span>
          </div>
          <h1 className="text-3xl text-text">Good morning{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
          <p className="text-sm text-text-muted">Here is your current health schedule and medical summaries.</p>
        </div>
        <Link to="/user/doctors" className="btn-primary shrink-0">
          <Icon name="person_search" size="18px" />
          <span>Find a Doctor &amp; Book Slot</span>
        </Link>
      </section>

      <section aria-label="Quick stats" className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="card flex flex-col justify-between gap-3 !p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-text-muted">Next Upcoming Consultation</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-tint/60 text-brand-dark">
              <Icon name="event_available" size="18px" />
            </span>
          </div>
          <div>
            <p className="text-xl text-text">{next ? `${dayLabel(next.slot.startTime)}, ${formatTime(next.slot.startTime)}` : 'No visit scheduled'}</p>
            <p className="mt-0.5 truncate text-sm text-text-muted">
              {next ? `${next.doctor?.name ? `Dr. ${next.doctor.name}` : 'Doctor'} (${next.doctor?.specialization || '—'}) • Total ${money(next.totalFee)}` : 'Book a consultation to see it here'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 border-t border-border pt-3 text-xs font-medium text-brand-light">
            <Icon name="schedule" size="16px" />
            <span>{next ? `Scheduled in slot #${next.slot.id}` : 'Your next slot will appear here'}</span>
          </div>
        </div>

        <div className="card flex flex-col justify-between gap-3 !p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-text-muted">Active Prescriptions</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container text-text-muted">
              <Icon name="prescriptions" size="18px" />
            </span>
          </div>
          <div>
            <p className="text-xl text-text">{activeNotes.length} Active Note{activeNotes.length === 1 ? '' : 's'}</p>
            <p className="mt-0.5 truncate text-sm text-text-muted">
              {activeSpecializations.length ? activeSpecializations.join(' & ') : 'No prescriptions on file yet'}
            </p>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3">
            <Link to="/user/prescriptions" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-light hover:text-brand">
              <span>View records</span>
              <Icon name="arrow_forward" size="14px" />
            </Link>
          </div>
        </div>

        <div className="card flex flex-col justify-between gap-3 !p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-text-muted">In-App Notifications</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger-bg text-danger-dark">
              <Icon name="mark_email_unread" size="18px" />
            </span>
          </div>
          <div>
            <p className="text-xl text-text">{unreadCount} Unread Alert{unreadCount === 1 ? '' : 's'}</p>
            <p className="mt-0.5 text-sm text-text-muted">Booking confirmation &amp; reminders</p>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3">
            <button
              type="button"
              onClick={markAllRead}
              disabled={markingAllRead || unreadCount === 0}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-light hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Mark all as read</span>
              <Icon name="done_all" size="14px" />
            </button>
          </div>
        </div>
      </section>

      <section className="mb-8 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="card flex flex-col justify-between lg:col-span-8">
          {next ? (
            <>
              <div>
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint/60 px-3 py-1 text-xs font-semibold capitalize text-brand-dark">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
                      Booked
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-brand-light">
                      <Icon name={next.canModify ? 'lock_open' : 'lock'} size="16px" />
                      {next.canModify ? 'Modifiable (> 24h remaining)' : 'Locked (< 24h remaining)'}
                    </span>
                  </div>
                  <span className="text-xs text-text-muted">Slot ID: {next.slot.id}</span>
                </div>

                <div className="grid grid-cols-1 items-center gap-6 py-2 md:grid-cols-2">
                  <div className="flex items-center gap-4">
                    <Avatar name={next.doctor?.name} size="h-16 w-16 text-lg" />
                    <div className="flex min-w-0 flex-col">
                      <span className="text-xs font-semibold uppercase text-brand-light">Doctor Details</span>
                      <h3 className="truncate text-xl text-text">Dr. {next.doctor?.name}</h3>
                      <p className="text-sm text-text-muted">{next.doctor?.specialization}</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 rounded-xl bg-surface-muted p-4">
                    <span className="text-xs font-semibold uppercase text-text-muted">Scheduled Window</span>
                    <div className="flex items-center gap-2 text-base font-semibold text-text">
                      <Icon name="calendar_today" size="20px" className="text-brand-light" />
                      <span>{dayLabel(next.slot.startTime)}, {formatTime(next.slot.startTime)} – {formatTime(next.slot.endTime)}</span>
                    </div>
                    <span className="text-xs text-text-muted">MediCare Secure Telehealth &amp; OPD Consultation</span>
                  </div>
                </div>

                <div className="mt-6 rounded-xl bg-surface-muted/70 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-text-muted">Payment Breakdown</span>
                    <span className="text-xs text-text-muted">
                      {next.commissionType === 'fixed' ? `Platform Fee: ${money(next.commissionValue)} flat` : `App Commission: ${next.commissionValue}%`}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    <div>
                      <span className="text-xs text-text-muted">Doctor Fee</span>
                      <p className="text-base font-semibold text-text">{money(next.doctorFee)}</p>
                    </div>
                    <div>
                      <span className="text-xs text-text-muted">Platform Fee{next.commissionType === 'percent' ? ` (${next.commissionValue}%)` : ''}</span>
                      <p className="text-base font-semibold text-text">{money(next.commissionAmount)}</p>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-brand-light">Total Paid</span>
                      <p className="text-lg font-bold text-brand-dark">{money(next.totalFee)}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <Icon name="verified_user" size="16px" className="text-brand-light" />
                  <span>Covered under MediCare cancellation policy</span>
                </div>
                <div className="flex items-center gap-3">
                  {next.canModify ? (
                    <>
                      <Link to="/user/appointments" className="btn-secondary">
                        <Icon name="edit_calendar" size="18px" />
                        <span>Reschedule</span>
                      </Link>
                      <Link to="/user/appointments" className="btn-danger">
                        <Icon name="cancel" size="18px" />
                        <span>Cancel Appointment</span>
                      </Link>
                    </>
                  ) : (
                    <span
                      className="flex items-center gap-1.5 text-xs text-text-muted"
                      title="Not allowed within 24 hours of the appointment"
                    >
                      <Icon name="info" size="16px" />
                      Reschedule/Cancel unavailable within 24 hours
                    </span>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
              <Icon name="event_available" size="32px" className="text-brand-light" />
              <p className="text-sm text-text-muted">No upcoming appointment. Find a doctor to book your next visit.</p>
              <Link to="/user/doctors" className="btn-primary">
                <Icon name="person_search" size="18px" />
                <span>Find a Doctor</span>
              </Link>
            </div>
          )}
        </div>

        <div className="card flex flex-col justify-between lg:col-span-4">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-lg text-text">Notifications</h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-semibold text-white">{unreadCount} New</span>
                )}
              </div>
              <Link to="/user/notifications" className="text-sm font-medium text-brand-light hover:text-brand">View All</Link>
            </div>
            <div className="flex flex-col gap-3">
              {notifications.length === 0 && <p className="py-2 text-sm text-text-muted">Nothing yet.</p>}
              {notifications.slice(0, 4).map((n) => {
                const meta = ACTIVITY_ICON[n.type] || { icon: 'notifications', tone: 'bg-surface-container text-text-muted' };
                return (
                  <div
                    key={n.id}
                    className={`relative flex gap-3 rounded-xl p-3.5 transition-all hover:bg-surface-muted ${
                      n.isRead ? 'bg-surface opacity-75 hover:opacity-100' : 'bg-surface-muted'
                    }`}
                  >
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.tone}`}>
                      <Icon name={meta.icon} size="18px" />
                    </div>
                    <div className="min-w-0 flex-1 pr-4">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold uppercase ${n.isRead ? 'text-text-muted' : 'text-brand-light'}`}>
                          {n.type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs text-text-muted">{timeAgo(n.deliveredAt)}</span>
                      </div>
                      <p className="mt-0.5 truncate text-sm leading-snug text-text">{n.message}</p>
                    </div>
                    {!n.isRead && <span className="absolute right-3.5 top-3.5 h-2 w-2 rounded-full bg-brand" title="Unread" />}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-4 pt-2">
            <Link to="/user/notifications" className="btn-secondary w-full justify-center">
              View Notification Center
            </Link>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl text-text">Recent Consultations</h2>
            <p className="text-sm text-text-muted">Historical log of your appointments with CareSync specialists</p>
          </div>
          <Link to="/user/appointments" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-light hover:text-brand">
            <span>All Appointments</span>
            <Icon name="chevron_right" size="16px" />
          </Link>
        </div>

        {history.length === 0 ? (
          <div className="card"><EmptyState message="No past consultations yet." /></div>
        ) : (
          <div className="card overflow-hidden !p-0">
            <div className="table-wrap">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-muted text-xs font-semibold uppercase tracking-wider text-text-muted">
                    <th className="px-6 py-3.5">Date &amp; Time</th>
                    <th className="px-6 py-3.5">Doctor &amp; Specialization</th>
                    <th className="px-6 py-3.5">Total Fee</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm text-text">
                  {history.map((a) => (
                    <tr key={a.id} className="transition-colors hover:bg-surface-muted/50">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-text">{formatDateTime(a.slot.startTime).split(',').slice(0, 2).join(',')}</span>
                          <span className="text-xs text-text-muted">{formatTime(a.slot.startTime)} – {formatTime(a.slot.endTime)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={a.doctor?.name} />
                          <div className="flex flex-col">
                            <span className="font-semibold text-text">Dr. {a.doctor?.name}</span>
                            <span className="text-xs text-text-muted">{a.doctor?.specialization}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-semibold text-text">
                        {money(a.totalFee)}
                        <span className="block text-xs font-normal text-text-muted">
                          Fee {money(a.doctorFee)} + {money(a.commissionAmount)}
                          {a.commissionType === 'percent' ? ` (${a.commissionValue}%)` : ''}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                            a.status === 'completed' ? 'bg-brand-tint/60 text-brand-dark' : 'bg-danger-bg text-danger-dark'
                          }`}
                        >
                          <Icon name={a.status === 'completed' ? 'check' : 'close'} size="14px" />
                          {a.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {a.hasPrescription ? (
                          <Link
                            to="/user/prescriptions"
                            className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-light"
                          >
                            <Icon name="prescriptions" size="16px" />
                            <span>View Prescription</span>
                          </Link>
                        ) : (
                          <span className="text-xs italic text-text-muted">No Prescription</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between bg-surface-muted px-4 py-3 text-xs text-text-muted">
              <span>Showing {history.length} recent appointment{history.length === 1 ? '' : 's'}</span>
              <span>CareSync Health Network Standard Compliance</span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
