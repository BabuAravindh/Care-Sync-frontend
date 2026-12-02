import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/api';
import Avatar from '../../components/Avatar';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { formatDateTime, money } from '../../utils/format';

const STATUSES = ['', 'booked', 'completed', 'cancelled'];
const LABELS = { '': 'All', booked: 'Booked', completed: 'Completed', cancelled: 'Cancelled' };

export default function AdminAppointmentsPage() {
  const [status, setStatus] = useState('');
  const [appointments, setAppointments] = useState(null);
  const [allAppointments, setAllAppointments] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setAppointments(null);
    try {
      setAppointments(await api(`/admin/appointments${status ? `?status=${status}` : ''}`));
    } catch (err) {
      setError(err.message);
    }
  }, [status]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- refetching on filter change is a one-time bootstrap, not a render loop
  useEffect(() => { load(); }, [load]);

  useEffect(() => { api('/admin/appointments').then(setAllAppointments).catch(() => {}); }, []);

  const total = allAppointments?.length ?? 0;
  const completedCount = allAppointments?.filter((a) => a.status === 'completed').length ?? 0;
  const cancelledCount = allAppointments?.filter((a) => a.status === 'cancelled').length ?? 0;
  const bookedCount = allAppointments?.filter((a) => a.status === 'booked').length ?? 0;
  const pct = (n) => (total ? Math.round((n / total) * 100) : 0);

  return (
    <div className="py-6">
      <div className="mb-6">
        <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-light">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
          <span>Master schedule</span>
        </div>
        <h1 className="font-serif text-3xl text-text">All appointments</h1>
        <p className="mt-1 max-w-2xl text-sm text-text-muted">Every booking across every doctor on the platform.</p>
      </div>

      {allAppointments && allAppointments.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Total bookings</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted text-brand">
                <Icon name="event_available" size="18px" />
              </span>
            </div>
            <span className="font-serif text-3xl text-brand-dark">{total}</span>
          </div>
          <div className="card flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Booked</span>
              <span className="font-serif text-lg text-brand-dark">{pct(bookedCount)}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-brand" style={{ width: `${pct(bookedCount)}%` }} />
            </div>
          </div>
          <div className="card flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Completed</span>
              <span className="font-serif text-lg text-brand-dark">{pct(completedCount)}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-brand-light" style={{ width: `${pct(completedCount)}%` }} />
            </div>
          </div>
          <div className="card flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Cancellation rate</span>
              <span className="font-serif text-lg text-danger-dark">{pct(cancelledCount)}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-danger" style={{ width: `${pct(cancelledCount)}%` }} />
            </div>
          </div>
        </div>
      )}

      <div role="tablist" className="mb-6 flex w-fit flex-wrap gap-1 rounded-xl border border-border bg-surface-muted p-1">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={status === s}
            onClick={() => setStatus(s)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              status === s ? 'bg-surface text-brand shadow-sm' : 'text-text-muted hover:text-text'
            }`}
          >
            {LABELS[s]}
            {appointments && s === status && <span className="ml-1.5 text-text-muted">({appointments.length})</span>}
          </button>
        ))}
      </div>

      {appointments === null && !error && <Spinner />}
      {error && <ErrorMessage message={error} onRetry={load} />}
      {appointments && appointments.length === 0 && <EmptyState message="No appointments found." />}

      {appointments && appointments.length > 0 && (
        <div className="table-wrap card !p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted text-xs font-semibold uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Doctor</th>
                <th className="px-4 py-3">Date &amp; time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Fee</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0 hover:bg-surface-muted/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={a.patient?.name} />
                      <span className="font-medium text-text">{a.patient?.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={a.doctor?.name} />
                      <div className="flex flex-col">
                        <span className="font-medium text-text">{a.doctor?.name}</span>
                        {a.doctor?.specialization && (
                          <span className="text-xs text-brand-light">{a.doctor.specialization}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 text-text-muted">
                      <Icon name="event" size="16px" />
                      <span>{formatDateTime(a.slot.startTime)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3"><StatusBadge status={a.paymentStatus} /></td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span className="font-medium text-text">{money(a.totalFee)}</span>
                      <span className="text-xs text-text-muted">{money(a.doctorFee)} doctor + {money(a.commissionAmount)} fee</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
