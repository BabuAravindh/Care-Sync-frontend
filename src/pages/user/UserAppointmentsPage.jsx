import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/api';
import Avatar from '../../components/Avatar';
import ConfirmDialog from '../../components/ConfirmDialog';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, money } from '../../utils/format';
import { openCheckout } from '../../utils/payment';

// "In 4 days" / "Starts in 5 hours" style relative chip, derived from the real slot start time.
function relativeStart(startTime) {
  const ms = new Date(startTime).getTime() - Date.now();
  if (ms <= 0) return null;
  const hours = ms / 3_600_000;
  if (hours >= 24) return `In ${Math.round(hours / 24)} day${Math.round(hours / 24) === 1 ? '' : 's'}`;
  if (hours >= 1) return `Starts in ${Math.round(hours)} hour${Math.round(hours) === 1 ? '' : 's'}`;
  return `Starts in ${Math.max(1, Math.round(ms / 60_000))} min`;
}

function RescheduleModal({ appointment, onClose, onDone }) {
  const [state, setState] = useState('loading'); // loading | options | not-found | error
  const [options, setOptions] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [working, setWorking] = useState(false);
  const toast = useToast();

  const fetchOptions = useCallback(async () => {
    setState('loading');
    try {
      const data = await api(`/appointments/${appointment.id}/reschedule-options`);
      setOptions(data);
      setState('options');
    } catch (err) {
      if (err.message === 'No other slot available') setState('not-found');
      else { setErrorMessage(err.message); setState('error'); }
    }
  }, [appointment.id]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial bootstrap fetch, not a render loop
  useEffect(() => { fetchOptions(); }, [fetchOptions]);

  async function confirm() {
    setWorking(true);
    try {
      await api(`/appointments/${appointment.id}/reschedule`, {
        method: 'PATCH',
        body: { newSlotId: options.proposedSlot.id },
      });
      toast.success('Appointment rescheduled');
      onDone();
    } catch (err) {
      toast.error(err.message);
      if (err.message.includes('already booked')) fetchOptions();
    } finally {
      setWorking(false);
    }
  }

  return (
    <Modal title="Reschedule Appointment" onClose={onClose}>
      <div className="mb-4 flex flex-col gap-1">
        <span className="w-fit rounded-full bg-brand-tint/60 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-dark">
          R13 Step 2 · Reschedule Workflow
        </span>
        <p className="text-sm text-text-muted">
          Review the earliest available slot returned by the system for this clinician.
        </p>
      </div>

      {state === 'loading' && <Spinner />}
      {state === 'error' && <p className="text-sm text-danger">{errorMessage}</p>}
      {state === 'not-found' && (
        <>
          <p className="mb-4 text-sm text-text-muted">No other slot available</p>
          <div className="flex justify-end">
            <button type="button" className="btn-secondary" onClick={onClose}>Close</button>
          </div>
        </>
      )}
      {state === 'options' && options && (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2 rounded-xl bg-surface-muted p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-danger">Current slot (releasing)</span>
                <Icon name="event_busy" size="16px" className="text-danger" />
              </div>
              <span className="text-sm font-semibold text-text">{formatDateTime(options.currentSlot.startTime)}</span>
              <span className="text-xs text-text-muted">{appointment.doctor?.name} ({appointment.doctor?.specialization})</span>
            </div>
            <div className="flex flex-col gap-2 rounded-xl bg-brand-tint/30 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-light">Earliest next slot (R13)</span>
                <Icon name="verified" size="16px" className="text-brand-light" />
              </div>
              <span className="text-sm font-bold text-brand">{formatDateTime(options.proposedSlot.startTime)}</span>
              <span className="text-xs text-brand-light">Confirmed available</span>
            </div>
          </div>

          <div className="mb-4 flex items-center gap-3 rounded-lg bg-surface-container p-3.5">
            <Icon name="account_balance_wallet" size="20px" className="shrink-0 text-brand-light" />
            <div className="flex flex-col">
              <span className="text-sm font-medium text-text">No extra charges apply</span>
              <span className="text-xs text-text-muted">
                Fee remains <span className="font-mono font-bold text-text">{money(appointment.totalFee)}</span>. Snapshot fees do not change upon rescheduling (Rule R13).
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" disabled={working} onClick={onClose}>Keep current appointment</button>
            <button type="button" className="btn-primary" disabled={working} onClick={confirm}>
              <Icon name="check_circle" size="18px" />
              <span>Confirm reschedule</span>
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

// Sort: pending_payment first, then upcoming booked (ascending), then everything else (descending).
function sortAppointments(list) {
  const now = Date.now();
  const pending = list.filter((a) => a.status === 'pending_payment');
  const upcomingBooked = list.filter((a) => a.status === 'booked' && new Date(a.slot.startTime).getTime() > now);
  const rest = list.filter((a) => a.status !== 'pending_payment' && !(a.status === 'booked' && new Date(a.slot.startTime).getTime() > now));
  pending.sort((a, b) => new Date(a.paymentExpiresAt) - new Date(b.paymentExpiresAt));
  upcomingBooked.sort((a, b) => new Date(a.slot.startTime) - new Date(b.slot.startTime));
  rest.sort((a, b) => new Date(b.slot.startTime) - new Date(a.slot.startTime));
  return [...pending, ...upcomingBooked, ...rest];
}

function Countdown({ expiresAt, onExpire }) {
  const [label, setLabel] = useState('');

  useEffect(() => {
    function tick() {
      const ms = new Date(expiresAt).getTime() - Date.now();
      if (ms <= 0) { setLabel('00:00'); onExpire(); return; }
      const totalSeconds = Math.floor(ms / 1000);
      const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
      const ss = String(totalSeconds % 60).padStart(2, '0');
      setLabel(`${mm}:${ss}`);
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt, onExpire]);

  return <span className="font-mono">{label}</span>;
}

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'booked', label: 'Booked' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function UserAppointmentsPage() {
  const [appointments, setAppointments] = useState(null);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(null); // appointment id currently being acted on
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [filter, setFilter] = useState('all');
  const toast = useToast();
  const { user } = useAuth();
  const { appName } = useSettings();

  const load = useCallback(async () => {
    setError('');
    setAppointments(null);
    try {
      setAppointments(sortAppointments(await api('/appointments')));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial bootstrap fetch, not a render loop
  useEffect(() => { load(); }, [load]);

  async function payNow(appointment) {
    setWorking(appointment.id);
    try {
      const payment = await api(`/appointments/${appointment.id}/payment-order`, { method: 'POST' });
      openCheckout({
        appointment, payment, user, appName,
        onPaid: () => { toast.success('Appointment booked'); load(); },
        onFailed: (message) => { toast.error(message); load(); },
      });
    } catch (err) {
      toast.error(err.message);
      load();
    } finally {
      setWorking(null);
    }
  }

  async function confirmCancel() {
    const id = cancelTarget.id;
    setWorking(id);
    try {
      const updated = await api(`/appointments/${id}/cancel`, { method: 'PATCH' });
      if (updated.paymentStatus === 'refunded') toast.success(`Refund of ${money(updated.totalFee)} started`);
      else if (updated.paymentStatus === 'refund_failed') toast.error('Cancelled. The refund could not be started, please contact support');
      else toast.success('Appointment cancelled');
      setCancelTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(null);
    }
  }

  const filtered = useMemo(() => {
    if (!appointments) return [];
    if (filter === 'all') return appointments;
    if (filter === 'cancelled') return appointments.filter((a) => a.status === 'cancelled' || a.status === 'expired');
    return appointments.filter((a) => a.status === filter);
  }, [appointments, filter]);

  const counts = useMemo(() => {
    if (!appointments) return { all: 0, booked: 0, completed: 0, cancelled: 0 };
    return {
      all: appointments.length,
      booked: appointments.filter((a) => a.status === 'booked').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
      cancelled: appointments.filter((a) => a.status === 'cancelled' || a.status === 'expired').length,
    };
  }, [appointments]);

  if (appointments === null && !error) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  return (
    <div className="flex w-full flex-col pb-16">
      {/* Editorial header + filter pills (my_appointments mockup) */}
      <div className="flex flex-col gap-4 pb-8 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint/60 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-brand-dark">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
              CareSync Schedule
            </span>
            <span className="font-mono text-xs text-text-muted">ENDPOINT: GET /appointments</span>
          </div>
          <h1 className="text-[32px] leading-tight text-brand-dark">My Appointments</h1>
          <p className="max-w-2xl text-sm text-text-muted">
            Manage upcoming consultations, review past clinical summaries, and coordinate reschedule requests in accordance with network time windows.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div role="tablist" aria-label="Filter appointments by status" className="flex items-center gap-1 rounded-full bg-surface-muted p-1 shadow-sm">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                  filter === f.key ? 'bg-brand text-white shadow-sm' : 'text-text-muted hover:text-text'
                }`}
              >
                {f.label} <span className="ml-1 opacity-70">({counts[f.key]})</span>
              </button>
            ))}
          </div>
          <Link to="/user/doctors" className="rounded-full bg-surface p-2.5 text-text-muted shadow-sm hover:bg-surface-muted hover:text-brand" title="Book a new appointment">
            <Icon name="add" size="20px" />
          </Link>
        </div>
      </div>

      {/* R11 policy banner */}
      <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-xl bg-surface-muted p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-tint/60 text-brand-dark">
            <Icon name="verified_user" size="18px" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-text">Rule R11: 24-Hour Reschedule &amp; Cancellation Policy</span>
            <span className="text-sm text-text-muted">Changes can be processed without clinical friction up to 24 hours prior to appointment slot.</span>
          </div>
        </div>
        <div className="hidden items-center gap-2 rounded-full bg-border px-3 py-1 font-mono text-xs text-brand-light lg:flex">
          <span>canModify = (startTime - now &gt;= 24h)</span>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface px-6 py-14 text-center shadow-sm">
          <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-canvas text-text-muted shadow-sm">
            <Icon name="event_busy" size="32px" />
          </div>
          <h2 className="text-lg font-semibold text-text">
            {filter === 'cancelled' ? 'No cancelled appointments' : 'No matching appointments'}
          </h2>
          <p className="mb-4 max-w-md text-sm text-text-muted">
            {filter === 'cancelled'
              ? "You haven't cancelled any appointments. All your scheduled and past visits are right where you left them."
              : 'Try a different filter to find the appointment you are looking for.'}
          </p>
          <Link to="/user/doctors" className="btn-primary">
            <Icon name="medical_services" size="20px" />
            <span>Find a Doctor</span>
          </Link>
        </div>
      )}

      {/* Ledger-style appointment cards */}
      <div className="grid w-full grid-cols-1 gap-6">
        {filtered.map((a) => {
          const isPending = a.status === 'pending_payment';
          const isExpired = a.status === 'expired';
          const isCancelled = a.status === 'cancelled';
          const isCompleted = a.status === 'completed';
          const isBooked = a.status === 'booked';
          const rel = relativeStart(a.slot.startTime);

          return (
            <div
              key={a.id}
              className={`flex flex-col justify-between gap-6 rounded-xl bg-surface p-6 shadow-sm transition-all hover:shadow-md lg:flex-row lg:items-center ${
                isExpired ? 'opacity-60' : isCancelled ? 'opacity-85' : ''
              }`}
            >
              <div className="flex flex-col items-start gap-5 md:flex-row md:items-center">
                <div className="relative shrink-0">
                  <Avatar name={a.doctor?.name} size="h-16 w-16" />
                  <div
                    className={`absolute bottom-0 right-0 h-4 w-4 rounded-full ring-2 ring-surface ${
                      isBooked ? 'bg-brand-light' : isCompleted ? 'bg-border-strong' : 'bg-border'
                    }`}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={a.status} />
                    {rel && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          isBooked && !a.canModify ? 'bg-danger-bg text-danger-dark' : 'bg-surface-container text-brand-light'
                        }`}
                      >
                        <Icon name={isBooked && !a.canModify ? 'lock_clock' : 'schedule'} size="14px" />
                        {rel}
                      </span>
                    )}
                    {isPending && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-danger-bg px-2.5 py-0.5 text-xs font-medium text-danger-dark">
                        <Icon name="timer" size="14px" />
                        <Countdown expiresAt={a.paymentExpiresAt} onExpire={load} />
                      </span>
                    )}
                    {isBooked && (
                      <span className="rounded-full bg-surface-container px-2.5 py-0.5 font-mono text-xs text-text-muted">
                        canModify: {String(a.canModify)}
                      </span>
                    )}
                    {isCompleted && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          a.hasPrescription ? 'bg-brand-tint/60 text-brand-dark' : 'bg-surface-container text-text-muted'
                        }`}
                      >
                        <Icon name="prescriptions" size="14px" />
                        {a.hasPrescription ? 'Rx available' : 'No prescription'}
                      </span>
                    )}
                    {isCancelled && (
                      <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-xs text-text-muted">Slot returned to pool</span>
                    )}
                  </div>
                  <div className="mt-1">
                    <h2 className="text-xl text-text">{a.doctor?.name}</h2>
                    <p className="text-xs font-medium uppercase tracking-wide text-brand-light">{a.doctor?.specialization}</p>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-sm text-text-muted">
                    <Icon name="calendar_today" size="18px" className="text-brand-light" />
                    <span className="font-medium text-text">{formatDateTime(a.slot.startTime)}</span>
                    {isCancelled && a.cancelledAt && (
                      <>
                        <span>•</span>
                        <span className="font-medium text-danger">Cancelled on {formatDateTime(a.cancelledAt)}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Fee ledger */}
              <div className="flex min-w-[260px] flex-col justify-center rounded-lg bg-surface-muted px-5 py-3.5">
                <div className="flex items-center justify-between pb-1 text-xs text-text-muted">
                  <span>Doctor Consultation Fee</span>
                  <span className="font-mono text-text">{money(a.doctorFee)}</span>
                </div>
                <div className="flex items-center justify-between pb-2 text-xs text-text-muted">
                  <span>Platform Service Comm {a.commissionType === 'percent' ? `(${a.commissionValue}%)` : '(Fixed)'}</span>
                  <span className="font-mono text-text">{money(a.commissionAmount)}</span>
                </div>
                <div className="-mx-5 -mb-3.5 flex items-center justify-between rounded-b-lg bg-surface-container/60 px-5 pb-3.5 pt-2 font-medium">
                  <span className="text-sm text-text">
                    {isCancelled || isExpired ? 'Refund Status' : isCompleted ? 'Settled Total' : 'Total Billed'}
                  </span>
                  {isCancelled || isExpired ? (
                    <span className={`font-mono text-lg ${a.paymentStatus === 'refunded' ? 'text-brand' : 'text-text-muted'}`}>
                      {a.paymentStatus === 'refunded' ? `${money(a.totalFee)} refunded` : a.paymentStatus === 'refund_failed' ? 'Refund failed' : 'No charge'}
                    </span>
                  ) : (
                    <span className="font-mono text-lg text-brand">{money(a.totalFee)}</span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col justify-center gap-2.5 shrink-0 sm:flex-row lg:flex-col lg:max-w-xs">
                {isPending && (
                  <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
                    <button type="button" className="btn-primary" disabled={working === a.id} onClick={() => payNow(a)}>
                      <Icon name="payments" size="18px" />
                      <span>Pay now</span>
                    </button>
                    <button type="button" className="btn-secondary" disabled={working === a.id} onClick={() => setCancelTarget(a)}>
                      Cancel
                    </button>
                  </div>
                )}

                {isBooked && a.canModify && (
                  <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
                    <button type="button" className="btn-primary" disabled={working === a.id} onClick={() => setRescheduleTarget(a)}>
                      <Icon name="update" size="18px" />
                      <span>Reschedule Slot</span>
                    </button>
                    <button
                      type="button"
                      className="flex items-center justify-center gap-2 rounded-full bg-surface-container px-5 py-2.5 text-sm font-medium text-danger transition-all hover:bg-danger-bg disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={working === a.id}
                      onClick={() => setCancelTarget(a)}
                    >
                      <Icon name="event_busy" size="18px" />
                      <span>Cancel Visit</span>
                    </button>
                  </div>
                )}

                {isBooked && !a.canModify && (
                  <div className="flex flex-col gap-2">
                    <div className="flex cursor-not-allowed flex-col gap-2 opacity-50 sm:flex-row lg:flex-col">
                      <button type="button" disabled className="flex items-center justify-center gap-2 rounded-full bg-surface-container px-5 py-2.5 text-sm font-medium text-text-muted">
                        <Icon name="update" size="18px" />
                        <span>Reschedule</span>
                      </button>
                      <button type="button" disabled className="flex items-center justify-center gap-2 rounded-full bg-surface-container px-5 py-2.5 text-sm font-medium text-text-muted">
                        <Icon name="event_busy" size="18px" />
                        <span>Cancel</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 px-1 text-left">
                      <Icon name="info" size="15px" className="shrink-0 text-danger" />
                      <p className="text-xs leading-tight text-text-muted">
                        Locked: Cannot cancel or reschedule within 24 hours of the appointment.
                      </p>
                    </div>
                  </div>
                )}

                {isCompleted && (
                  <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
                    {a.hasPrescription ? (
                      <Link to="/user/prescriptions" className="btn-primary bg-brand-light hover:bg-brand">
                        <Icon name="description" size="18px" />
                        <span>View Prescription</span>
                      </Link>
                    ) : (
                      <span className="rounded-full bg-surface-container px-5 py-2.5 text-center text-sm font-medium text-text-muted">
                        No prescription on file
                      </span>
                    )}
                  </div>
                )}

                {(isCancelled || isExpired) && (
                  <Link to="/user/doctors" className="flex items-center justify-center gap-2 rounded-full bg-surface-container px-5 py-2.5 text-sm font-medium text-text transition-all hover:bg-surface-muted">
                    <Icon name="refresh" size="18px" />
                    <span>Book New Consultation</span>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {cancelTarget && (
        <ConfirmDialog
          title="Cancel appointment"
          message={`Are you sure you want to cancel this appointment? ${
            cancelTarget.paymentStatus === 'paid' ? `Full fee of ${money(cancelTarget.totalFee)} will be credited back.` : 'This cannot be undone.'
          }`}
          confirmLabel="Cancel appointment"
          working={working === cancelTarget.id}
          onConfirm={confirmCancel}
          onCancel={() => setCancelTarget(null)}
        />
      )}

      {rescheduleTarget && (
        <RescheduleModal
          appointment={rescheduleTarget}
          onClose={() => setRescheduleTarget(null)}
          onDone={() => { setRescheduleTarget(null); load(); }}
        />
      )}
    </div>
  );
}
