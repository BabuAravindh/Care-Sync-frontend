import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/api';
import Avatar from '../../components/Avatar';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatTime, money } from '../../utils/format';

const MAX_MEDICINES = 20;
const emptyMedicine = () => ({ name: '', dosage: '', duration: '' });

const STATUS_TABS = [
  { key: 'all', label: 'All Appointments' },
  { key: 'booked', label: 'Booked' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

function dateOnly(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' });
}

function daysUntilLabel(startIso) {
  const days = Math.ceil((new Date(startIso).getTime() - Date.now()) / 86400000);
  if (days <= 0) return 'Starts today';
  if (days === 1) return 'Starts tomorrow';
  return `Starts in ${days} days`;
}

function commissionLabel(a) {
  return a.commissionType === 'percent' ? `Platform comm. (${a.commissionValue}%)` : `Platform comm. (flat ₹${a.commissionValue})`;
}

function PrescriptionFormModal({ appointment, onClose, onSaved }) {
  const [notes, setNotes] = useState('');
  const [medicines, setMedicines] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  function updateMedicine(i, field, value) {
    setMedicines((prev) => prev.map((m, idx) => (idx === i ? { ...m, [field]: value } : m)));
  }

  function addMedicine() {
    if (medicines.length >= MAX_MEDICINES) return;
    setMedicines((prev) => [...prev, emptyMedicine()]);
  }

  function removeMedicine(i) {
    setMedicines((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const trimmedNotes = notes.trim();
    if (!trimmedNotes) { setError('Notes are required'); return; }
    if (trimmedNotes.length > 2000) { setError('Notes must be at most 2000 characters'); return; }
    for (const m of medicines) {
      if (!m.name.trim()) { setError('Each medicine needs a name'); return; }
    }

    setSaving(true);
    try {
      const payload = {
        notes: trimmedNotes,
        medicines: medicines
          .filter((m) => m.name.trim())
          .map((m) => ({
            name: m.name.trim(),
            ...(m.dosage.trim() ? { dosage: m.dosage.trim() } : {}),
            ...(m.duration.trim() ? { duration: m.duration.trim() } : {}),
          })),
      };
      await api(`/appointments/${appointment.id}/prescription`, { method: 'POST', body: payload });
      toast.success('Prescription added');
      onSaved();
    } catch (err) {
      toast.error(err.message);
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Author prescription &amp; encounter notes" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="-mt-2 flex flex-wrap items-center gap-2">
          <span className="rounded bg-surface-container px-2 py-0.5 text-xs font-semibold text-text-muted">
            Appointment #{appointment.id}
          </span>
          <span className="text-sm text-text-muted">
            Patient: <strong className="font-semibold text-brand">{appointment.patient?.name}</strong>
          </span>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="notes" className="flex items-center gap-1 text-sm font-semibold text-brand">
              <span>Doctor encounter notes</span>
              <span className="font-bold text-danger">*</span>
            </label>
            <span className="text-xs text-text-muted">Confidential clinical record</span>
          </div>
          <textarea
            id="notes"
            className="input min-h-24 leading-relaxed"
            placeholder="Type clinical diagnosis, patient response, and lifestyle modifications…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={2000}
            required
          />
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-border bg-canvas p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-brand">Prescribed medications</span>
                <span className="rounded-full bg-brand-tint/50 px-2.5 py-0.5 text-xs font-medium text-brand-dark">
                  {medicines.length} added
                </span>
              </div>
              <span className="text-xs text-text-muted">Structured array: [ {'{ name, dosage, duration }'} ]</span>
            </div>
            {medicines.length < MAX_MEDICINES && (
              <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" onClick={addMedicine}>
                <Icon name="add" size="16px" />
                <span>Add another medicine</span>
              </button>
            )}
          </div>

          {medicines.length === 0 && <p className="text-sm text-text-muted">No medicines added yet.</p>}

          <div className="flex flex-col gap-3">
            {medicines.map((m, i) => (
              <div key={i} className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-surface p-3 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-5">
                  <label className="mb-1 block text-xs font-medium text-text-muted">Medicine name</label>
                  <input
                    className="input"
                    placeholder="Drug name &amp; strength"
                    value={m.name}
                    onChange={(e) => updateMedicine(i, 'name', e.target.value)}
                    maxLength={100}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-medium text-text-muted">Dosage &amp; frequency</label>
                  <input
                    className="input"
                    placeholder="e.g. 1 tablet once daily"
                    value={m.dosage}
                    onChange={(e) => updateMedicine(i, 'dosage', e.target.value)}
                    maxLength={100}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-text-muted">Duration</label>
                  <input
                    className="input"
                    placeholder="e.g. 14 days"
                    value={m.duration}
                    onChange={(e) => updateMedicine(i, 'duration', e.target.value)}
                    maxLength={100}
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    aria-label="Remove medicine"
                    className="rounded-lg p-2 text-text-muted hover:bg-danger-bg hover:text-danger-dark"
                    onClick={() => removeMedicine(i)}
                  >
                    <Icon name="delete" size="18px" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg bg-surface-container p-3">
          <Icon name="verified_user" size="20px" className="mt-0.5 shrink-0 text-brand-light" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-brand">Rule R15 &amp; access notice</span>
            <p className="text-xs leading-relaxed text-text-muted">
              One prescription per appointment — a duplicate attempt is refused. Only the patient and the attending doctor can read it,
              and it cannot be edited once saved.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
          <div className="hidden items-center gap-1.5 text-xs text-text-muted sm:flex">
            <Icon name="lock" size="16px" className="text-brand-light" />
            <span>Saved prescriptions can't be edited</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Icon name="check_circle" size="18px" />
              <span>{saving ? 'Saving…' : 'Save prescription'}</span>
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function PrescriptionViewModal({ appointmentId, onClose }) {
  const [prescription, setPrescription] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api(`/appointments/${appointmentId}`)
      .then((d) => { if (active) setPrescription(d.prescription); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [appointmentId]);

  return (
    <Modal title="Prescription" onClose={onClose}>
      {error && <ErrorMessage message={error} />}
      {!error && !prescription && <Spinner />}
      {prescription && (
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-border bg-canvas p-4">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-text-muted">Notes</span>
            <p className="whitespace-pre-wrap text-sm text-text">{prescription.notes}</p>
          </div>
          {prescription.medicines?.length > 0 && (
            <div className="table-wrap rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-canvas text-left text-xs font-semibold uppercase tracking-wider text-text-muted">
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Dosage</th>
                    <th className="px-3 py-2">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {prescription.medicines.map((m, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="px-3 py-2 text-text">{m.name}</td>
                      <td className="px-3 py-2 text-text-muted">{m.dosage || '—'}</td>
                      <td className="px-3 py-2 text-text-muted">{m.duration || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function AppointmentRow({ a, working, onComplete, onAddPrescription, onViewPrescription }) {
  const inProgress = a.status === 'booked' && a.canComplete;
  const durationMin = Math.round((new Date(a.slot.endTime) - new Date(a.slot.startTime)) / 60000);

  return (
    <div className="relative rounded-xl bg-surface p-5 shadow-sm transition-shadow hover:shadow-md">
      {inProgress && (
        <div className="absolute -top-2.5 left-5 inline-flex items-center gap-1 rounded-full bg-brand-tint/60 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-brand-dark">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
          <span>IN PROGRESS · ELIGIBLE FOR COMPLETION (RULE R14)</span>
        </div>
      )}
      <div className={`grid grid-cols-1 items-center gap-5 lg:grid-cols-12 ${inProgress ? 'mt-2' : ''}`}>
        {/* Patient identity */}
        <div className="flex items-start gap-3 lg:col-span-4">
          <Avatar name={a.patient?.name} size="h-12 w-12" />
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-base font-semibold text-brand">{a.patient?.name}</span>
              <span className="rounded bg-surface-container px-1.5 py-0.5 text-xs font-semibold text-text-muted">
                ID #{a.patient?.id}
              </span>
            </div>
            {a.status === 'cancelled' && a.cancelledAt && (
              <span className="mt-1 text-xs text-text-muted">Cancelled {formatDateTime(a.cancelledAt)}</span>
            )}
            {a.status === 'booked' && (
              <span className="mt-1 flex items-center gap-1 text-xs text-text-muted">
                <Icon name={inProgress ? 'verified_user' : 'schedule'} size="15px" className={inProgress ? 'text-brand-light' : 'text-text-muted'} />
                <span>{inProgress ? 'Active now' : daysUntilLabel(a.slot.startTime)}</span>
              </span>
            )}
          </div>
        </div>

        {/* Slot timing */}
        <div className="flex flex-col lg:col-span-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            {a.status === 'completed' ? 'Executed slot' : a.status === 'cancelled' ? 'Cancelled slot' : 'Scheduled slot'}
          </span>
          <div className="mt-0.5 flex items-center gap-1.5 text-text">
            <Icon
              name={a.status === 'completed' ? 'check_circle' : a.status === 'cancelled' ? 'event_busy' : 'event_available'}
              size="18px"
              className={a.status === 'completed' ? 'text-brand-light' : a.status === 'cancelled' ? 'text-text-muted' : 'text-brand'}
            />
            <span className="text-sm font-semibold">{dateOnly(a.slot.startTime)}</span>
          </div>
          <span className="text-sm text-text-muted">
            {a.status === 'completed'
              ? `Concluded ${formatTime(a.slot.endTime)} (${durationMin} min duration)`
              : `${formatTime(a.slot.startTime)} – ${formatTime(a.slot.endTime)}`}
          </span>
        </div>

        {/* Financial breakdown */}
        <div className="flex flex-col lg:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Financial breakdown</span>
          <div className="mt-0.5 flex flex-col">
            <div className="flex items-center justify-between text-sm text-text">
              <span>Doctor fee:</span>
              <span className="font-semibold text-brand">{money(a.doctorFee)}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>{commissionLabel(a)}:</span>
              <span>-{money(a.commissionAmount)}</span>
            </div>
            {a.status === 'completed' ? (
              <div className="flex items-center justify-between pt-0.5 text-xs font-semibold text-brand-light">
                <span>Disbursed to doctor:</span>
                <span>{money(a.doctorFee)}</span>
              </div>
            ) : a.status === 'cancelled' ? (
              <div className="flex items-center justify-between pt-0.5 text-xs font-medium text-text-muted">
                <span>Refund:</span>
                <StatusBadge status={a.paymentStatus} />
              </div>
            ) : (
              <div className="flex items-center justify-between pt-0.5 text-xs font-medium text-brand-light">
                <span>Patient total paid:</span>
                <span>{money(a.totalFee)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Action column */}
        <div className="flex flex-col items-end justify-center gap-1.5 lg:col-span-3">
          <StatusBadge status={a.status} />
          {a.status === 'booked' && (
            <>
              <button
                type="button"
                className={`flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-all sm:w-auto disabled:cursor-not-allowed ${
                  a.canComplete ? 'bg-brand text-white shadow-sm hover:bg-brand-dark' : 'bg-surface-container text-text-muted opacity-70'
                }`}
                disabled={!a.canComplete || working === a.id}
                title={!a.canComplete ? 'Available after the appointment starts' : undefined}
                onClick={() => onComplete(a)}
              >
                <Icon name={a.canComplete ? 'task_alt' : 'lock_clock'} size="18px" />
                <span>Complete appointment</span>
              </button>
              <span className={`text-right text-[11px] font-medium ${a.canComplete ? 'text-brand-light' : 'text-text-muted'}`}>
                {a.canComplete
                  ? 'Rule R14: active window reached. Eligible for completion.'
                  : 'Available after appointment start time (Rule R14).'}
              </span>
            </>
          )}
          {a.status === 'completed' && !a.hasPrescription && (
            <>
              <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => onAddPrescription(a)}>
                <Icon name="prescriptions" size="18px" className="text-brand-light" />
                <span>Add prescription</span>
              </button>
              <span className="text-right text-[11px] text-text-muted">No prescription on file yet.</span>
            </>
          )}
          {a.status === 'completed' && a.hasPrescription && (
            <>
              <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => onViewPrescription(a.id)}>
                <Icon name="prescriptions" size="18px" className="text-brand-light" />
                <span>View prescription</span>
              </button>
              <span className="text-right text-[11px] text-text-muted">Rx on file as structured JSONB.</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DoctorAppointmentsPage() {
  const [appointments, setAppointments] = useState(null);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(null);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [prescriptionTarget, setPrescriptionTarget] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const toast = useToast();

  const load = useCallback(async () => {
    setError('');
    setAppointments(null);
    try {
      const data = await api('/appointments');
      data.sort((a, b) => new Date(a.slot.startTime) - new Date(b.slot.startTime));
      setAppointments(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial bootstrap fetch, not a render loop
  useEffect(() => { load(); }, [load]);

  async function confirmComplete() {
    const id = completeTarget.id;
    setWorking(id);
    try {
      await api(`/appointments/${id}/complete`, { method: 'PATCH' });
      toast.success('Appointment marked as completed');
      setCompleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(null);
    }
  }

  if (appointments === null && !error) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  const bookedCount = appointments.filter((a) => a.status === 'booked').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;
  const liveQueueCount = appointments.filter((a) => a.status === 'booked' && a.canComplete).length;
  const doctorRetainedNet = appointments
    .filter((a) => a.status === 'completed')
    .reduce((sum, a) => sum + Number(a.doctorFee), 0);

  const filtered = appointments.filter((a) => {
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchesSearch = (a.patient?.name || '').toLowerCase().includes(search.trim().toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="flex flex-col gap-6 py-6">
      {/* Top banner / clinical context bar */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex flex-col">
          <div className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
            <span>Clinical practice suite</span>
            <Icon name="chevron_right" size="14px" />
            <span className="font-semibold text-brand-light">Ledger &amp; pharmacotherapy</span>
          </div>
          <h1 className="mt-1 text-3xl text-text">Appointments ledger</h1>
          <p className="mt-0.5 text-sm text-text-muted">
            Review encounters, enforce timing guardrails (Rule R14), and write prescriptions (Rule R15).
          </p>
        </div>
        <div className="flex items-center gap-1.5 self-start rounded-full bg-surface-container p-1.5 shadow-sm md:self-auto">
          <div className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-brand-light" />
            <span className="text-xs text-text-muted">Live queue:</span>
            <span className="text-sm font-bold text-brand">{liveQueueCount} active</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 text-text-muted">
            <Icon name="payments" size="16px" className="text-brand-light" />
            <span className="text-xs">Doctor retained (net):</span>
            <span className="text-sm font-bold text-brand">{money(doctorRetainedNet)}</span>
          </div>
        </div>
      </div>

      {/* Filter strip & search row */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="inline-flex self-start rounded-full bg-surface-container p-1 shadow-sm">
          {STATUS_TABS.map((t) => {
            const count = t.key === 'all' ? appointments.length : t.key === 'booked' ? bookedCount : t.key === 'completed' ? completedCount : cancelledCount;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusFilter(t.key)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                  statusFilter === t.key ? 'bg-surface text-brand shadow-sm font-semibold' : 'text-text-muted hover:text-text'
                }`}
              >
                {t.label} <span className="ml-1 text-xs font-normal text-text-muted">({count})</span>
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:w-80">
          <Icon name="search" size="18px" className="absolute top-1/2 left-3 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            className="input rounded-full pl-9"
            placeholder="Search patient name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {appointments.length === 0 && <EmptyState message="No appointments yet" />}
      {appointments.length > 0 && filtered.length === 0 && (
        <EmptyState message="No matching appointments. Try adjusting your search or filter." />
      )}

      {filtered.length > 0 && (
        <div className="flex flex-col gap-4">
          {filtered.map((a) => (
            <AppointmentRow
              key={a.id}
              a={a}
              working={working}
              onComplete={setCompleteTarget}
              onAddPrescription={setPrescriptionTarget}
              onViewPrescription={setViewTarget}
            />
          ))}
        </div>
      )}

      {/* Compliance callout */}
      <div className="mt-2 flex flex-col items-start justify-between gap-3 rounded-xl bg-surface-muted p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5">
          <Icon name="security" size="22px" className="mt-0.5 text-brand-light" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-brand">CareSync clinical guardrails</span>
            <span className="text-sm text-text-muted">
              Rule R14 restricts marking an appointment complete before the slot starts. Rule R15 enforces a single prescription per appointment.
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs text-text-muted shadow-sm">
          <Icon name="verified" size="16px" className="text-brand-light" />
          <span>Rules enforced server-side</span>
        </div>
      </div>

      {completeTarget && (
        <ConfirmDialog
          title="Complete appointment"
          message="Mark this appointment as completed?"
          confirmLabel="Complete"
          working={working === completeTarget.id}
          onConfirm={confirmComplete}
          onCancel={() => setCompleteTarget(null)}
        />
      )}

      {prescriptionTarget && (
        <PrescriptionFormModal
          appointment={prescriptionTarget}
          onClose={() => setPrescriptionTarget(null)}
          onSaved={() => { setPrescriptionTarget(null); load(); }}
        />
      )}

      {viewTarget && (
        <PrescriptionViewModal appointmentId={viewTarget} onClose={() => setViewTarget(null)} />
      )}
    </div>
  );
}
