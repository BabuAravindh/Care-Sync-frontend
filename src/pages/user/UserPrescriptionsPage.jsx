import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/api';
import Avatar from '../../components/Avatar';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import Spinner from '../../components/Spinner';
import { formatDateTime } from '../../utils/format';

const ACCENTS = [
  { bar: 'bg-brand', text: 'text-brand' },
  { bar: 'bg-brand-light', text: 'text-brand-light' },
];

export default function UserPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setPrescriptions(null);
    try {
      const data = await api('/prescriptions');
      setPrescriptions(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial bootstrap fetch, not a render loop
  useEffect(() => { load(); }, [load]);

  if (prescriptions === null && !error) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6 pb-16">
      <div className="flex flex-col gap-4 py-2 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-brand-light">Medical Records</span>
            <span className="h-1.5 w-1.5 rounded-full bg-border-strong" />
            <span className="text-xs text-text-muted">Your clinical history</span>
          </div>
          <h1 className="text-3xl text-brand-dark">Prescriptions</h1>
          <p className="max-w-2xl text-sm text-text-muted">
            Review clinical directives issued by your attending physicians, linked to your completed appointments.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start rounded-full bg-surface-muted p-2 md:self-auto">
          <div className="flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 shadow-sm">
            <Icon name="prescriptions" className="text-brand-light" size="18px" />
            <span className="text-xs text-text">
              <strong className="font-semibold text-brand-dark">{prescriptions.length}</strong>{' '}
              {prescriptions.length === 1 ? 'Record' : 'Records'}
            </span>
          </div>
        </div>
      </div>

      {prescriptions.length === 0 && <EmptyState message="No prescriptions yet" />}

      {prescriptions.length > 0 && (
        <>
          <div className="flex items-center justify-between pb-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white">
                <Icon name="assignment" size="18px" />
              </div>
              <div>
                <h2 className="text-lg text-brand-dark">Prescriptions issued by doctors</h2>
                <p className="text-xs text-text-muted">Verified records linked to completed clinical encounters</p>
              </div>
            </div>
            <span className="rounded-full bg-surface-container-high px-3 py-1 text-xs font-medium text-text-muted">
              {prescriptions.length} {prescriptions.length === 1 ? 'Record' : 'Records'}
            </span>
          </div>

          <div className="flex flex-col gap-6">
            {prescriptions.map((p, i) => {
              const accent = ACCENTS[i % ACCENTS.length];
              return (
                <article
                  key={p.id}
                  className="relative flex flex-col gap-6 overflow-hidden rounded-xl bg-surface p-6 shadow-sm transition-all duration-300 hover:shadow-md"
                >
                  <div className={`absolute inset-y-0 left-0 w-1.5 ${accent.bar}`} />

                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-4">
                      <Avatar name={p.doctor?.name} size="h-12 w-12" />
                      <div className="flex flex-col">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className={`text-lg ${accent.text}`}>Dr. {p.doctor?.name}</h3>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-text-muted">
                          <span className="flex items-center gap-1">
                            <Icon name="calendar_today" size="16px" />
                            {formatDateTime(p.slot?.startTime)}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Icon name="tag" size="16px" />
                            Appointment #{p.appointmentId}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Icon name="person" size="16px" />
                            Patient: {p.patient?.name}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 self-start rounded-full bg-surface-muted px-3.5 py-1.5 text-xs font-medium text-text transition-colors hover:bg-surface-container-high"
                    >
                      <Icon name="print" size="16px" />
                      <span>Print summary</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-1.5 rounded-xl bg-surface-muted p-4">
                    <div className="flex items-center gap-1.5 text-brand">
                      <Icon name="clinical_notes" size="18px" />
                      <span className="text-xs font-semibold uppercase tracking-wide">Doctor notes</span>
                    </div>
                    <p className="text-sm italic leading-relaxed text-text">“{p.notes}”</p>
                  </div>

                  {p.medicines?.length > 0 && (
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-text-muted">
                          Prescribed medicines ({p.medicines.length} {p.medicines.length === 1 ? 'item' : 'items'})
                        </span>
                        <span className="text-xs font-medium text-brand-light">Formulation verified</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="bg-surface-container text-xs text-text-muted">
                              <th className="rounded-l-lg px-4 py-2.5 font-medium">Medicine name</th>
                              <th className="px-4 py-2.5 font-medium">Dosage &amp; timing</th>
                              <th className="rounded-r-lg px-4 py-2.5 font-medium">Duration</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-surface-container-high/60">
                            {p.medicines.map((m, idx) => (
                              <tr key={idx} className="transition-colors hover:bg-surface-muted/60">
                                <td className="px-4 py-3 font-medium text-text">
                                  <div className="flex items-center gap-2">
                                    <span className="h-2 w-2 rounded-full bg-brand-light" />
                                    <span>{m.name}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-text-muted">{m.dosage || '—'}</td>
                                <td className="px-4 py-3">
                                  <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-xs font-semibold text-text">
                                    {m.duration || '—'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 text-xs text-text-muted">
                    <span>Authored slot: {formatDateTime(p.slot?.startTime)}</span>
                    <span className="flex items-center gap-1 text-brand-light">
                      <Icon name="verified" size="16px" />
                      Digitally signed encounter
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-surface-muted p-4 text-text-muted">
            <Icon name="info" className="mt-0.5 shrink-0 text-brand-light" size="20px" />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-text">Official clinical record</span>
              <p className="text-xs leading-relaxed">
                All medication records are issued by your attending physician and linked to a completed appointment.
                If you experience adverse reactions, consult your physician immediately.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
