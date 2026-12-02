import { useState } from 'react';
import { api } from '../../api/api';
import Icon from '../../components/Icon';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { money } from '../../utils/format';

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function initials(name) {
  return (name || '')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function DoctorProfilePage() {
  const { user, doctorProfile, refreshMe } = useAuth();
  const { commissionType, commissionValue } = useSettings();
  const toast = useToast();
  const [form, setForm] = useState({
    specialization: doctorProfile.specialization,
    experienceYears: doctorProfile.experienceYears,
    fee: doctorProfile.fee,
    bio: doctorProfile.bio || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  const feeNumber = Number(form.fee);
  const feeValid = form.fee !== '' && !Number.isNaN(feeNumber) && feeNumber >= 0;
  const commissionAmount = feeValid
    ? commissionType === 'fixed' ? round2(commissionValue) : round2((feeNumber * commissionValue) / 100)
    : 0;
  const totalFee = feeValid ? round2(feeNumber + commissionAmount) : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.fee === '' || Number(form.fee) < 0 || Number.isNaN(Number(form.fee))) {
      setError('Fee must be a number of 0 or more');
      return;
    }
    setSaving(true);
    try {
      await api('/doctors/me', {
        method: 'PUT',
        body: {
          specialization: form.specialization,
          experienceYears: Number(form.experienceYears),
          fee: Number(form.fee),
          bio: form.bio,
        },
      });
      await refreshMe();
      toast.success('Profile updated');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="py-6">
      <section className="mb-6 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <span className="w-fit rounded-full border border-brand-tint/70 bg-brand-tint/30 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand">
            Profile &amp; fee
          </span>
          <h1 className="text-3xl text-text">My profile</h1>
          <p className="text-sm text-text-muted">Keep your clinical details and consultation fee up to date.</p>
        </div>
      </section>

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-4">
          <div className="card flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand-tint/40 text-lg font-semibold text-brand">
                {initials(user?.name)}
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-base font-semibold text-text">{user?.name}</span>
                <span className="truncate text-sm text-brand-light">{form.specialization}</span>
                <div className="mt-1 flex items-center gap-1 text-text-muted">
                  <Icon name="verified" size="14px" />
                  <span className="text-xs">{form.experienceYears} years experience</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-canvas p-3">
              <Icon name="mail" size="18px" className="text-text-muted" />
              <span className="truncate text-sm text-text-muted">{user?.email}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 lg:col-span-8">
          <div className="card flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-tint/40 text-brand">
                <Icon name="badge" size="20px" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-text">Clinical details</h2>
                <p className="text-sm text-text-muted">Visible to patients browsing doctors</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1 md:col-span-2">
                <label htmlFor="specialization" className="text-xs font-medium text-text-muted">Specialization</label>
                <input id="specialization" className="input" value={form.specialization} onChange={update('specialization')} required />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="experienceYears" className="text-xs font-medium text-text-muted">Experience (years)</label>
                <input id="experienceYears" type="number" min="0" step="1" className="input" value={form.experienceYears} onChange={update('experienceYears')} />
              </div>
              <div className="flex flex-col gap-1 md:col-span-2">
                <label htmlFor="bio" className="text-xs font-medium text-text-muted">Bio</label>
                <textarea id="bio" className="input" rows={4} maxLength={1000} value={form.bio} onChange={update('bio')} />
              </div>
            </div>
          </div>

          <div className="card flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-tint/40 text-brand">
                <Icon name="payments" size="20px" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-text">Consultation fee</h2>
                <p className="text-sm text-text-muted">Set your base rate — the platform fee is calculated automatically</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
              <div className="flex flex-col gap-1 md:col-span-5">
                <label htmlFor="fee" className="text-xs font-medium text-text-muted">Your fee (₹)</label>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-4 font-serif text-lg text-text-muted">₹</span>
                  <input
                    id="fee"
                    type="number"
                    min="0"
                    step="0.01"
                    className="input pl-8 font-serif text-lg"
                    value={form.fee}
                    onChange={update('fee')}
                    required
                  />
                </div>
                <p className="text-xs text-text-muted">Changes apply to new bookings only.</p>
              </div>

              <div className="flex flex-col gap-2 rounded-xl border border-border bg-canvas p-4 md:col-span-7">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-text-muted">Your fee</span>
                  <span className="font-medium text-text">{feeValid ? money(feeNumber) : '—'}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-text-muted">
                    Platform fee ({commissionType === 'fixed' ? money(commissionValue) : `${commissionValue}%`})
                  </span>
                  <span className="font-medium text-brand-light">{feeValid ? `+${money(commissionAmount)}` : '—'}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-brand-tint/30 px-3 py-2">
                  <span className="text-sm font-medium text-brand-dark">Total patient pays</span>
                  <span className="text-lg font-semibold text-brand-dark">{feeValid ? money(totalFee) : '—'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={saving}>
              <Icon name="check_circle" size="18px" />
              <span>{saving ? 'Saving…' : 'Save changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
