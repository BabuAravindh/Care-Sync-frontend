import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../api/api';
import Avatar from '../../components/Avatar';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Spinner from '../../components/Spinner';
import { useToast } from '../../context/ToastContext';

function shortDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AdminUsersPage() {
  const toast = useToast();
  const [includeInactive, setIncludeInactive] = useState(true);
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [reactivateTarget, setReactivateTarget] = useState(null);

  const load = useCallback(async () => {
    setError('');
    setUsers(null);
    try {
      setUsers(await api('/admin/users?includeInactive=true'));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time bootstrap fetch, not a render loop
  useEffect(() => { load(); }, [load]);

  async function deactivate(user) {
    setWorking(user.id);
    try {
      await api(`/admin/users/${user.id}/deactivate`, { method: 'PATCH' });
      toast.success(`${user.name} deactivated`);
      setDeactivateTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(null);
    }
  }

  async function reactivate(user) {
    setWorking(user.id);
    try {
      await api(`/admin/users/${user.id}/reactivate`, { method: 'PATCH' });
      toast.success(`${user.name} reactivated`);
      setReactivateTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(null);
    }
  }

  const activeCount = users?.filter((u) => u.isActive).length ?? 0;
  const inactiveCount = users ? users.length - activeCount : 0;

  const visibleUsers = useMemo(() => {
    if (!users) return null;
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (!includeInactive && !u.isActive) return false;
      if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, includeInactive, search]);

  return (
    <div className="py-6">
      {/* Top-level context + editorial header */}
      <div className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="flex max-w-2xl flex-col">
          <div className="mb-1 flex items-center gap-2">
            <span className="rounded-full bg-surface-container px-3 py-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
              Identity Lifecycle
            </span>
            <span className="text-xs text-text-muted">•</span>
            <span className="text-xs uppercase tracking-wider text-text-muted">Account deactivation (R33)</span>
          </div>
          <h1 className="font-serif text-4xl tracking-tight text-text">User &amp; patient accounts directory</h1>
          <p className="mt-1 text-base text-text-muted">
            Master directory for identity lifecycle management, soft-deletion audits, and automated clinical reservation deconfliction.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start lg:self-end">
          <div className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 shadow-sm">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-brand-light" />
            <span className="text-sm text-text">{activeCount} Active Users</span>
            <span className="text-sm text-text-muted">/</span>
            <span className="text-sm text-text-muted">{inactiveCount} Deactivated</span>
          </div>
        </div>
      </div>

      {/* Operational overview strip */}
      {users && users.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-xl bg-surface p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-text-muted">Authenticated pool</span>
              <Icon name="health_and_safety" className="text-brand-light" size="22px" />
            </div>
            <div className="mt-4">
              <div className="font-serif text-3xl text-brand-dark">{activeCount}</div>
              <p className="mt-1 text-sm text-text-muted">Active patient credentials with verified status</p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 pt-2 text-brand-light">
              <Icon name="check_circle" size="16px" />
              <span className="text-xs">Tokens evaluated on every request</span>
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-xl bg-surface p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-text-muted">Soft-deleted retention</span>
              <Icon name="person_off" className="text-text-muted" size="22px" />
            </div>
            <div className="mt-4">
              <div className="font-serif text-3xl text-text">{inactiveCount}</div>
              <p className="mt-1 text-sm text-text-muted">Accounts suspended under the R33 deactivation rule</p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 pt-2 text-text-muted">
              <Icon name="lock_clock" size="16px" />
              <span className="text-xs">Historical clinical records preserved</span>
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-xl bg-surface p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-text-muted">Transaction safeguards</span>
              <Icon name="swap_horizontal_circle" className="text-brand" size="22px" />
            </div>
            <div className="mt-4">
              <div className="font-serif text-3xl text-brand-dark">100%</div>
              <p className="mt-1 text-sm text-text-muted">Automated cancellation &amp; notification rollback</p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 pt-2 text-brand">
              <Icon name="verified" size="16px" />
              <span className="text-xs">Atomic DB isolation on deactivation</span>
            </div>
          </div>
        </div>
      )}

      {/* Interactive controls bar */}
      {users && users.length > 0 && (
        <div className="mb-4 flex flex-col items-stretch justify-between gap-4 rounded-xl bg-surface p-4 shadow-sm md:flex-row md:items-center">
          <div className="relative max-w-lg flex-1">
            <Icon name="search" size="20px" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name or email…"
              className="input w-full !pl-10"
            />
          </div>
          <div className="flex items-center justify-between gap-6 md:justify-end">
            <label className="group flex cursor-pointer select-none items-center gap-3">
              <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                <input
                  type="checkbox"
                  checked={includeInactive}
                  onChange={(e) => setIncludeInactive(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="absolute inset-0 rounded-full bg-border-strong transition-colors peer-checked:bg-brand-light" />
                <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm text-text transition-colors group-hover:text-brand">Include deactivated accounts</span>
                <span className="font-mono text-xs text-text-muted">?includeInactive=true</span>
              </span>
            </label>
            <div className="hidden h-8 w-px bg-border md:block" />
            <div className="flex items-center gap-1.5 rounded-full bg-surface-muted px-4 py-2 text-xs text-text-muted">
              <Icon name="tune" size="16px" />
              <span>Filtered: <strong className="font-semibold text-text">{visibleUsers?.length ?? 0} patients</strong></span>
            </div>
          </div>
        </div>
      )}

      {users === null && !error && <Spinner />}
      {error && <ErrorMessage message={error} onRetry={load} />}
      {users && users.length === 0 && <EmptyState message="No users found." />}
      {visibleUsers && users.length > 0 && visibleUsers.length === 0 && (
        <EmptyState message="No users match your search." />
      )}

      {/* Master users directory table */}
      {visibleUsers && visibleUsers.length > 0 && (
        <div className="mb-6 overflow-hidden rounded-xl bg-surface shadow-sm">
          <div className="table-wrap">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface-muted/70">
                  <th className="px-6 py-3 text-xs font-medium uppercase tracking-wider text-text-muted">User ID</th>
                  <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted">Patient name</th>
                  <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted">Registered email</th>
                  <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted">Account status</th>
                  <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted">Member since</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-text-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {visibleUsers.map((u) => (
                  <tr key={u.id} className="group border-t border-border transition-colors hover:bg-surface-muted/40">
                    <td className="px-6 py-4">
                      <span className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-[11px] text-text">
                        #PT-{String(u.id).padStart(4, '0')}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.name} />
                        <span
                          className={`font-medium transition-colors group-hover:text-brand ${
                            u.isActive ? 'text-text' : 'text-text-muted line-through'
                          }`}
                        >
                          {u.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-mono text-sm lowercase text-text-muted">{u.email}</td>
                    <td className="px-4 py-4">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint/60 px-3 py-1 text-xs font-semibold text-brand-dark">
                          <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-3 py-1 text-xs font-semibold text-text-muted">
                          <span className="h-1.5 w-1.5 rounded-full bg-text-muted" />
                          Deactivated (soft deleted)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-text-muted">{shortDate(u.createdAt)}</td>
                    <td className="px-6 py-4 text-right">
                      {u.isActive ? (
                        <button
                          type="button"
                          disabled={working === u.id}
                          onClick={() => setDeactivateTarget(u)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-danger-bg px-4 py-1.5 text-xs font-semibold text-danger-dark transition-all hover:bg-danger-bg/70 active:scale-95 disabled:opacity-50"
                        >
                          <Icon name="person_off" size="16px" />
                          Deactivate account
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={working === u.id}
                          onClick={() => setReactivateTarget(u)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-brand-light active:scale-95 disabled:opacity-50"
                        >
                          <Icon name="restart_alt" size="16px" />
                          Reactivate account
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Schema specification footer note */}
          <div className="flex flex-col items-start justify-between gap-2 bg-surface-muted/50 px-6 py-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5 text-xs text-text-muted">
              <Icon name="info" size="16px" className="text-brand-light" />
              <span>
                Scope constrained: role <code className="rounded bg-surface-container px-1 font-mono text-[11px]">user</code> only.
                Inactive records excluded from the index unless the toggle above is on (R33).
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Soft-delete confirmation dialog (R33 showcase) */}
      {deactivateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl overflow-hidden rounded-xl bg-surface shadow-xl">
            <div className="flex items-start justify-between gap-4 bg-surface-muted p-6">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-danger-bg text-danger-dark">
                  <Icon name="warning" size="28px" />
                </span>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-danger px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
                      R33 guard
                    </span>
                    <span className="text-xs text-text-muted">Atomic transaction</span>
                  </div>
                  <h2 className="mt-1 font-serif text-xl leading-snug text-text">
                    Deactivate {deactivateTarget.name} (ID #{deactivateTarget.id})?
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeactivateTarget(null)}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-surface-container hover:text-text"
              >
                <Icon name="close" size="20px" />
              </button>
            </div>

            <div className="flex flex-col gap-3 p-6">
              <p className="text-sm text-text-muted">
                Initiating soft-deactivation marks this account as inactive
                (<code className="rounded bg-surface-container px-1 py-0.5 font-mono text-xs text-brand">isActive: false</code>).
                The system will enforce transactional protocol <strong className="font-semibold text-text">rule R33</strong> immediately:
              </p>
              <div className="flex flex-col gap-2">
                <div className="flex items-start gap-2 rounded-lg bg-surface-muted p-3">
                  <Icon name="block" size="18px" className="mt-0.5 shrink-0 text-danger" />
                  <div className="text-sm text-text">
                    The user will immediately be prevented from logging in (returns{' '}
                    <code className="rounded bg-surface-container px-1 font-mono text-xs font-semibold text-danger">
                      401 Invalid email or password
                    </code>
                    ).
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg bg-surface-muted p-3">
                  <Icon name="key_off" size="18px" className="mt-0.5 shrink-0 text-danger" />
                  <div className="text-sm text-text">
                    Any existing JWT token will be rejected with{' '}
                    <code className="rounded bg-surface-container px-1 font-mono text-xs font-semibold text-danger">
                      401 Account deactivated
                    </code>
                    .
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg bg-surface-muted p-3">
                  <Icon name="event_busy" size="18px" className="mt-0.5 shrink-0 text-brand-light" />
                  <div className="text-sm text-text">
                    Open appointments will be cancelled — unpaid holds released with no refund, paid bookings refunded in full — returning slots to the available pool.
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg bg-surface-muted p-3">
                  <Icon name="history_edu" size="18px" className="mt-0.5 shrink-0 text-brand" />
                  <div className="text-sm text-text">
                    Historical completed, cancelled, or expired appointments and prescriptions remain untouched.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-surface-container/60 p-3 text-xs text-text-muted">
                <Icon name="database" size="16px" />
                <span>
                  Targeting endpoint:{' '}
                  <code className="font-mono text-[11px] font-semibold text-text">
                    PATCH /admin/users/{deactivateTarget.id}/deactivate
                  </code>
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 bg-surface-muted px-6 py-4">
              <button
                type="button"
                onClick={() => setDeactivateTarget(null)}
                disabled={working === deactivateTarget.id}
                className="rounded-full bg-surface-container px-5 py-2 text-sm font-medium text-text transition-colors hover:bg-surface-container/70"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deactivate(deactivateTarget)}
                disabled={working === deactivateTarget.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-danger px-5 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-danger-dark disabled:opacity-50"
              >
                <Icon name="person_off" size="18px" />
                <span>{working === deactivateTarget.id ? 'Deactivating…' : 'Confirm deactivation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {reactivateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-xl">
            <h2 className="font-serif text-xl text-text">Reactivate {reactivateTarget.name}?</h2>
            <p className="mt-2 text-sm text-text-muted">
              Cancelled appointments and slots will not be restored (R33).
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="btn-secondary"
                disabled={working === reactivateTarget.id}
                onClick={() => setReactivateTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={working === reactivateTarget.id}
                onClick={() => reactivate(reactivateTarget)}
              >
                {working === reactivateTarget.id ? 'Reactivating…' : 'Reactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
