import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../../api/api';
import Icon from '../../components/Icon';
import { useAuth } from '../../context/AuthContext';
import { homeFor } from '../../routes/ProtectedRoute';

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_MB = 5;
const SPECIALIZATIONS = ['Cardiology', 'Dermatology', 'Pediatrics', 'General Medicine', 'Neurology', 'Orthopedics'];

export default function RegisterDoctorPage() {
  const { user } = useAuth();

  const [form, setForm] = useState({
    name: '', email: '', password: '', specialization: '', experienceYears: '', fee: '', bio: '',
  });
  const [file, setFile] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function acceptFile(f) {
    setError('');
    if (!f) { setFile(null); return; }
    if (!ALLOWED_TYPES.includes(f.type)) {
      setError('Certificate must be a PDF, JPG or PNG file');
      setFile(null);
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setError(`Certificate must be at most ${MAX_MB} MB`);
      setFile(null);
      return;
    }
    setFile(f);
  }

  function handleFileChange(e) {
    acceptFile(e.target.files?.[0] || null);
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    acceptFile(e.dataTransfer.files?.[0] || null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!file) { setError('Certificate is required'); return; }
    if (!form.name || form.name.trim().length < 2) { setError('Name must be at least 2 characters'); return; }
    if (!form.specialization) { setError('Specialization is required'); return; }
    if (form.fee === '' || Number(form.fee) < 0 || Number.isNaN(Number(form.fee))) { setError('Fee must be a number of 0 or more'); return; }
    if (!agreed) { setError('Please confirm the credential compliance statement'); return; }

    setSubmitting(true);
    try {
      const body = new FormData();
      body.append('name', form.name.trim());
      body.append('email', form.email.trim());
      body.append('password', form.password);
      body.append('specialization', form.specialization);
      if (form.experienceYears !== '') body.append('experienceYears', form.experienceYears);
      body.append('fee', form.fee);
      if (form.bio) body.append('bio', form.bio);
      body.append('certificate', file);

      const data = await api('/doctors/register', { method: 'POST', body });
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const bioLength = form.bio.length;

  if (message) {
    return (
      <main className="flex min-h-screen w-full flex-col items-center justify-center bg-canvas px-4 py-10">
        <div className="mb-8 flex items-center gap-2">
          <Icon name="spa" className="text-[32px] text-brand" />
          <span className="text-2xl text-brand">CareSync</span>
        </div>
        <div className="card relative z-10 w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-brand/15 bg-brand/10 text-brand">
            <Icon name="check_circle" filled size="26px" />
          </div>
          <h1 className="text-xl text-text">Application transmitted</h1>
          <p className="mt-2 text-sm text-text-muted">{message}</p>
          <Link to="/login" className="btn-primary mt-6 inline-flex">Go to login</Link>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col justify-between bg-canvas text-text">
      <header className="flex w-full items-center justify-center py-6">
        <div className="flex items-center gap-2">
          <Icon name="spa" className="text-[32px] text-brand" />
          <span className="text-2xl text-brand">CareSync</span>
        </div>
      </header>

      <main className="flex w-full flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="mx-auto flex w-full max-w-4xl flex-col px-1 sm:px-4">
          <div className="relative w-full">
            <div className="pointer-events-none absolute -top-16 -left-12 -z-10 h-64 w-64 rounded-full bg-brand-tint/30 blur-3xl" />
            <div className="pointer-events-none absolute top-40 -right-16 -z-10 h-72 w-72 rounded-full bg-brand-tint/20 blur-3xl" />

            {/* Header */}
            <div className="mb-10 flex flex-col items-center text-center">
              <div className="mb-4 inline-flex items-center gap-1 rounded-full bg-surface-container px-4 py-1 text-brand-light shadow-sm">
                <Icon name="verified_user" size="18px" />
                <span className="text-xs font-semibold uppercase tracking-wider">Clinical Practice Network</span>
              </div>
              <h1 className="max-w-xl text-3xl text-brand tracking-tight sm:text-4xl">
                Join our Dignified Medical Registry
              </h1>
              <p className="mt-2 max-w-lg text-base text-text-muted">
                Provide your credentials to establish your verified clinical profile. Review and credentialing take 24&ndash;48 hours.
              </p>

              <div className="mt-6 flex items-center gap-6">
                <div className="flex items-center gap-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[11px] font-semibold text-white">1</span>
                  <span className="text-xs font-semibold text-brand">Practitioner Credentials</span>
                </div>
                <div className="h-0.5 w-8 rounded-full bg-border-strong" />
                <div className="flex items-center gap-1 opacity-60">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-container text-[11px] text-text-muted">2</span>
                  <span className="text-xs text-text-muted">Administrative Vetting</span>
                </div>
              </div>
            </div>

            {/* Form surface */}
            <div className="mb-10 rounded-xl bg-surface p-4 shadow-xl sm:p-10">
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-10">
                {error && (
                  <div className="flex items-center gap-2 rounded-lg bg-danger-bg px-4 py-2 text-sm text-danger-dark">
                    <Icon name="error" size="18px" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Section 1: Identity & Access */}
                <div>
                  <div className="mb-6 flex items-center gap-2 pb-2">
                    <Icon name="badge" className="text-[24px] text-brand-light" />
                    <div>
                      <h2 className="text-lg text-text">Doctor Identity &amp; Access</h2>
                      <p className="text-sm text-text-muted">Basic identification details for system access and patient trust.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="name" className="flex items-center justify-between text-sm font-medium text-text">
                        <span>Full Name <span className="text-danger">*</span></span>
                        <span className="text-xs text-text-muted">Include honorific</span>
                      </label>
                      <div className="relative">
                        <Icon name="person" size="20px" className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                        <input
                          id="name"
                          className="w-full rounded-lg bg-surface-muted py-2.5 pl-11 pr-4 text-sm text-text transition-all focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand"
                          placeholder="e.g., Dr. Rajesh Patel"
                          value={form.name}
                          onChange={update('name')}
                          required
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="email" className="flex items-center justify-between text-sm font-medium text-text">
                        <span>Email Address <span className="text-danger">*</span></span>
                        <span className="text-xs text-text-muted">Stored lowercase</span>
                      </label>
                      <div className="relative">
                        <Icon name="alternate_email" size="20px" className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                        <input
                          id="email"
                          type="email"
                          className="w-full rounded-lg bg-surface-muted py-2.5 pl-11 pr-4 text-sm text-text transition-all focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand"
                          placeholder="rajesh.patel@clinical.care"
                          value={form.email}
                          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value.toLowerCase() }))}
                          required
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 md:col-span-2">
                      <div className="flex items-center justify-between">
                        <label htmlFor="password" className="text-sm font-medium text-text">Password <span className="text-danger">*</span></label>
                        <span className="text-xs text-text-muted">Minimum 6 characters</span>
                      </div>
                      <div className="relative">
                        <Icon name="lock" size="20px" className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                        <input
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          className="w-full rounded-lg bg-surface-muted py-2.5 pl-11 pr-12 text-sm text-text transition-all focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand"
                          placeholder="••••••••••••"
                          value={form.password}
                          onChange={update('password')}
                          minLength={6}
                          required
                        />
                        <button
                          type="button"
                          aria-label="Toggle password visibility"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-brand"
                        >
                          <Icon name={showPassword ? 'visibility_off' : 'visibility'} size="20px" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Clinical Details */}
                <div>
                  <div className="mb-6 flex items-center gap-2 pb-2">
                    <Icon name="stethoscope" className="text-[24px] text-brand-light" />
                    <div>
                      <h2 className="text-lg text-text">Practice Specialization &amp; Rates</h2>
                      <p className="text-sm text-text-muted">Set your primary clinical focus and default consultation honorarium.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="specialization" className="text-sm font-medium text-text">Specialization <span className="text-danger">*</span></label>
                      <div className="relative">
                        <select
                          id="specialization"
                          className="w-full cursor-pointer appearance-none rounded-lg bg-surface-muted py-2.5 pl-4 pr-10 text-sm text-text focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand"
                          value={form.specialization}
                          onChange={update('specialization')}
                          required
                        >
                          <option value="" disabled>Select Medical Specialty</option>
                          {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <Icon name="arrow_drop_down" size="20px" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="experience" className="text-sm font-medium text-text">Experience (Years) <span className="text-danger">*</span></label>
                      <div className="relative">
                        <Icon name="history_edu" size="20px" className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                        <input
                          id="experience"
                          type="number"
                          min="0"
                          max="70"
                          step="1"
                          className="w-full rounded-lg bg-surface-muted py-2.5 pl-11 pr-4 text-sm text-text focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand"
                          placeholder="e.g. 12"
                          value={form.experienceYears}
                          onChange={update('experienceYears')}
                          required
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="consultationFee" className="text-sm font-medium text-text">Consultation Fee (INR) <span className="text-danger">*</span></label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-brand">₹</span>
                        <input
                          id="consultationFee"
                          type="number"
                          min="0"
                          step="50"
                          className="w-full rounded-lg bg-surface-muted py-2.5 pl-8 pr-4 text-sm font-medium text-text focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand"
                          placeholder="500.00"
                          value={form.fee}
                          onChange={update('fee')}
                          required
                        />
                      </div>
                    </div>

                    <div className="-mt-2 flex items-start gap-1 rounded-lg bg-surface-muted px-4 py-2 md:col-span-3">
                      <Icon name="info" size="16px" className="mt-0.5 text-brand-light" />
                      <p className="text-xs text-text-muted">
                        Base fee received per consultation. Platform adds commission at booking.
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <label htmlFor="bio" className="text-sm font-medium text-text">Professional Bio <span className="text-danger">*</span></label>
                      <span className={`text-xs ${bioLength > 900 ? 'text-danger' : 'text-text-muted'}`}>{bioLength} / 1000</span>
                    </div>
                    <textarea
                      id="bio"
                      rows={4}
                      maxLength={1000}
                      className="w-full resize-y rounded-lg bg-surface-muted p-4 text-sm text-text focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand"
                      placeholder="Outline your background, academic training, hospital affiliations, and approach to compassionate patient coordination..."
                      value={form.bio}
                      onChange={update('bio')}
                      required
                    />
                  </div>
                </div>

                {/* Section 3: Certificate upload */}
                <div>
                  <div className="mb-4 flex items-center gap-2 pb-2">
                    <Icon name="verified" className="text-[24px] text-brand-light" />
                    <div>
                      <h2 className="text-lg text-text">Medical License &amp; Board Certification</h2>
                      <p className="text-sm text-text-muted">Proof of registration with State Medical Council or National Medical Commission.</p>
                    </div>
                  </div>

                  <label
                    htmlFor="certificate"
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
                    onDrop={handleDrop}
                    className={`group relative flex flex-col items-center justify-center rounded-xl p-10 text-center transition-all cursor-pointer ${
                      dragOver ? 'bg-surface-container' : 'bg-surface-muted hover:bg-surface-container'
                    }`}
                  >
                    <input id="certificate" type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleFileChange} />
                    <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-brand-tint/50 text-brand-light transition-transform group-hover:scale-110">
                      <Icon name="upload_file" size="30px" />
                    </div>
                    <p className="text-base font-semibold text-text">Click to browse or drop certificate here</p>
                    <p className="mt-1 text-sm text-text-muted">
                      Accepted formats: <span className="font-semibold text-brand-light">.PDF, .JPG, .PNG</span> (Maximum file size: 5 MB)
                    </p>
                    <div className="mt-4 rounded-full bg-surface px-4 py-1 text-xs font-medium text-brand shadow-sm">
                      Select Verification Document
                    </div>
                  </label>

                  {file && (
                    <div className="mt-4 flex items-center justify-between rounded-lg bg-brand-tint/20 p-4">
                      <div className="flex items-center gap-4">
                        <Icon name="description" size="28px" className="text-brand-light" />
                        <div className="flex flex-col">
                          <span className="text-base font-semibold text-brand">{file.name}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-text-muted">{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                            <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
                            <span className="text-xs font-semibold uppercase text-brand-light">Verified format ready for upload</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        title="Remove file"
                        onClick={() => acceptFile(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-danger-bg hover:text-danger"
                      >
                        <Icon name="close" size="20px" />
                      </button>
                    </div>
                  )}

                  <div className="mt-4 flex items-start gap-3 rounded-lg bg-surface-container p-4">
                    <Icon name="lock_clock" size="22px" className="mt-0.5 text-brand" />
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-brand">Clinical Privacy Compliance</span>
                      <p className="mt-0.5 text-sm text-text">
                        <span className="font-medium text-brand-light">Rule R5 &amp; R18:</span> Certificates are stored privately for Admin verification only and are never served statically.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section 4: Terms & submit */}
                <div className="flex flex-col gap-6 pt-1">
                  <div className="flex items-start gap-2">
                    <input
                      id="complianceCheck"
                      type="checkbox"
                      className="mt-0.5 h-5 w-5 cursor-pointer rounded accent-brand"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      required
                    />
                    <label htmlFor="complianceCheck" className="cursor-pointer select-none text-sm text-text">
                      I certify that all registered medical qualifications and registration licenses are authentic, valid, and unencumbered under current council governance.
                    </label>
                  </div>

                  <div className="flex flex-col items-center gap-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-primary w-full rounded-full px-8 py-3 sm:w-auto sm:min-w-[340px]"
                    >
                      {submitting ? (
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/60 border-t-transparent" />
                      ) : (
                        <Icon name="assignment_turned_in" size="20px" />
                      )}
                      <span>{submitting ? 'Verifying & Uploading…' : 'Submit Registration for Approval'}</span>
                    </button>
                    {submitting && (
                      <p className="animate-pulse text-xs font-medium text-brand-light">
                        Encrypting documentation and transmitting to Clinical Governance Board...
                      </p>
                    )}
                  </div>
                </div>
              </form>
            </div>

            {/* Footer links */}
            <div className="mb-10 flex flex-col items-center justify-center gap-1 text-center sm:flex-row sm:gap-2">
              <span className="text-sm text-text-muted">Already registered with CareSync?</span>
              <Link to="/login" className="text-sm font-semibold text-brand underline decoration-brand-tint underline-offset-4 hover:text-brand-light">
                Login to your account
              </Link>
            </div>

            <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4 text-center opacity-75 md:grid-cols-3">
              <div className="flex flex-col items-center">
                <Icon name="verified" size="24px" className="text-brand-light" />
                <span className="mt-1 text-xs font-semibold text-brand">NMC / SMC Validated</span>
                <span className="text-xs text-text-muted">Manual cross-reference check</span>
              </div>
              <div className="flex flex-col items-center">
                <Icon name="shield_person" size="24px" className="text-brand-light" />
                <span className="mt-1 text-xs font-semibold text-brand">Direct Patient Invoicing</span>
                <span className="text-xs text-text-muted">Transparent honorarium model</span>
              </div>
              <div className="flex flex-col items-center">
                <Icon name="encrypted" size="24px" className="text-brand-light" />
                <span className="mt-1 text-xs font-semibold text-brand">HIPAA &amp; DISHA Compliant</span>
                <span className="text-xs text-text-muted">Zero static license exposure</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full py-6 text-center text-xs text-text-muted">
        <p>© {new Date().getFullYear()} CareSync Health Coordination. Dignified Clinical Workspace.</p>
      </footer>
    </div>
  );
}
