import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, apiBlobUrl } from '../../api/api';
import Avatar from '../../components/Avatar';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';
import { useToast } from '../../context/ToastContext';
import { money, timeAgo } from '../../utils/format';

const TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All doctors' },
];

const STATUS_PILL = {
  pending: 'bg-brand-tint text-brand-dark',
  approved: 'bg-brand text-white',
  rejected: 'bg-danger-bg text-danger-dark',
};

const CANNED_REASONS = [
  'Illegible certificate scan. Please upload a clear, high-resolution file.',
  'Certificate appears expired. Please provide a current one.',
  'Specialization on the certificate does not match the profile.',
];

export default function AdminDoctorsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const [doctors, setDoctors] = useState(null);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(null); // id of row currently acting
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [confirmAction, setConfirmAction] = useState(null); // { type, doctor }
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(async () => {
    setError('');
    setDoctors(null);
    try {
      const data = await api(`/admin/doctors${tab === 'all' ? '' : `?status=${tab}`}`);
      setDoctors(data);
    } catch (err) {
      setError(err.message);
    }
  }, [tab]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching the tab's data is a one-time bootstrap per tab change, not a render loop
  useEffect(() => { load(); setSearch(''); setSpecialization(''); }, [load]);

  const specializations = useMemo(
    () => [...new Set((doctors || []).map((d) => d.specialization).filter(Boolean))].sort(),
    [doctors],
  );

  const visibleDoctors = useMemo(() => {
    if (!doctors) return null;
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      if (q && !d.name.toLowerCase().includes(q) && !d.email.toLowerCase().includes(q)) return false;
      if (specialization && d.specialization !== specialization) return false;
      return true;
    });
  }, [doctors, search, specialization]);

  // keep the inspector pointed at a doctor that's still in view whenever the list/filter changes
  const selected = visibleDoctors?.length
    ? visibleDoctors.find((d) => d.id === selectedId) || visibleDoctors[0]
    : null;

  async function viewCertificate(id) {
    try {
      const url = await apiBlobUrl(`/admin/doctors/${id}/certificate`);
      window.open(url, '_blank');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function approve(doctor) {
    setWorking(doctor.id);
    try {
      await api(`/admin/doctors/${doctor.id}/approve`, { method: 'PATCH' });
      toast.success(`${doctor.name} approved`);
      setConfirmAction(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(null);
    }
  }

  async function submitReject() {
    setWorking(rejectTarget.id);
    try {
      await api(`/admin/doctors/${rejectTarget.id}/reject`, { method: 'PATCH', body: { reason: rejectReason || undefined } });
      toast.success(`${rejectTarget.name} rejected`);
      setRejectTarget(null);
      setRejectReason('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(null);
    }
  }

  async function deactivate(doctor) {
    setWorking(doctor.id);
    try {
      await api(`/admin/doctors/${doctor.id}/deactivate`, { method: 'PATCH' });
      toast.success(`${doctor.name} deactivated`);
      setConfirmAction(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(null);
    }
  }

  async function reactivate(doctor) {
    setWorking(doctor.id);
    try {
      await api(`/admin/doctors/${doctor.id}/reactivate`, { method: 'PATCH' });
      toast.success(`${doctor.name} reactivated`);
      setConfirmAction(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(null);
    }
  }

  const liveQueueCount = doctors ? doctors.length : null;

  return (
    <div className="pb-16">
      {/* Page header + rule governance strip */}
      <div className="flex flex-col gap-3 pt-4 pb-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-text-muted">
              <span>Operations Admin</span>
              <span>/</span>
              <span>Credentialing Governance</span>
            </div>
            <h1 className="font-serif text-3xl text-brand-dark">Doctor Credentialing &amp; Approvals</h1>
            <p className="mt-1 max-w-3xl text-sm text-text-muted">
              Review submitted qualifications and manage practitioner active status under platform compliance rules.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-surface-muted p-1.5 shadow-sm">
            <div className="flex items-center gap-1.5 rounded-full bg-surface px-4 py-1.5 shadow-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-brand-light" />
              <span className="text-xs text-text-muted">Live queue:</span>
              <span className="text-sm font-semibold text-brand-dark">{liveQueueCount ?? '—'} {tab === 'all' ? 'doctors' : tab}</span>
            </div>
            <div className="h-4 w-px bg-border-strong" />
            <div className="px-4 py-1.5 text-xs text-text-muted">
              Storage security: <span className="font-semibold text-brand-light">R18 enforced</span>
            </div>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl bg-surface-muted p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-container text-brand-dark">
              <Icon name="verified" size="18px" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-light">R20 lifecycle guard</span>
              <p className="mt-0.5 text-sm text-text-muted">
                A <span className="font-semibold text-text">pending</span> or <span className="font-semibold text-text">rejected</span> doctor can be approved; rejection is only allowed while <span className="font-semibold text-text">pending</span>, so an approved doctor's schedule is never disrupted.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl bg-surface-muted p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-container text-brand-dark">
              <Icon name="lock" size="18px" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-light">R18 secure storage</span>
              <p className="mt-0.5 text-sm text-text-muted">
                Certificates are never served from a public path — only an authenticated admin stream via <code className="rounded bg-surface-container px-1 py-0.5 text-xs text-brand-dark">/admin/doctors/:id/certificate</code>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs + search/filter */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div role="tablist" className="inline-flex w-fit gap-1 rounded-full bg-surface-muted p-1 shadow-sm">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                tab === t.key ? 'bg-surface text-brand shadow-sm' : 'text-text-muted hover:text-text'
              }`}
            >
              <span>{t.label}</span>
              {doctors && t.key === tab && (
                <span className="rounded-full bg-surface-container px-2 py-0.5 text-xs font-semibold text-text">{doctors.length}</span>
              )}
            </button>
          ))}
        </div>

        {doctors && doctors.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Icon name="search" size="18px" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email…"
                className="input w-full !rounded-full !pl-9"
              />
            </div>
            {specializations.length > 1 && (
              <select value={specialization} onChange={(e) => setSpecialization(e.target.value)} className="input w-fit !rounded-full !py-2">
                <option value="">All specializations</option>
                {specializations.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            )}
          </div>
        )}
      </div>

      {doctors === null && !error && <Spinner />}
      {error && <ErrorMessage message={error} onRetry={load} />}
      {doctors && doctors.length === 0 && <EmptyState message="No doctors here." />}
      {visibleDoctors && doctors.length > 0 && visibleDoctors.length === 0 && (
        <EmptyState message="No doctors match your search." />
      )}

      {/* Master-detail workbench */}
      {visibleDoctors && visibleDoctors.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          {/* Left: applications table */}
          <div className="flex flex-col gap-4 xl:col-span-7">
            <div className="overflow-hidden rounded-2xl bg-surface shadow-sm">
              <div className="flex items-center justify-between bg-surface-muted/60 p-5">
                <div>
                  <h2 className="font-serif text-lg text-brand-dark">Credential applications</h2>
                  <span className="text-xs text-text-muted">Showing {visibleDoctors.length} of {doctors.length}</span>
                </div>
                <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-dark">Live queue</span>
              </div>

              <div className="table-wrap">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-surface-muted text-xs font-semibold uppercase tracking-wider text-text-muted">
                      <th className="px-5 py-3">Doctor &amp; contact</th>
                      <th className="px-3 py-3">Specialization</th>
                      <th className="px-3 py-3">Exp</th>
                      <th className="px-3 py-3">Fee</th>
                      <th className="px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {visibleDoctors.map((d) => (
                      <tr
                        key={d.id}
                        onClick={() => setSelectedId(d.id)}
                        className={`group cursor-pointer transition-colors hover:bg-surface-muted/70 ${
                          selectedId === d.id ? 'bg-surface-muted/50' : ''
                        } ${!d.isActive ? 'opacity-60' : ''}`}
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={d.name} size="h-10 w-10" />
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate text-sm font-semibold text-brand-dark group-hover:text-brand-light">{d.name}</span>
                              <span className="truncate text-xs text-text-muted">{d.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-surface-container px-2.5 py-1 text-xs font-medium text-text">{d.specialization}</span>
                        </td>
                        <td className="px-3 py-3 font-medium text-text">{d.experienceYears} yrs</td>
                        <td className="px-3 py-3 font-semibold text-brand-dark">{money(d.fee)}</td>
                        <td className="px-3 py-3 text-right">
                          <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              title="View certificate"
                              onClick={() => viewCertificate(d.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-brand-dark transition-colors hover:bg-surface-container"
                            >
                              <Icon name="visibility" size="18px" />
                            </button>
                            {(d.status === 'pending' || d.status === 'rejected') && (
                              <button
                                type="button"
                                title="Approve"
                                disabled={working === d.id}
                                onClick={() => setConfirmAction({ type: 'approve', doctor: d })}
                                className="flex h-8 w-8 items-center justify-center rounded-full text-brand-light transition-colors hover:bg-brand-tint disabled:opacity-50"
                              >
                                <Icon name="check_circle" size="18px" />
                              </button>
                            )}
                            {d.status === 'pending' && (
                              <button
                                type="button"
                                title="Reject"
                                disabled={working === d.id}
                                onClick={() => setRejectTarget(d)}
                                className="flex h-8 w-8 items-center justify-center rounded-full text-danger transition-colors hover:bg-danger-bg disabled:opacity-50"
                              >
                                <Icon name="cancel" size="18px" />
                              </button>
                            )}
                            {d.status === 'approved' && d.isActive && (
                              <button
                                type="button"
                                title="Deactivate"
                                disabled={working === d.id}
                                onClick={() => setConfirmAction({ type: 'deactivate', doctor: d })}
                                className="flex h-8 w-8 items-center justify-center rounded-full text-danger transition-colors hover:bg-danger-bg disabled:opacity-50"
                              >
                                <Icon name="block" size="18px" />
                              </button>
                            )}
                            {!d.isActive && (
                              <button
                                type="button"
                                title="Reactivate"
                                disabled={working === d.id}
                                onClick={() => setConfirmAction({ type: 'reactivate', doctor: d })}
                                className="flex h-8 w-8 items-center justify-center rounded-full text-brand-light transition-colors hover:bg-brand-tint disabled:opacity-50"
                              >
                                <Icon name="restart_alt" size="18px" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between bg-surface-muted/60 px-5 py-3">
                <span className="text-xs text-text-muted">Showing {visibleDoctors.length} of {doctors.length} {tab === 'all' ? 'doctors' : `${tab} doctors`}</span>
              </div>
            </div>

            {/* Lifecycle compliance callout */}
            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-surface-muted p-5 md:flex-row">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-container text-brand-dark">
                  <Icon name="policy" size="24px" />
                </div>
                <div>
                  <h4 className="font-serif text-lg text-brand-dark">Practitioner lifecycle compliance</h4>
                  <p className="text-sm text-text-muted">
                    Under rule R33, an approved doctor can be deactivated or reactivated at any time; deactivation cancels and refunds that doctor's own open appointments without touching completed or cancelled history.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: inspector dossier */}
          <div className="top-20 flex flex-col gap-4 xl:col-span-5 xl:sticky">
            {selected && (
              <div className="flex flex-col gap-5 rounded-2xl bg-surface p-6 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={selected.name} size="h-14 w-14 !text-base" />
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className="font-serif text-lg text-brand-dark">{selected.name}</span>
                        {selected.status === 'approved' && <Icon name="verified" size="16px" className="text-brand-light" />}
                      </div>
                      <span className="text-xs text-text-muted">{selected.email}</span>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="rounded-full bg-surface-container px-2 py-0.5 text-xs font-medium text-text">{selected.specialization}</span>
                        <span className="text-xs text-text-muted">{selected.experienceYears} yrs experience</span>
                      </div>
                    </div>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${STATUS_PILL[selected.status]}`}>
                    {selected.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-muted p-4">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Base fee</span>
                    <span className="text-lg font-semibold text-brand-dark">{money(selected.fee)}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Experience</span>
                    <span className="text-lg font-semibold text-brand-dark">{selected.experienceYears} yrs</span>
                  </div>
                  <div className="col-span-2 flex flex-col">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Submitted</span>
                    <span className="text-sm text-text">{timeAgo(selected.createdAt)}</span>
                  </div>
                  {selected.status === 'rejected' && selected.rejectionReason && (
                    <div className="col-span-2 flex flex-col">
                      <span className="text-xs font-semibold uppercase tracking-wider text-danger">Rejection reason</span>
                      <span className="text-sm text-text">{selected.rejectionReason}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-brand-dark">
                      <Icon name="description" size="18px" />
                      <span>Credential certificate</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-2 rounded-xl bg-gradient-to-b from-surface to-surface-muted p-5 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-danger shadow-sm">
                      <Icon name="picture_as_pdf" size="26px" />
                    </div>
                    <span className="text-sm font-medium text-text">Submitted at registration</span>
                    <button
                      type="button"
                      onClick={() => viewCertificate(selected.id)}
                      className="btn-secondary mt-1 !rounded-full"
                    >
                      <Icon name="open_in_new" size="16px" />
                      <span>Open certificate</span>
                    </button>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg bg-surface-muted p-3">
                    <Icon name="shield" size="18px" className="mt-0.5 shrink-0 text-brand-light" />
                    <p className="text-xs text-text-muted">
                      <strong className="text-text">R18 protected stream:</strong> never exposed on a public path — streamed only through this authenticated admin endpoint.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 border-t border-border pt-4">
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span>Workflow decision</span>
                    <span className="font-semibold text-brand-light">Notification automated</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={selected.status === 'approved' || working === selected.id}
                      onClick={() => setConfirmAction({ type: 'approve', doctor: selected })}
                      className="btn-primary !rounded-full"
                    >
                      <Icon name="verified" size="18px" />
                      <span>{selected.status === 'approved' ? 'Already approved' : 'Approve doctor'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={selected.status !== 'pending' || working === selected.id}
                      title={selected.status !== 'pending' ? 'R20: rejection is only allowed while pending' : ''}
                      onClick={() => setRejectTarget(selected)}
                      className="btn-secondary !rounded-full hover:!bg-danger-bg hover:!text-danger-dark"
                    >
                      <Icon name="block" size="18px" />
                      <span>Reject with reason</span>
                    </button>
                  </div>
                  <span className="text-center text-xs text-text-muted">
                    Approving triggers a <code className="text-brand-dark">doctor_approved</code> notification; rejecting triggers <code className="text-danger">doctor_rejected</code> with your reason.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {rejectTarget && (
        <Modal title={`Reject ${rejectTarget.name}`} onClose={() => setRejectTarget(null)}>
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-surface-muted p-3 text-xs text-text-muted">
            <Icon name="info" size="18px" className="shrink-0 text-brand-light" />
            <span>Per rule R20, a doctor can only be rejected while <strong className="text-text">pending</strong>.</span>
          </div>
          <label htmlFor="reason" className="mb-1 block text-xs font-medium text-text-muted">Reason (optional)</label>
          <textarea
            id="reason"
            className="input mb-2"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. The certificate provided has expired. Please submit an updated one."
          />
          <div className="mb-4 flex flex-wrap gap-1.5">
            {CANNED_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRejectReason(r)}
                className="rounded-full bg-surface-container px-2.5 py-1 text-xs text-text transition-colors hover:bg-surface-muted"
              >
                {r.length > 28 ? `${r.slice(0, 28)}…` : r}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setRejectTarget(null)} disabled={working === rejectTarget.id}>
              Cancel
            </button>
            <button type="button" className="btn-danger" onClick={submitReject} disabled={working === rejectTarget.id}>
              Reject
            </button>
          </div>
        </Modal>
      )}

      {confirmAction && confirmAction.type === 'approve' && (
        <ConfirmDialog
          title="Approve doctor"
          message={`Approve ${confirmAction.doctor.name}? They will be able to log in and add slots.`}
          confirmLabel="Approve"
          working={working === confirmAction.doctor.id}
          onConfirm={() => approve(confirmAction.doctor)}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {confirmAction && confirmAction.type === 'deactivate' && (
        <ConfirmDialog
          title="Deactivate doctor"
          message={`Deactivate ${confirmAction.doctor.name}? Their future appointments will be cancelled and any paid ones refunded.`}
          confirmLabel="Deactivate"
          working={working === confirmAction.doctor.id}
          onConfirm={() => deactivate(confirmAction.doctor)}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {confirmAction && confirmAction.type === 'reactivate' && (
        <ConfirmDialog
          title="Reactivate doctor"
          message={`Reactivate ${confirmAction.doctor.name}? Cancelled appointments will not be restored.`}
          confirmLabel="Reactivate"
          working={working === confirmAction.doctor.id}
          onConfirm={() => reactivate(confirmAction.doctor)}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
}
