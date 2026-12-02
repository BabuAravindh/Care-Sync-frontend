import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/api';
import Avatar from '../../components/Avatar';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import { useSettings } from '../../context/SettingsContext';
import { formatDateTime, money, timeAgo } from '../../utils/format';

export default function AdminDashboardPage() {
  const { commissionType, commissionValue } = useSettings();
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState(null);
  const [recent, setRecent] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setStats(null);
    try {
      const [statsRes, pendingRes, recentRes] = await Promise.all([
        api('/admin/stats'),
        api('/admin/doctors?status=pending'),
        api('/admin/appointments'),
      ]);
      setStats(statsRes);
      setPending(pendingRes);
      setRecent(recentRes);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time bootstrap fetch, not a render loop
  useEffect(() => { load(); }, [load]);

  if (stats === null && !error) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  const previewRows = (pending || []).slice(0, 4);
  const recentRows = (recent || []).slice(0, 4);
  const total = stats.totalAppointments || 0;
  const pct = (n) => (total ? Math.round((n / total) * 100 * 10) / 10 : 0);
  const completionRate = total ? Math.round((stats.completed / total) * 100) : 0;

  return (
    <div className="py-6">
      {/* Eyebrow & live status header */}
      <div className="flex flex-col gap-4 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col">
          <div className="mb-1 flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-text-muted">Admin Portal</span>
            <span className="text-[12px] text-text-muted">•</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-light">Executive overview</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint/60 px-2.5 py-0.5 text-xs font-medium text-brand-dark">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-light" />
              GET /admin/stats synced
            </span>
          </div>
          <h1 className="font-serif text-3xl tracking-tight text-text">Platform overview &amp; telemetry</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/settings" className="group flex items-center gap-2 rounded-full bg-surface-container px-4 py-2 text-sm font-medium text-text transition-all hover:bg-surface-muted">
            <Icon name="tune" size="18px" className="text-text-muted" />
            <span>Adjust commission</span>
          </Link>
          <Link to="/admin/users" className="group flex items-center gap-2 rounded-full bg-surface-container px-4 py-2 text-sm font-medium text-text transition-all hover:bg-surface-muted">
            <Icon name="manage_accounts" size="18px" className="text-text-muted" />
            <span>Inspect users</span>
          </Link>
          <Link to="/admin/doctors" className="flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-dark">
            <Icon name="verified_user" size="18px" />
            <span>Review pending doctors ({stats.pendingDoctors})</span>
          </Link>
        </div>
      </div>

      {/* Primary stats grid (schema-exact from GET /admin/stats) */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl bg-surface p-5 shadow-sm transition-shadow hover:shadow-md">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Total users</span>
              <span className="mt-1 font-serif text-4xl leading-none text-brand-dark">{stats.totalUsers}</span>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-muted text-brand transition-colors group-hover:bg-brand-tint">
              <Icon name="group" size="24px" />
            </div>
          </div>
          <div className="mt-4 border-t border-border pt-2 text-sm text-text-muted">Active patient accounts</div>
        </div>

        <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl bg-surface p-5 shadow-sm transition-shadow hover:shadow-md">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Approved doctors</span>
              <span className="mt-1 font-serif text-4xl leading-none text-brand-dark">{stats.approvedDoctors}</span>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-tint/60 text-brand-dark">
              <Icon name="clinical_notes" size="24px" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-2 text-sm text-text-muted">
            <span>Active clinical registry</span>
            <span className="text-xs font-semibold text-brand-light">100% verified</span>
          </div>
        </div>

        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-surface p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Pending doctors</span>
                {stats.pendingDoctors > 0 && (
                  <span className="rounded-full bg-danger-bg px-2 py-0.5 text-[11px] font-bold text-danger-dark">Action</span>
                )}
              </div>
              <span className="mt-1 font-serif text-4xl leading-none text-brand-dark">{stats.pendingDoctors}</span>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-danger-bg text-danger-dark">
              <Icon name="pending_actions" size="24px" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-2 text-sm">
            <span className="text-text-muted">Requires credential review</span>
            <Link to="/admin/doctors" className="flex items-center gap-0.5 text-xs font-semibold text-brand underline hover:text-brand-light">
              Review now <Icon name="arrow_forward" size="14px" />
            </Link>
          </div>
        </div>

        <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl bg-surface p-5 shadow-sm transition-shadow hover:shadow-md">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Total appointments</span>
              <span className="mt-1 font-serif text-4xl leading-none text-brand-dark">{stats.totalAppointments}</span>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-muted text-brand transition-colors group-hover:bg-brand-tint">
              <Icon name="calendar_month" size="24px" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-2 text-sm text-text-muted">
            <span>All-time booking volume</span>
            <span className="text-xs font-semibold text-brand-light">{completionRate}% completed</span>
          </div>
        </div>
      </div>

      {/* Breakdown + telemetry dual panel */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-xl bg-surface p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between pb-2">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container text-brand">
                <Icon name="donut_large" size="20px" />
              </div>
              <div>
                <h2 className="font-serif text-lg text-text">Appointment lifecycle breakdown</h2>
                <p className="text-xs text-text-muted">Breakdown across {total} aggregate bookings</p>
              </div>
            </div>
            <span className="rounded-full bg-surface-container px-3 py-1 font-mono text-xs text-text">Rule R9/R10 conforming</span>
          </div>

          <div className="my-4 flex h-3 w-full overflow-hidden rounded-full bg-surface-container">
            <div className="h-full bg-brand-light" style={{ width: `${pct(stats.completed)}%` }} title={`Completed: ${pct(stats.completed)}%`} />
            <div className="h-full bg-brand" style={{ width: `${pct(stats.booked)}%` }} title={`Booked: ${pct(stats.booked)}%`} />
            <div className="h-full bg-border-strong" style={{ width: `${pct(stats.cancelled)}%` }} title={`Cancelled: ${pct(stats.cancelled)}%`} />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="flex flex-col rounded-lg bg-surface-muted p-3">
              <div className="mb-1 flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-light" />
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Completed</span>
              </div>
              <span className="font-serif text-2xl font-bold text-brand-dark">{stats.completed}</span>
              <span className="mt-0.5 text-xs text-text-muted">Finished encounters</span>
            </div>
            <div className="flex flex-col rounded-lg bg-surface-muted p-3">
              <div className="mb-1 flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand" />
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Booked</span>
              </div>
              <span className="font-serif text-2xl font-bold text-brand-dark">{stats.booked}</span>
              <span className="mt-0.5 text-xs text-text-muted">Upcoming active slots</span>
            </div>
            <div className="flex flex-col rounded-lg bg-surface-muted p-3">
              <div className="mb-1 flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Cancelled</span>
              </div>
              <span className="font-serif text-2xl font-bold text-brand-dark">{stats.cancelled}</span>
              <span className="mt-0.5 text-xs text-text-muted">&gt;24h policy return</span>
            </div>
          </div>
        </div>

        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-brand p-6 text-white shadow-sm lg:col-span-5">
          <div className="pointer-events-none absolute -top-12 -right-12 h-48 w-48 rounded-full bg-brand-light/20 blur-2xl" />
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="shield" size="20px" className="text-brand-tint" />
                <span className="text-xs font-semibold uppercase tracking-widest text-brand-tint">Commission engine</span>
              </div>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-brand-tint">Rule R9 &amp; R10</span>
            </div>
            <div className="mb-6">
              <span className="text-xs uppercase tracking-wider text-white/70">Current platform commission</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-serif text-4xl tracking-tight text-white">
                  {commissionType === 'fixed' ? money(commissionValue) : `${commissionValue}%`}
                </span>
                <span className="rounded-full bg-brand-light px-2 py-0.5 text-xs font-semibold text-white">
                  {commissionType === 'fixed' ? 'Fixed per booking' : 'Of doctor fee'}
                </span>
              </div>
              <p className="mt-1 text-sm text-white/70">Snapshot onto every appointment at booking time &mdash; later changes never affect past bookings.</p>
            </div>
          </div>
          <div className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-white">Double-booking guard (R22)</span>
              <span className="flex items-center gap-1 text-xs font-semibold text-brand-tint">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-tint" /> enforced
              </span>
            </div>
            <div className="flex flex-col gap-1 font-mono text-[12px] text-white/70">
              <div className="flex items-center justify-between">
                <span className="truncate">uniq_booked_slot</span>
                <span className="text-brand-tint">partial unique index</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="truncate">uniq_doctor_slot_start</span>
                <span className="text-brand-tint">unique index</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent platform activity */}
      <div className="card !p-0 overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container text-brand">
              <Icon name="receipt_long" size="20px" />
            </div>
            <div>
              <h2 className="font-serif text-lg text-text">Recent platform activity</h2>
              <p className="text-xs text-text-muted">Doctor fee, commission snapshot and status per appointment</p>
            </div>
          </div>
          <Link to="/admin/appointments" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:text-brand-light">
            View all {stats.totalAppointments} records
            <Icon name="chevron_right" size="16px" />
          </Link>
        </div>

        {recentRows.length === 0 ? (
          <p className="px-5 py-6 text-sm text-text-muted">No appointments yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-muted text-xs font-semibold uppercase tracking-wider text-text-muted">
                  <th className="px-5 py-2">Doctor &amp; patient</th>
                  <th className="px-4 py-2">Scheduled window</th>
                  <th className="px-4 py-2 text-right">Doctor fee</th>
                  <th className="px-4 py-2 text-right">Commission</th>
                  <th className="px-4 py-2 text-right">Total fee</th>
                  <th className="px-5 py-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {recentRows.map((a) => (
                  <tr key={a.id} className="transition-colors hover:bg-surface-muted/60">
                    <td className="px-5 py-3">
                      <div className="flex flex-col">
                        <span className="font-semibold text-text">{a.doctor?.name}</span>
                        <span className="text-xs text-text-muted">Patient: {a.patient?.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-text">{formatDateTime(a.slot.startTime)}</span>
                        <span className="text-xs text-text-muted">{a.doctor?.specialization}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-text">{money(a.doctorFee)}</td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-brand-light">+{money(a.commissionAmount)}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-brand-dark">{money(a.totalFee)}</td>
                    <td className="px-5 py-3 text-center">
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center gap-2 bg-surface-muted px-5 py-3 text-xs text-text-muted">
          <Icon name="verified" size="16px" className="text-brand-light" />
          <span>Snapshot guarantee: doctor fee and platform commission are locked at reservation time (R9).</span>
        </div>
      </div>

      {/* Pending clinicians queue */}
      <div className="card !p-0 mt-6">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-light">Pending clinicians</p>
            <h2 className="text-lg text-text">Doctor approvals queue</h2>
          </div>
          <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-danger-bg px-2 text-xs font-semibold text-danger-dark">
            {stats.pendingDoctors}
          </span>
        </div>

        {previewRows.length === 0 ? (
          <p className="px-5 py-6 text-sm text-text-muted">No doctors are waiting for approval right now.</p>
        ) : (
          <div className="flex flex-col">
            {previewRows.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 last:border-0">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={d.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text">{d.name}</p>
                    <p className="truncate text-xs text-text-muted">
                      <span className="text-brand-light">{d.specialization}</span> · {d.experienceYears} yrs · Applied {timeAgo(d.createdAt)}
                    </p>
                  </div>
                </div>
                <Link to="/admin/doctors" className="btn-secondary shrink-0">
                  <span>Review</span>
                  <Icon name="arrow_forward" size="16px" />
                </Link>
              </div>
            ))}
          </div>
        )}

        {stats.pendingDoctors > previewRows.length && (
          <Link to="/admin/doctors" className="flex items-center justify-center gap-1 px-5 py-3 text-sm font-medium text-brand hover:text-brand-dark">
            <span>View all {stats.pendingDoctors} pending approvals</span>
            <Icon name="arrow_forward" size="16px" />
          </Link>
        )}
      </div>
    </div>
  );
}
