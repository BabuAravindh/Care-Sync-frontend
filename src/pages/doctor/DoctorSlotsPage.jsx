import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/api';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { dayRange, formatTime } from '../../utils/format';

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dateOnly(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
}

function detectedTimezone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const offsetMin = -new Date().getTimezoneOffset();
    const sign = offsetMin >= 0 ? '+' : '-';
    const hh = String(Math.floor(Math.abs(offsetMin) / 60)).padStart(2, '0');
    return `${tz} (UTC${sign}${hh}:00)`;
  } catch {
    return 'Local time';
  }
}

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'available', label: 'Available' },
  { key: 'held', label: 'Held' },
  { key: 'booked', label: 'Booked' },
];

export default function DoctorSlotsPage() {
  const toast = useToast();
  const today = todayStr();

  const [form, setForm] = useState({ date: today, from: '09:00', to: '13:00', slotMinutes: '30' });
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);

  // null = no date filter (show every upcoming slot, matching the backend's default when from/to are omitted)
  const [listDate, setListDate] = useState(null);
  const [slots, setSlots] = useState(null);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const load = useCallback(async (date) => {
    setError('');
    setSlots(null);
    try {
      const query = date ? `?${new URLSearchParams(dayRange(date))}` : '';
      const data = await api(`/slots/mine${query}`);
      setSlots(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching the selected day's slots is a one-time bootstrap per date change, not a render loop
  useEffect(() => { load(listDate); }, [load, listDate]);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function shiftListDate(deltaDays) {
    const base = listDate ? new Date(`${listDate}T00:00:00`) : new Date();
    base.setDate(base.getDate() + deltaDays);
    setListDate(toDateStr(base));
  }

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    if (!form.date || !form.from || !form.to) {
      setFormError('Date, start time and end time are required');
      return;
    }
    const startAt = new Date(`${form.date}T${form.from}`).toISOString();
    const endAt = new Date(`${form.date}T${form.to}`).toISOString();

    setCreating(true);
    try {
      const data = await api('/slots', {
        method: 'POST',
        body: { startAt, endAt, slotMinutes: Number(form.slotMinutes) },
      });
      toast.success(`${data.created} slot(s) created`);
      load(listDate);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api(`/slots/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Slot deleted');
      setDeleteTarget(null);
      load(listDate);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  const activeWindows = slots ? slots.filter((s) => s.status !== 'booked').length : null;

  // Live projection of the generator form, mirroring the server's own R6 checks (range multiple of
  // slot length, max 12 hours) so the doctor sees the result before submitting.
  let projection = null;
  if (form.from && form.to) {
    const [fh, fm] = form.from.split(':').map(Number);
    const [th, tm] = form.to.split(':').map(Number);
    const totalMinutes = th * 60 + tm - (fh * 60 + fm);
    const len = Number(form.slotMinutes);
    if (totalMinutes <= 0) projection = { error: 'End time must be after the start time' };
    else if (totalMinutes > 720) projection = { error: 'A range can be at most 12 hours' };
    else if (totalMinutes % len !== 0) projection = { error: `Range must be an exact multiple of ${len} minutes` };
    else projection = { count: totalMinutes / len, hours: (totalMinutes / 60).toFixed(1).replace('.0', '') };
  }

  const counts = slots
    ? {
        all: slots.length,
        available: slots.filter((s) => s.status === 'available').length,
        held: slots.filter((s) => s.status === 'held').length,
        booked: slots.filter((s) => s.status === 'booked').length,
      }
    : null;

  return (
    <div className="py-6">
      <section className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-brand-light">Availability Engine</span>
            <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
            <span className="text-xs text-text-muted">Slot service active</span>
          </div>
          <h1 className="text-3xl text-text">Manage clinic slots</h1>
          <p className="max-w-2xl text-sm text-text-muted">
            Generate bookable windows for patients and manage existing calendar commitments. Overlapping or past windows are
            always rejected before anything is saved.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-full bg-surface-muted px-4 py-2 shadow-sm">
            <Icon name="verified_user" size="18px" className="text-brand-light" />
            <span className="text-sm text-text">
              Timezone: <strong className="font-semibold text-brand">{detectedTimezone()}</strong>
            </span>
          </div>
          <div className="flex items-center gap-4 rounded-xl border border-border bg-surface px-4 py-3 shadow-[0_1px_3px_rgba(27,67,50,0.04)]">
            <div className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Open windows</span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-serif text-2xl tabular-nums text-text">{activeWindows ?? '—'}</span>
                <span className="text-xs text-text-muted">upcoming</span>
              </div>
            </div>
            <svg aria-hidden="true" className="h-9 w-20 text-brand" fill="none" viewBox="0 0 80 36">
              <rect fill="currentColor" fillOpacity="0.2" height="16" rx="3" width="8" x="2" y="18" />
              <rect fill="currentColor" fillOpacity="0.45" height="24" rx="3" width="8" x="14" y="10" />
              <rect fill="currentColor" fillOpacity="0.3" height="20" rx="3" width="8" x="26" y="14" />
              <rect fill="currentColor" height="30" rx="3" width="8" x="38" y="4" />
              <rect fill="currentColor" fillOpacity="0.6" height="22" rx="3" width="8" x="50" y="12" />
              <rect fill="currentColor" fillOpacity="0.25" height="14" rx="3" width="8" x="62" y="20" />
            </svg>
          </div>
        </div>
      </section>

      {/* Batch slot generator */}
      <div className="card relative mb-6 flex flex-col gap-5 overflow-hidden">
        <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-brand-tint/20 blur-3xl" />

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-tint/40 text-brand">
              <Icon name="auto_schedule" size="22px" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold text-text">Batch slot generator</span>
              <span className="text-xs text-text-muted">Overlap-safe scheduling · future windows only</span>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-text-muted md:self-auto">
            <Icon name="shield" size="14px" className="text-brand-light" />
            <span>Overlap guard active</span>
          </div>
        </div>

        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <div className="flex flex-col gap-1 md:col-span-3">
              <label htmlFor="date" className="flex items-center gap-1 text-xs font-semibold text-text-muted">
                <span>Target date</span>
                <span className="font-bold text-danger">*</span>
              </label>
              <input id="date" type="date" min={today} className="input" value={form.date} onChange={update('date')} required />
            </div>
            <div className="flex flex-col gap-1 md:col-span-2">
              <label htmlFor="from" className="text-xs font-semibold text-text-muted">From time</label>
              <input id="from" type="time" className="input" value={form.from} onChange={update('from')} required />
            </div>
            <div className="flex flex-col gap-1 md:col-span-2">
              <label htmlFor="to" className="text-xs font-semibold text-text-muted">To time</label>
              <input id="to" type="time" className="input" value={form.to} onChange={update('to')} required />
            </div>
            <div className="flex flex-col gap-1 md:col-span-5">
              <span className="text-xs font-semibold text-text-muted">Slot duration</span>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-surface-muted p-1">
                {['15', '30', '60'].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, slotMinutes: mins }))}
                    className={`rounded-full px-2 py-1.5 text-sm font-medium transition-all ${
                      form.slotMinutes === mins ? 'bg-brand text-white shadow-sm' : 'text-text-muted hover:text-text'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live calculation strip */}
          <div className="flex flex-col gap-3 rounded-xl bg-surface-muted p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-tint/60 text-brand">
                <Icon name="calculate" size="18px" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-light">Calculation</span>
                {projection?.error ? (
                  <span className="text-sm font-medium text-danger-dark">{projection.error}</span>
                ) : projection ? (
                  <span className="text-sm font-semibold text-text">
                    {projection.count} slot(s) will be generated ({projection.hours}h ÷ {form.slotMinutes} min)
                  </span>
                ) : (
                  <span className="text-sm text-text-muted">Enter a time range to preview</span>
                )}
                <span className="mt-0.5 text-xs text-text-muted">
                  Max range 12 hours. Range must be an exact multiple of the slot length.
                </span>
              </div>
            </div>
            <button type="submit" className="btn-primary shrink-0" disabled={creating}>
              <Icon name="bolt" size="18px" />
              <span>{creating ? 'Generating…' : 'Generate & publish slots'}</span>
            </button>
          </div>

          {formError && (
            <div className="flex items-center gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-dark">
              <Icon name="error" size="16px" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex items-center gap-2 px-1 text-xs text-text-muted">
            <Icon name="info" size="16px" className="text-brand-light" />
            <span>Any slot that collides with an existing window on this calendar is rejected before it's saved.</span>
          </div>
        </form>
      </div>

      {/* Slot explorer */}
      <div className="card flex flex-col gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-full bg-surface-muted p-1">
              <button
                type="button"
                title="Previous day"
                className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-container hover:text-text"
                onClick={() => shiftListDate(-1)}
              >
                <Icon name="chevron_left" size="20px" />
              </button>
              <div className="flex items-center gap-1.5 px-3 text-sm font-semibold text-brand">
                <Icon name="event" size="18px" className="text-brand-light" />
                <span>{listDate ? dateOnly(`${listDate}T00:00:00`) : 'All upcoming'}</span>
              </div>
              <button
                type="button"
                title="Next day"
                className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-container hover:text-text"
                onClick={() => shiftListDate(1)}
              >
                <Icon name="chevron_right" size="20px" />
              </button>
            </div>
            {listDate && (
              <button type="button" className="btn-secondary" onClick={() => setListDate(null)}>
                <Icon name="close" size="16px" />
                <span>Clear date</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto rounded-full border border-border bg-canvas p-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatusFilter(f.key)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  statusFilter === f.key ? 'bg-brand text-white shadow-sm' : 'text-text-muted hover:text-text'
                }`}
              >
                {f.label} {counts ? `(${counts[f.key]})` : ''}
              </button>
            ))}
          </div>
        </div>

        {slots === null && !error && <Spinner />}
        {error && <ErrorMessage message={error} onRetry={() => load(listDate)} />}
        {slots && slots.length === 0 && (
          <EmptyState message={listDate ? 'No slots on this day' : 'No upcoming slots yet'} />
        )}

        {slots && slots.length > 0 && (() => {
          const visible = statusFilter === 'all' ? slots : slots.filter((s) => s.status === statusFilter);
          return visible.length === 0 ? (
            <EmptyState message="No slots match this filter" />
          ) : (
            <div className="flex flex-col gap-2">
              {visible.map((s, i) => (
                <div
                  key={s.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-canvas p-4 transition-shadow hover:shadow-sm md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex items-start gap-3 md:items-center">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-surface-muted text-brand">
                      <span className="text-[11px] font-semibold uppercase">#{i + 1}</span>
                      <Icon name={s.status === 'available' ? 'schedule' : 'event_available'} size="16px" className="text-brand-light" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-text">{formatTime(s.startTime)}–{formatTime(s.endTime)}</span>
                        <StatusBadge status={s.status} />
                        <span className="font-mono text-xs text-text-muted">ISO: {new Date(s.startTime).toISOString()}</span>
                      </div>
                      <span className="text-sm text-text-muted">
                        {s.status === 'available'
                          ? 'Open for patient instant booking'
                          : s.status === 'held'
                          ? 'Awaiting patient payment confirmation'
                          : 'Reserved — appointment booked by a patient'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 self-end md:self-center">
                    {s.status === 'available' ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-full bg-danger-bg px-3 py-1.5 text-sm font-semibold text-danger-dark transition-colors hover:bg-danger hover:text-white"
                        onClick={() => setDeleteTarget(s)}
                      >
                        <Icon name="delete" size="16px" />
                        <span>Delete slot</span>
                      </button>
                    ) : (
                      <div className="group relative">
                        <button
                          type="button"
                          disabled
                          className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full bg-surface-container px-3 py-1.5 text-sm font-medium text-text-muted opacity-70"
                        >
                          <Icon name="lock" size="16px" />
                          <span>Delete slot</span>
                        </button>
                        <div className="pointer-events-none absolute right-0 bottom-full z-30 mb-2 hidden w-64 flex-col rounded-lg bg-text px-3 py-2 text-xs text-white shadow-xl group-hover:flex">
                          <span className="font-semibold text-brand-tint">Locked</span>
                          <span>A booked or held slot can't be deleted — it frees up only when the appointment ends.</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {/* Trust / audit footer */}
      <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl bg-surface-container p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Icon name="policy" size="26px" className="text-brand" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-text">Clinical scheduling invariants</span>
            <span className="text-xs text-text-muted">Slots in the past, or locked by an active booking, can never be changed.</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-brand-light" />
          <span className="font-mono text-xs font-medium text-text">All checks passing</span>
        </div>
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete slot"
          message={
            <div className="flex flex-col gap-2">
              <div className="rounded-lg bg-surface-muted p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Target window</p>
                <p className="text-base font-semibold text-brand">{formatTime(deleteTarget.startTime)}–{formatTime(deleteTarget.endTime)}</p>
                <p className="text-sm text-text-muted">{dateOnly(deleteTarget.startTime)}</p>
              </div>
              <p>Deleting this slot removes it from patient search immediately. This can't be undone.</p>
            </div>
          }
          confirmLabel="Delete"
          working={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
