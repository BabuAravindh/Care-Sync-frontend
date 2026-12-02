import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/api';
import Avatar from '../../components/Avatar';
import ErrorMessage from '../../components/ErrorMessage';
import Icon from '../../components/Icon';
import { useSettings } from '../../context/SettingsContext';
import { money } from '../../utils/format';

function SkeletonCard() {
  return (
    <article aria-hidden="true" className="flex flex-col justify-between gap-4 rounded-2xl bg-surface p-6 shadow-sm animate-pulse">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="h-6 w-28 rounded-full bg-surface-container" />
          <div className="h-6 w-20 rounded-full bg-surface-container" />
        </div>
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 shrink-0 rounded-full bg-surface-container" />
          <div className="flex w-full flex-col gap-2">
            <div className="h-5 w-3/4 rounded-lg bg-border" />
            <div className="h-4 w-1/2 rounded-lg bg-surface-container" />
          </div>
        </div>
        <div className="h-16 w-full rounded-xl bg-surface-muted" />
      </div>
      <div className="h-11 w-full rounded-full bg-border" />
    </article>
  );
}

export default function UserDoctorsPage() {
  const navigate = useNavigate();
  const { commissionType, commissionValue } = useSettings();
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [specializations, setSpecializations] = useState([]);
  const [doctors, setDoctors] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/doctors/specializations').then(setSpecializations).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setError('');
    setDoctors(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (specialization) params.set('specialization', specialization);
      const data = await api(`/doctors?${params.toString()}`);
      setDoctors(data);
    } catch (err) {
      setError(err.message);
    }
  }, [search, specialization]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial and filter-driven loads are bootstraps, not a render loop
  useEffect(() => { load(); }, [load]);

  function resetFilters() {
    setSearch('');
    setSpecialization('');
  }

  const commissionLabel =
    commissionType === 'percent' ? `${commissionValue}%` : money(commissionValue);
  const commissionNote =
    commissionType === 'percent' ? 'Platform-wide percentage' : 'Fixed statutory cap';

  return (
    <div className="py-2">
      {/* Top Ambient Banner with Editorial Header */}
      <section className="relative mb-8 overflow-hidden rounded-2xl bg-surface-muted px-6 py-8 shadow-sm md:px-10 md:py-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-80 w-80 rounded-full bg-brand-tint/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 right-48 h-64 w-64 rounded-full bg-brand-tint/20 blur-2xl" />

        <div className="relative z-10 flex max-w-3xl flex-col gap-3">
          <div className="inline-flex w-fit items-center gap-2 self-start rounded-full bg-surface px-3 py-1 text-brand-light shadow-sm">
            <Icon name="verified" filled size="16px" />
            <span className="text-xs font-medium uppercase tracking-wide">Verified Clinical Network</span>
          </div>
          <h1 className="text-2xl text-brand md:text-3xl">Find an Approved Specialist</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-text-muted">
            Browse verified doctors and view real-time consultation pricing including transparent platform fee.
            Guaranteed authentic medical credentials and seamless direct scheduling.
          </p>
        </div>

        {/* Quick Stats Bar Inside Hero (real data only) */}
        <div className="relative z-10 mt-8 grid grid-cols-2 gap-4 pt-6">
          <div className="flex flex-col rounded-xl bg-surface/80 p-4 shadow-sm backdrop-blur-md">
            <span className="text-xs font-medium uppercase tracking-wider text-text-muted">Active Specialists</span>
            <span className="mt-1 text-2xl font-medium text-brand">{doctors ? doctors.length : '—'}</span>
            <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-brand-light">
              <Icon name="check_circle" filled size="14px" /> 100% credentialed
            </span>
          </div>
          <div className="flex flex-col rounded-xl bg-surface/80 p-4 shadow-sm backdrop-blur-md">
            <span className="text-xs font-medium uppercase tracking-wider text-text-muted">Platform Commission</span>
            <span className="mt-1 text-2xl font-medium text-brand">{commissionLabel}</span>
            <span className="mt-0.5 text-xs font-medium text-text-muted">{commissionNote}</span>
          </div>
        </div>
      </section>

      {/* Interactive Controls Section (Search & Filter Pills) */}
      <section className="mb-8 flex flex-col gap-5">
        <div className="flex flex-col items-stretch justify-between gap-4 lg:flex-row lg:items-center">
          <div className="relative max-w-xl flex-1">
            <Icon name="person_search" size="20px" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              className="input w-full rounded-full pl-12 pr-10"
              placeholder="Search doctor by name or clinical keyword…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-3.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-surface-container text-text-muted transition-colors hover:bg-border hover:text-text"
              >
                <Icon name="close" size="16px" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 px-2 lg:justify-end">
            <span className="text-sm font-medium text-text-muted">
              {doctors
                ? <>Showing <strong className="font-semibold text-brand">{doctors.length}</strong> approved doctor{doctors.length === 1 ? '' : 's'}</>
                : 'Loading specialists…'}
            </span>
            <div className="hidden h-4 w-px bg-border-strong sm:block" />
            <div className="hidden items-center gap-1 text-xs font-medium text-text-muted sm:flex">
              <Icon name="verified_user" size="18px" />
              <span>Regulated Fee Policy Active</span>
            </div>
          </div>
        </div>

        {/* Specialization Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSpecialization('')}
            className={`shrink-0 whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium transition-all ${
              specialization === '' ? 'bg-brand text-white shadow-sm' : 'bg-surface-muted text-text hover:bg-surface-container'
            }`}
          >
            All Specializations
          </button>
          {specializations.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpecialization(s)}
              className={`shrink-0 whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium transition-all ${
                specialization === s ? 'bg-brand text-white shadow-sm' : 'bg-surface-muted text-text hover:bg-surface-container'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      {error && <ErrorMessage message={error} onRetry={load} />}

      {doctors === null && !error && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {/* Doctor Cards Grid */}
      {doctors && doctors.length > 0 && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {doctors.map((d) => (
            <article
              key={d.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-surface p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex flex-col gap-4">
                {/* Card Top Bar: Specialty Pill & Status */}
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint/60 px-3 py-1 text-xs font-medium text-brand-dark">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
                    {d.specialization}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-xs text-brand-light">
                    <Icon name="check_circle" size="14px" />
                    Approved
                  </span>
                </div>

                {/* Doctor Avatar & Identity */}
                <div className="mt-1 flex items-center gap-4">
                  <Avatar name={d.name} size="h-16 w-16 text-lg" />
                  <div className="flex min-w-0 flex-col">
                    <h2 className="truncate text-lg text-brand transition-colors group-hover:text-brand-light">{d.name}</h2>
                    <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-text">
                      <Icon name="workspace_premium" size="16px" className="text-brand-light" />
                      <span>{d.experienceYears} yrs experience</span>
                    </div>
                  </div>
                </div>

                {/* Bio Description */}
                {d.bio && <p className="line-clamp-3 text-sm leading-relaxed text-text-muted">{d.bio}</p>}

                {/* Pricing Breakdown Box */}
                <div className="mt-2 flex flex-col rounded-xl bg-surface-muted/60 p-4">
                  <div className="mb-3 flex flex-col gap-1.5 text-xs font-medium text-text-muted">
                    <div className="flex items-center justify-between">
                      <span>Doctor Consultation Fee</span>
                      <span className="font-medium text-text">{money(d.fee)}</span>
                    </div>
                    <div className="flex items-center justify-between text-brand-light">
                      <span className="flex items-center gap-1">
                        Platform Service ({commissionLabel})
                        <Icon name="info" size="14px" />
                      </span>
                      <span className="font-medium">+ {money(d.commissionAmount)}</span>
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="text-sm font-semibold text-brand">Total Payable</span>
                    <span className="text-lg font-semibold text-brand">{money(d.totalFee)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/user/doctors/${d.id}`)}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand px-4 py-3 text-sm font-medium text-white shadow-sm transition-all hover:bg-brand-light"
                  >
                    <span>View Available Slots</span>
                    <Icon name="arrow_forward" size="18px" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Empty State */}
      {doctors && doctors.length === 0 && (
        <div className="my-4 flex flex-col items-center rounded-2xl bg-surface-muted/70 px-4 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-container text-text-muted">
            <Icon name="person_off" size="32px" />
          </div>
          <h3 className="mb-2 text-lg text-brand">No Approved Specialists Found</h3>
          <p className="mb-6 max-w-md text-sm leading-relaxed text-text-muted">
            We couldn&apos;t find any certified doctors matching your query. Try broadening your keywords or clearing
            specializations.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-brand-light"
          >
            <Icon name="refresh" size="18px" />
            <span>Reset All Filters</span>
          </button>
        </div>
      )}

      {/* Mandatory Compliance / Transparent Pricing Notice Box */}
      <footer className="mt-12 flex flex-col items-start gap-4 rounded-xl bg-surface-muted p-5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-tint/60 text-brand-dark">
          <Icon name="shield" size="20px" />
        </div>
        <div className="flex flex-1 flex-col">
          <span className="text-base font-semibold text-brand">Transparent Pricing Commitment</span>
          <p className="mt-0.5 text-sm leading-relaxed text-text-muted">
            In accordance with platform policy (commission {commissionLabel}), the total fee shown always includes the
            consultation and the service booking fee. No hidden charges or post-consultation billing surprises.
          </p>
        </div>
      </footer>
    </div>
  );
}
