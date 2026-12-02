import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/api';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Spinner from '../../components/Spinner';
import { useAuth } from '../../context/AuthContext';
import { formatTime, money } from '../../utils/format';

function isToday(iso) {
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

function initials(name) {
  return (name || '')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function minutesUntil(iso) {
  return Math.round((new Date(iso).getTime() - Date.now()) / 60000);
}

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'booked', label: 'Awaiting' },
  { key: 'completed', label: 'Concluded' },
];

export default function DoctorDashboardPage() {
  const { user, doctorProfile } = useAuth();
  const [appointments, setAppointments] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [slotCount, setSlotCount] = useState(null);

  const load = useCallback(async () => {
    setError('');
    setAppointments(null);
    try {
      setAppointments(await api('/appointments'));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time bootstrap fetch, not a render loop
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    api('/slots/mine').then((rows) => setSlotCount(rows.length)).catch(() => setSlotCount(null));
  }, []);

  if (appointments === null && !error) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  // eslint-disable-next-line react-hooks/purity -- a dashboard snapshot of "now" is expected to change on reload, not a pure render concern
  const now = Date.now();
  const today = appointments
    .filter((a) => isToday(a.slot.startTime))
    .sort((a, b) => new Date(a.slot.startTime) - new Date(b.slot.startTime));
  const upcoming = appointments.filter((a) => a.status === 'booked' && new Date(a.slot.startTime).getTime() > now);
  const completed = appointments.filter((a) => a.status === 'completed');
  const total = appointments.length;
  const todayBooked = today.filter((a) => a.status === 'booked').length;
  const todayCompleted = today.filter((a) => a.status === 'completed').length;
  const earned = completed.reduce((sum, a) => sum + Number(a.doctorFee), 0);

  const remainingToday = today.filter((a) => a.status === 'booked' && new Date(a.slot.startTime).getTime() > now);
  const nextToday = remainingToday[0];
  const visibleToday = filter === 'all' ? today : today.filter((a) => a.status === filter);
  const bookedShareOfCapacity =
    upcoming.length + (slotCount ?? 0) > 0 ? Math.round((upcoming.length / (upcoming.length + (slotCount ?? 0))) * 100) : 0;

  return (
    <div className="py-6">
      {/* Welcome banner */}
      <div className="relative mb-5 overflow-hidden rounded-xl border border-border bg-surface p-6 shadow-sm md:p-8">
        <div className="pointer-events-none absolute -top-12 -right-12 h-64 w-64 rounded-full bg-brand-tint/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 right-1/4 h-48 w-48 rounded-full bg-brand-tint/20 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-light">Clinical Workstation</span>
              {doctorProfile?.specialization && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-2.5 py-0.5 text-xs font-medium text-text-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
                  {doctorProfile.specialization} Specialist
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-tint/60 px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
                <Icon name="verified" size="14px" />
                Approved Practitioner
              </span>
            </div>
            <h1 className="mt-1 text-3xl text-brand">Good morning, Dr. {(user?.name || '').replace(/^Dr\.?\s*/i, '')}</h1>
            <p className="max-w-xl text-sm text-text-muted">
              {today.length === 0 ? (
                'You have no appointments scheduled today.'
              ) : (
                <>
                  You have <strong className="font-semibold text-text">{today.length} appointment{today.length === 1 ? '' : 's'} scheduled</strong> today.
                  {nextToday && <> Your next consultation with {nextToday.patient?.name} begins in {Math.max(minutesUntil(nextToday.slot.startTime), 0)} minutes.</>}
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <Link to="/doctor/slots" className="btn-primary shrink-0">
              <Icon name="calendar_add_on" size="18px" />
              <span>Generate Schedule</span>
            </Link>
            <Link to="/doctor/profile" className="btn-secondary shrink-0">
              <Icon name="tune" size="18px" />
              <span>Shift Settings</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics bento grid */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Today&rsquo;s Visits</span>
              <span className="mt-1 font-serif text-2xl text-text">{today.length} Consultation{today.length === 1 ? '' : 's'}</span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-brand">
              <Icon name="calendar_today" size="20px" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-surface-container pt-2 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1 font-medium text-brand-light">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-light" /> {todayBooked} Booked
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-border-strong" /> {todayCompleted} Completed
            </span>
          </div>
        </div>

        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-brand p-5 text-white shadow-sm">
          <div className="pointer-events-none absolute -right-6 -bottom-6 h-24 w-24 rounded-full bg-white/10 blur-xl" />
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-white/80">Next in Queue</span>
              <span className="mt-1 font-serif text-2xl">
                {nextToday ? `${formatTime(nextToday.slot.startTime)}–${formatTime(nextToday.slot.endTime)}` : '—'}
              </span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white">
              <Icon name="schedule" size="20px" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-2">
            <span className="truncate text-sm font-medium text-white/90">
              {nextToday ? `${nextToday.patient?.name} (Appt #${nextToday.id})` : 'No upcoming visit today'}
            </span>
            {nextToday && (
              <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                In {Math.max(minutesUntil(nextToday.slot.startTime), 0)}m
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Slot Availability</span>
              <span className="mt-1 font-serif text-2xl text-text">{slotCount ?? '—'} Available</span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-brand">
              <Icon name="event_available" size="20px" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-surface-container pt-2 text-xs text-text-muted">
            <span>Open across upcoming days</span>
            {doctorProfile?.fee != null && <span className="font-semibold text-brand-light">{money(doctorProfile.fee)} / consult</span>}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Lifetime Impact</span>
              <span className="mt-1 font-serif text-2xl text-text">{completed.length} Completed</span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-brand">
              <Icon name="task_alt" size="20px" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-surface-container pt-2 text-xs text-text-muted">
            <span>Out of {total} total</span>
            <span className="font-semibold text-text">{money(earned)} Earned</span>
          </div>
        </div>
      </div>

      {/* Reminder banner */}
      <div className="mb-5 flex flex-col gap-3 rounded-xl bg-surface-container p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-brand-light">
            <Icon name="notifications_active" size="20px" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-text">Appointment reminders</span>
              <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] uppercase text-text-muted">In-App</span>
            </div>
            <span className="text-sm text-text-muted">
              Patients automatically receive in-app reminders before each consultation. No action needed on your end.
            </span>
          </div>
        </div>
        <Link to="/doctor/slots" className="inline-flex items-center gap-1 self-start text-sm font-semibold text-brand-light hover:underline sm:self-auto">
          <span>Manage published slots</span>
          <Icon name="arrow_forward" size="16px" />
        </Link>
      </div>

      {/* Queue + sidebar */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg text-brand">Today&rsquo;s Consultation Queue</h2>
              <span className="rounded-full bg-surface-container px-2 py-0.5 text-xs font-semibold text-text-muted">{today.length} Cases</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs text-text-muted">Filter:</span>
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all ${
                    filter === f.key ? 'bg-surface text-brand shadow-xs' : 'text-text-muted hover:text-text'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {visibleToday.length === 0 ? (
            <EmptyState message="No appointments today." />
          ) : (
            <div className="flex flex-col gap-4">
              {visibleToday.map((a) => {
                const ready = a.status === 'booked' && new Date(a.slot.startTime).getTime() <= now;
                const upcomingToday = a.status === 'booked' && new Date(a.slot.startTime).getTime() > now;
                const done = a.status === 'completed';
                return (
                  <div
                    key={a.id}
                    className={`relative flex flex-col gap-4 overflow-hidden rounded-xl border border-border bg-surface p-5 shadow-sm transition-all hover:shadow-md ${done ? 'opacity-95' : ''}`}
                  >
                    {ready && <div className="absolute inset-y-0 left-0 w-1.5 bg-brand-light" />}
                    <div className={`flex flex-col justify-between gap-4 sm:flex-row sm:items-start ${ready ? 'pl-1' : ''}`}>
                      <div className="flex items-start gap-4">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-semibold ${
                            done ? 'bg-surface-container text-text-muted' : 'bg-brand-tint/50 text-brand'
                          }`}
                        >
                          {initials(a.patient?.name)}
                        </div>
                        <div className="flex flex-col">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-semibold text-text">{a.patient?.name}</span>
                            <span className="rounded-full bg-surface-container px-2 py-0.5 text-xs text-text-muted">Appt #{a.id}</span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                done ? 'bg-surface-container text-text-muted' : 'bg-brand-tint/60 text-brand-dark'
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${done ? 'bg-border-strong' : 'bg-brand-light'}`} />
                              {done ? 'Completed' : 'Booked'}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-sm text-text-muted">
                            <span>{done ? 'Paid' : 'Consult fee'}: {money(a.totalFee)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-end justify-between gap-1 sm:flex-col sm:items-end sm:justify-start">
                        <span className="rounded bg-surface-container-high px-2.5 py-1 text-xs font-semibold text-text">
                          {formatTime(a.slot.startTime)}&ndash;{formatTime(a.slot.endTime)}
                        </span>
                        <span className="text-xs font-medium text-text-muted">
                          {ready && 'In progress'}
                          {upcomingToday && `Starts in ${Math.max(minutesUntil(a.slot.startTime), 0)} min`}
                          {done && 'Visit concluded'}
                        </span>
                      </div>
                    </div>

                    {upcomingToday && (
                      <div className="flex flex-col items-start justify-between gap-2 rounded-lg bg-canvas p-4 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-2 text-text-muted">
                          <Icon name="schedule" size="18px" className="text-text-muted" />
                          <span className="text-sm">Completion unlocks once the slot starts.</span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                          <Icon name="info" size="16px" />
                          Completion Locked
                        </span>
                      </div>
                    )}

                    <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
                      {ready && (
                        <span className="text-sm text-text-muted">Session time has started. Complete the visit to unlock prescriptions.</span>
                      )}
                      <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                        <Link to="/doctor/appointments" className="btn-secondary">
                          View in Appointments
                        </Link>
                        {ready && (
                          <Link to="/doctor/appointments" className="btn-primary">
                            <Icon name="prescriptions" size="18px" />
                            <span>Complete &amp; Prescribe</span>
                          </Link>
                        )}
                        {done && !a.hasPrescription && (
                          <Link to="/doctor/appointments" className="btn-primary">
                            <Icon name="prescriptions" size="18px" />
                            <span>Add Prescription</span>
                          </Link>
                        )}
                        {done && a.hasPrescription && (
                          <Link to="/doctor/appointments" className="btn-secondary">
                            <Icon name="receipt_long" size="18px" />
                            <span>View Prescription</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="relative overflow-hidden rounded-xl bg-brand p-6 text-white shadow-sm">
            <div className="pointer-events-none absolute -top-8 -right-8 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white">
                <Icon name="auto_schedule" size="22px" />
              </div>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold uppercase">Quick Batch</span>
            </div>
            <div className="relative mt-3 flex flex-col gap-1">
              <h3 className="text-lg font-semibold">Generate Schedule Slots</h3>
              <p className="text-sm text-white/80">
                Publish fresh consultation slots for the upcoming week in one batch.
              </p>
            </div>
            {doctorProfile?.fee != null && (
              <div className="relative mt-3 flex items-center justify-between rounded-lg bg-white/10 p-2.5 text-sm text-white">
                <span>Standard Slot Fee</span>
                <span className="font-bold">{money(doctorProfile.fee)} / patient</span>
              </div>
            )}
            <Link to="/doctor/slots" className="relative mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-tint/40">
              <span>Open Slot Manager</span>
              <Icon name="chevron_right" size="18px" />
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between border-b border-surface-container pb-2">
              <div className="flex items-center gap-2">
                <Icon name="timelapse" size="20px" className="text-brand" />
                <h3 className="text-base font-semibold text-text">Day Milestones</h3>
              </div>
            </div>
            {today.length === 0 ? (
              <p className="text-sm text-text-muted">No appointments scheduled for today.</p>
            ) : (
              <div className="relative flex flex-col gap-4 pl-4 before:absolute before:bottom-2 before:left-1.5 before:top-2 before:w-0.5 before:bg-surface-container before:content-['']">
                {today.map((a) => {
                  const started = new Date(a.slot.startTime).getTime() <= now;
                  const isNext = a.id === nextToday?.id;
                  return (
                    <div key={a.id} className="relative flex items-start gap-3">
                      <div
                        className={`absolute -left-4 top-1 h-3 w-3 rounded-full ring-4 ring-surface ${
                          isNext ? 'bg-brand ring-brand-tint' : started ? 'bg-brand-light' : 'bg-border-strong'
                        }`}
                      />
                      <div className="flex flex-col">
                        <span className={`text-xs font-semibold ${isNext ? 'text-brand' : started ? 'text-brand-light' : 'text-text-muted'}`}>
                          {formatTime(a.slot.startTime)} &mdash; {a.status === 'completed' ? 'Finished' : started ? 'In progress' : 'Upcoming'}
                        </span>
                        <span className="text-sm font-medium text-text">{a.patient?.name} (Appt #{a.id})</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 rounded-xl bg-surface-muted p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Upcoming Capacity</span>
              <span className="text-xs font-semibold text-brand-light">{bookedShareOfCapacity}% Booked</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
              <div className="h-full rounded-full bg-brand-light" style={{ width: `${bookedShareOfCapacity}%` }} />
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-text-muted">
              <span>Booked ahead: {upcoming.length}</span>
              <span>Open slots: {slotCount ?? '—'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
