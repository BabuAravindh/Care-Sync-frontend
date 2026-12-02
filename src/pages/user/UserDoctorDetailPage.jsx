import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/api';
import Avatar from '../../components/Avatar';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Spinner from '../../components/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { dayRange, formatTime, money } from '../../utils/format';
import { openCheckout } from '../../utils/payment';

function todayStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// A two-week date-tab strip, mirroring the mockup's pill row above the slot grid.
function nextDays(n) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      value: todayStr(d),
      label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    };
  });
}

const commissionLabel = (doctor) =>
  doctor.commissionType === 'percent' ? `Platform Commission (${doctor.commissionValue}%)` : 'Platform Commission (Fixed)';

export default function UserDoctorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { appName } = useSettings();
  const slotSectionRef = useRef(null);

  const [doctor, setDoctor] = useState(null);
  const [doctorError, setDoctorError] = useState('');
  const [date, setDate] = useState(todayStr());
  const [slots, setSlots] = useState(null);
  const [slotsError, setSlotsError] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [booking, setBooking] = useState(false);

  const loadDoctor = useCallback(async () => {
    setDoctorError('');
    setDoctor(null);
    try {
      setDoctor(await api(`/doctors/${id}`));
    } catch (err) {
      setDoctorError(err.message);
    }
  }, [id]);

  const loadSlots = useCallback(async () => {
    setSlotsError('');
    setSlots(null);
    setSelectedSlot(null);
    try {
      const { from, to } = dayRange(date);
      setSlots(await api(`/doctors/${id}/slots?from=${from}&to=${to}`));
    } catch (err) {
      setSlotsError(err.message);
    }
  }, [id, date]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial bootstrap fetch, not a render loop
  useEffect(() => { loadDoctor(); }, [loadDoctor]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- date-driven bootstrap fetch, not a render loop
  useEffect(() => { loadSlots(); }, [loadSlots]);

  async function confirmBooking() {
    if (!selectedSlot) return;
    setBooking(true);
    try {
      const { appointment, payment } = await api('/appointments', { method: 'POST', body: { slotId: selectedSlot.id } });
      setSelectedSlot(null);
      openCheckout({
        appointment, payment, user, appName,
        onPaid: () => { toast.success('Appointment booked'); navigate('/user/appointments'); },
        onFailed: (message) => { toast.error(message); navigate('/user/appointments'); },
      });
    } catch (err) {
      toast.error(err.message);
      setSelectedSlot(null);
      loadSlots();
    } finally {
      setBooking(false);
    }
  }

  if (doctorError) return <ErrorMessage message={doctorError} onRetry={loadDoctor} />;
  if (!doctor) return <Spinner />;

  const morning = slots?.filter((s) => new Date(s.startTime).getHours() < 12) ?? [];
  const afternoon = slots?.filter((s) => new Date(s.startTime).getHours() >= 12) ?? [];

  const slotButton = (s) => {
    const available = s.status === 'available';
    const selected = selectedSlot?.id === s.id;
    return (
      <button
        key={s.id}
        type="button"
        disabled={!available}
        onClick={() => setSelectedSlot(s)}
        className={`group relative flex items-center justify-between rounded-xl p-3.5 text-left transition-all ${
          selected
            ? 'bg-brand text-white shadow-sm'
            : available
              ? 'bg-canvas hover:bg-surface-muted'
              : 'cursor-not-allowed bg-surface-container/60 opacity-60'
        }`}
        title={available ? undefined : `Slot ${s.status}`}
      >
        <div className="flex flex-col">
          <span className={`text-sm font-semibold ${selected ? 'text-white' : available ? 'text-text' : 'text-text-muted line-through'}`}>
            {formatTime(s.startTime)} – {formatTime(s.endTime)}
          </span>
          <span className={`text-xs font-medium ${selected ? 'text-brand-tint' : available ? 'text-brand-light' : 'text-text-muted'}`}>
            {selected ? 'Active selection' : available ? 'Available' : s.status === 'booked' ? 'Booked' : 'Held'}
          </span>
        </div>
        <Icon
          name={selected ? 'check_circle' : available ? 'radio_button_unchecked' : 'lock'}
          filled={selected}
          size={selected ? '22px' : '20px'}
          className={selected ? 'text-white' : available ? 'text-text-muted group-hover:text-brand' : 'text-text-muted'}
        />
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-6 pb-16">
      {/* Breadcrumb & verified badge */}
      <div className="flex flex-col gap-4 py-2 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex items-center gap-2 text-xs font-medium text-text-muted">
          <Link to="/user/doctors" className="flex items-center gap-1 transition-colors hover:text-brand">
            <Icon name="arrow_back" size="16px" />
            <span>Find Doctors</span>
          </Link>
          <span>/</span>
          <span className="font-semibold text-text">{doctor.name}</span>
          <span>/</span>
          <span className="rounded-full bg-brand-tint/40 px-2 py-0.5 uppercase tracking-wider text-brand-dark">Booking Slot</span>
        </nav>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-text-muted sm:self-auto">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
          Verified Medical Specialist (ID: #DOC-{doctor.id})
        </span>
      </div>

      {/* Hero profile mosaic */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <section className="card relative flex flex-col gap-6 overflow-hidden md:flex-row">
            <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-brand-tint/30 blur-3xl" />

            <div className="relative flex shrink-0 flex-col items-center">
              <div className="relative h-32 w-32 overflow-hidden rounded-xl bg-brand text-4xl font-semibold text-white md:h-40 md:w-40">
                <div className="flex h-full w-full items-center justify-center">
                  {doctor.name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')}
                </div>
                <div className="absolute inset-x-2 bottom-2 rounded-lg bg-canvas/90 px-2 py-1 text-center shadow-sm backdrop-blur-md">
                  <span className="block text-xs font-semibold text-brand-light">{doctor.experienceYears} Years Exp.</span>
                </div>
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide text-brand-dark">
                    {doctor.specialization}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-0.5 text-xs font-medium text-text-muted">
                    <Icon name="verified" size="13px" />
                    Approved Consultant
                  </span>
                </div>
                <h1 className="text-2xl text-text">{doctor.name}</h1>
                <p className="mb-3 text-sm font-medium text-brand-light">{doctor.specialization}</p>
                {doctor.bio && <p className="line-clamp-3 text-sm leading-relaxed text-text-muted">{doctor.bio}</p>}
              </div>

              {/* Quick metrics bar — all three values are real schema fields (no fabricated stats) */}
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-surface-muted p-3">
                <div className="flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-text-muted">Experience</span>
                  <span className="text-lg font-semibold text-brand">{doctor.experienceYears} yrs</span>
                </div>
                <div className="flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-text-muted">Consultation Fee</span>
                  <span className="text-lg font-semibold text-brand">{money(doctor.fee)}</span>
                </div>
                <div className="flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-text-muted">Specialization</span>
                  <span className="truncate text-sm font-semibold text-brand-light">{doctor.specialization}</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Pricing breakdown card */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <section className="card flex h-full flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4">
                <span className="text-xs font-bold uppercase tracking-widest text-brand-light">Transparent Billing</span>
                <span className="rounded-full bg-brand-tint px-2 py-0.5 text-xs font-medium text-brand-dark capitalize">
                  {doctor.commissionType} rate
                </span>
              </div>
              <div className="my-3">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-brand">{money(doctor.totalFee)}</span>
                  <span className="text-sm text-text-muted">/ visit</span>
                </div>
                <p className="mt-1 text-xs text-text-muted">Includes the platform commission, calculated at booking time.</p>
              </div>
              <div className="my-5 flex flex-col gap-3 rounded-xl bg-surface-muted p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-text-muted">Doctor Consultation Fee</span>
                  <span className="font-semibold text-text">{money(doctor.fee)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-text-muted">{commissionLabel(doctor)}</span>
                  <span className="font-semibold text-text">{money(doctor.commissionAmount)}</span>
                </div>
                <div className="my-1 h-px bg-border" />
                <div className="flex items-center justify-between text-sm font-semibold text-text">
                  <span>Total Payable</span>
                  <span className="text-lg font-bold text-brand-light">{money(doctor.totalFee)}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg bg-surface-container p-3.5">
                <Icon name="policy" size="20px" className="mt-0.5 shrink-0 text-brand-light" />
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-text">Cancellation Policy (R11)</span>
                  <p className="mt-0.5 text-xs leading-snug text-text-muted">
                    Free reschedule or full refund up to 24 hrs prior to the appointment. Bookings within 24 hrs are non-cancellable.
                  </p>
                </div>
              </div>
            </div>
            <div className="pt-6">
              <button
                type="button"
                onClick={() => slotSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="btn-primary group w-full"
              >
                <span>Select Available Time Below</span>
                <Icon name="south" size="18px" className="transition-transform group-hover:translate-y-0.5" />
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Slot selection & booking core interface */}
      <div ref={slotSectionRef} className="mt-4 flex flex-col gap-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-brand-light" />
              <span className="text-xs font-semibold uppercase tracking-widest text-brand-light">Real-Time Schedule</span>
            </div>
            <h2 className="mt-1 text-xl text-text">Available Consultation Slots</h2>
            <p className="text-sm text-text-muted">Only future slots are shown. Double-booking is prevented server-side.</p>
          </div>
          <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full bg-surface-container p-1.5">
            {nextDays(14).map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => setDate(d.value)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-all ${
                  date === d.value ? 'bg-surface text-brand shadow-sm' : 'text-text-muted hover:text-text'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Slot grid */}
          <div className="card flex flex-col gap-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <span className="flex items-center gap-2 text-text">
                <span className="h-3.5 w-3.5 rounded-md border border-border bg-canvas" />
                Available
              </span>
              <span className="flex items-center gap-2 font-semibold text-brand">
                <span className="h-3.5 w-3.5 rounded-md bg-brand" />
                Selected
              </span>
              <span className="flex items-center gap-2 text-text-muted opacity-70">
                <span className="h-3.5 w-3.5 rounded-md bg-surface-container" />
                Booked / Held
              </span>
            </div>

            {slots === null && !slotsError && <Spinner />}
            {slotsError && <ErrorMessage message={slotsError} onRetry={loadSlots} />}
            {slots && slots.length === 0 && <EmptyState message="No slots on this day" />}

            {slots && slots.length > 0 && (
              <>
                {morning.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2 text-sm text-text-muted">
                      <Icon name="wb_sunny" size="18px" className="text-brand-light" />
                      <span className="font-semibold text-text">Morning Slots</span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{morning.map(slotButton)}</div>
                  </div>
                )}
                {afternoon.length > 0 && (
                  <div className="flex flex-col gap-3 pt-2">
                    <div className="flex items-center gap-2 text-sm text-text-muted">
                      <Icon name="wb_twilight" size="18px" className="text-brand-light" />
                      <span className="font-semibold text-text">Afternoon Slots</span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{afternoon.map(slotButton)}</div>
                  </div>
                )}
                <div className="flex items-center gap-3 rounded-lg bg-surface-container p-3">
                  <Icon name="sync" size="20px" className="text-brand-light" />
                  <p className="text-xs text-text-muted">
                    Slots refresh whenever you pick a new date. Overlapping or past-time bookings are rejected by the server.
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Booking summary drawer */}
          <div className="sticky top-24 flex flex-col gap-5 lg:col-span-5">
            <section className="card flex flex-col gap-5 shadow-md">
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-2">
                  <Icon name="fact_check" size="22px" className="text-brand" />
                  <h3 className="text-lg text-text">Booking Summary</h3>
                </div>
                <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
                  {selectedSlot ? 'Step 2 of 2' : 'Step 1 of 2'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-surface-muted p-3.5">
                <div className="flex items-center gap-3">
                  <Avatar name={user?.name} size="h-10 w-10" />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-text">{user?.name}</span>
                      <span className="rounded bg-surface-container px-1.5 py-0.5 text-[11px] text-text-muted">Patient #{user?.id}</span>
                    </div>
                    <span className="text-xs text-text-muted">{user?.email}</span>
                  </div>
                </div>
                <Icon name="verified_user" size="20px" className="text-brand-light" />
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-col rounded-lg bg-surface-container p-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Clinician</span>
                  <span className="mt-0.5 text-sm font-semibold text-brand">{doctor.name} ({doctor.specialization})</span>
                </div>
                <div className="flex flex-col rounded-lg bg-brand-tint/40 p-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-brand-dark">Chosen Schedule Time</span>
                  <span className="mt-0.5 text-sm font-bold text-brand-dark">
                    {selectedSlot ? `${date} · ${formatTime(selectedSlot.startTime)} – ${formatTime(selectedSlot.endTime)}` : 'Select a slot to continue'}
                  </span>
                </div>
              </div>

              <div className="pt-1">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-text-muted">Itemized Charges</span>
                <div className="flex flex-col gap-2 text-sm">
                  <div className="flex items-center justify-between text-text-muted">
                    <span>Doctor Consultation Fee</span>
                    <span className="font-medium text-text">{money(doctor.fee)}</span>
                  </div>
                  <div className="flex items-center justify-between text-text-muted">
                    <span>{commissionLabel(doctor)}</span>
                    <span className="font-medium text-text">{money(doctor.commissionAmount)}</span>
                  </div>
                  <div className="my-1 h-px bg-border" />
                  <div className="flex items-center justify-between font-semibold text-text">
                    <span>Total Amount Due</span>
                    <span className="text-lg font-bold text-brand">{money(doctor.totalFee)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg bg-surface-muted p-3.5 text-text-muted">
                <Icon name="info" size="18px" className="mt-0.5 shrink-0 text-brand-light" />
                <p className="text-xs leading-relaxed">
                  <strong>Notice:</strong> Cancellation or rescheduling is permitted up to 24 hours before the slot time (R11). Bookings within 24 hours are non-cancellable.
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  disabled={!selectedSlot || booking}
                  onClick={confirmBooking}
                  className="btn-primary w-full py-3.5"
                >
                  <Icon name="lock" size="20px" />
                  <span>{booking ? 'Processing…' : `Confirm & Book Appointment (${money(doctor.totalFee)})`}</span>
                </button>
                <Link to="/user/doctors" className="rounded-full py-2.5 text-center text-sm font-medium text-text-muted transition-colors hover:bg-surface-container">
                  Cancel &amp; Return to Search
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
