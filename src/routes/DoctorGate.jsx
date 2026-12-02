import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { money } from '../utils/format';

export default function DoctorGate({ children }) {
  const { user, doctorProfile, logout, refreshMe } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);

  if (!doctorProfile || doctorProfile.status === 'approved') return children;

  const rejected = doctorProfile.status === 'rejected';

  async function checkStatus() {
    setChecking(true);
    try {
      await refreshMe();
      setLastChecked(new Date());
      toast.success('Credentialing status refreshed');
    } finally {
      setChecking(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen w-full flex-col justify-between bg-canvas">
      <header className="flex w-full items-center justify-center py-6">
        <div className="flex items-center gap-2">
          <Icon name="spa" className="text-brand text-[32px]" />
          <span className="text-2xl text-brand">CareSync</span>
        </div>
      </header>

      <main className="flex w-full flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="mx-auto flex w-full max-w-5xl flex-col px-2 sm:px-4">
          {/* Breadcrumb / status tracker */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 py-2">
            <div className="flex items-center gap-1 text-sm text-text-muted">
              <Icon name="verified_user" size="18px" />
              <span>Practitioner Portal</span>
              <span className="opacity-40">/</span>
              <span className="font-medium text-brand">Credentialing Verification</span>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-surface-container px-4 py-1">
              <span className={`h-2 w-2 rounded-full ${rejected ? 'bg-danger' : 'bg-brand-light animate-pulse'}`} />
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Status: {doctorProfile.status}
              </span>
            </div>
          </div>

          {/* Hero card */}
          <div className="relative flex flex-col items-center overflow-hidden rounded-xl bg-surface p-6 text-center shadow-sm sm:p-10">
            <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-brand-tint/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-brand-tint/20 blur-3xl" />

            <div className="relative mb-4">
              <div className={`flex h-20 w-20 items-center justify-center rounded-full shadow-inner sm:h-24 sm:w-24 ${
                rejected ? 'bg-danger-bg text-danger-dark' : 'bg-surface-container text-brand'
              }`}>
                <Icon name={rejected ? 'cancel' : 'hourglass_top'} filled className="text-[42px] sm:text-[48px]" />
              </div>
              <div className="absolute -right-1 -bottom-1 flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white shadow-md">
                <Icon name="medical_services" size="20px" />
              </div>
            </div>

            <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-surface-container px-4 py-1 text-xs font-semibold uppercase tracking-widest text-text-muted">
              <Icon name="verified" size="14px" className="text-brand-light" />
              {rejected ? 'Registration Protocol Declined' : 'Registration Protocol In Review'}
            </div>

            <h1 className="mt-1 mb-2 max-w-2xl text-2xl leading-tight text-brand">
              {rejected ? 'Your registration was rejected' : 'Your account is waiting for admin approval'}
            </h1>
            <p className="mx-auto max-w-xl leading-relaxed text-text-muted">
              {rejected
                ? (doctorProfile.rejectionReason || 'The admin team reviewed your application and it was not approved at this time.')
                : 'Thank you for registering with CareSync. Our clinical administration team is verifying your medical credentials and board certifications.'}
            </p>

            {!rejected && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={checkStatus}
                  disabled={checking}
                  className="btn-primary rounded-full px-6 py-2.5"
                >
                  <Icon name="sync" size="18px" className={checking ? 'animate-spin' : ''} />
                  <span>{checking ? 'Checking…' : 'Check Status'}</span>
                </button>
                <div className="flex items-center gap-1 rounded-full bg-surface-muted px-4 py-1 text-sm text-text-muted">
                  <Icon name="schedule" size="16px" />
                  <span>Last checked:</span>
                  <span className="font-semibold text-text">
                    {lastChecked ? lastChecked.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Not yet'}
                  </span>
                </div>
              </div>
            )}

            {/* Governance callout */}
            <div className="mt-8 flex w-full max-w-3xl items-start gap-4 rounded-lg bg-surface-container p-4 text-left">
              <div className="shrink-0 rounded-full bg-surface p-1.5 text-brand-light">
                <Icon name="shield" size="20px" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold uppercase tracking-wider text-brand-light">Clinical Protocol Notice</span>
                <p className="mt-0.5 text-sm text-text-muted">
                  Doctor accounts with status pending or rejected have restricted access to clinical APIs until approved by an administrator.
                  Electronic prescriptions and patient charts will remain locked until credential validation is final.
                </p>
              </div>
            </div>
          </div>

          {/* Application dossier */}
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="flex flex-col justify-between rounded-xl bg-surface p-6 shadow-sm md:col-span-8">
              <div>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Icon name="badge" className="text-brand text-[22px]" />
                    <h2 className="text-lg font-semibold text-brand">Application Summary</h2>
                  </div>
                  <div className={`inline-flex items-center gap-1 rounded-full px-4 py-1 text-sm font-medium shadow-sm ${
                    rejected ? 'bg-danger-bg text-danger-dark' : 'bg-brand-tint text-brand-dark'
                  }`}>
                    <span className={`h-2 w-2 rounded-full ${rejected ? 'bg-danger' : 'bg-brand-light animate-ping'}`} />
                    <span>{rejected ? 'Not Approved' : 'Pending Admin Verification'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                  <div className="flex flex-col rounded-lg bg-surface-muted p-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Doctor Name</span>
                    <span className="mt-1 text-lg text-text">Dr. {user?.name}</span>
                  </div>
                  <div className="flex flex-col rounded-lg bg-surface-muted p-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Registered Email</span>
                    <span className="mt-1 truncate text-sm font-medium text-text">{user?.email}</span>
                  </div>
                  <div className="flex flex-col rounded-lg bg-surface-muted p-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Specialization</span>
                    <div className="mt-1 flex items-center gap-1">
                      <Icon name="stethoscope" size="18px" className="text-brand-light" />
                      <span className="text-base font-semibold text-text">{doctorProfile.specialization}</span>
                    </div>
                  </div>
                  <div className="flex flex-col rounded-lg bg-surface-muted p-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Clinical Experience</span>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-xl text-brand">{doctorProfile.experienceYears ?? 0}</span>
                      <span className="text-sm font-medium text-text">Years Active</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-container p-4">
                <div className="flex items-center gap-2">
                  <Icon name="payments" className="text-brand-light text-[24px]" />
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-text-muted">Base Consultation Fee</span>
                    <span className="text-lg font-semibold text-text">{money(doctorProfile.fee)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4 md:col-span-4">
              <div className="flex-1 rounded-xl bg-surface p-6 shadow-sm">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Certificate</span>
                  <Icon name="task" size="20px" className="text-brand-light" />
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-surface-muted p-4">
                  <Icon name="picture_as_pdf" className="text-danger text-[26px]" />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-text">Submitted at registration</span>
                    <span className="text-xs text-text-muted">Only the admin team can review this file</span>
                  </div>
                </div>
                <p className="mt-3 text-sm text-text-muted">
                  Your certificate is awaiting review by the admin team as part of this application.
                </p>
              </div>

              <div className="rounded-xl bg-brand p-6 text-white shadow-sm">
                <div className="mb-1 flex items-center gap-2">
                  <Icon name="contact_support" size="20px" className="text-brand-tint" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-brand-tint">Clinical Desk</span>
                </div>
                <p className="mt-1 text-sm text-white/90">
                  Typical credential turnaround is 12–24 business hours. An admin will update your status once your
                  application has been reviewed.
                </p>
              </div>
            </div>
          </div>

          {/* Footer action strip */}
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-xl bg-surface p-4 shadow-sm sm:flex-row">
            <div className="flex items-center gap-2 text-sm text-text-muted">
              <Icon name="lock_clock" size="20px" className="text-brand-light" />
              <span>Logged in as {user?.name}</span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-text-muted transition-colors hover:text-brand"
              >
                <Icon name="arrow_back" size="18px" />
                <span>Back to Login</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-4 py-1.5 text-sm font-medium text-text-muted transition-colors hover:bg-danger-bg hover:text-danger-dark"
              >
                <Icon name="logout" size="18px" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full py-6 text-center text-sm text-text-muted">
        <p>© 2026 CareSync Health Coordination. Dignified Clinical Workspace.</p>
      </footer>
    </div>
  );
}
