import { useState } from 'react';
import { api } from '../../api/api';
import Icon from '../../components/Icon';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { money } from '../../utils/format';

const SAMPLE_FEE = 500;

const FILES_URL = import.meta.env.VITE_FILES_URL;
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const LOGO_MAX_MB = 2;

export default function AdminSettingsPage() {
  const settings = useSettings();
  const toast = useToast();
  const [appName, setAppName] = useState(settings.appName);
  const [commissionType, setCommissionType] = useState(settings.commissionType);
  const [commissionValue, setCommissionValue] = useState(settings.commissionValue);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleLogoChange(e) {
    const file = e.target.files?.[0];
    setError('');
    if (!file) { setLogoFile(null); setLogoPreview(null); return; }
    if (!LOGO_TYPES.includes(file.type)) {
      setError('Logo must be a PNG, JPG or WEBP file');
      e.target.value = '';
      return;
    }
    if (file.size > LOGO_MAX_MB * 1024 * 1024) {
      setError(`Logo must be at most ${LOGO_MAX_MB} MB`);
      e.target.value = '';
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  function handleRevert() {
    setAppName(settings.appName);
    setCommissionType(settings.commissionType);
    setCommissionValue(settings.commissionValue);
    setLogoFile(null);
    setLogoPreview(null);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const value = Number(commissionValue);
    if (Number.isNaN(value)) { setError('Commission value must be a number'); return; }
    if (commissionType === 'percent' && (value < 0 || value > 100)) {
      setError('Commission value must be between 0 and 100 for percentage'); return;
    }
    if (commissionType === 'fixed' && (value < 0 || value > 100000)) {
      setError('Commission value must be between 0 and 100000 for a fixed amount'); return;
    }

    const form = new FormData();
    if (appName.trim()) form.append('appName', appName.trim());
    form.append('commissionType', commissionType);
    form.append('commissionValue', String(value));
    if (logoFile) form.append('logo', logoFile);

    setSaving(true);
    try {
      await api('/admin/settings', { method: 'PUT', body: form });
      await settings.reload();
      setLogoFile(null);
      setLogoPreview(null);
      toast.success('Settings updated');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const previewValue = Number(commissionValue) || 0;
  const previewCommission = commissionType === 'fixed'
    ? previewValue
    : (SAMPLE_FEE * previewValue) / 100;
  const previewTotal = SAMPLE_FEE + previewCommission;
  const dirty = appName !== settings.appName || commissionType !== settings.commissionType
    || String(commissionValue) !== String(settings.commissionValue) || !!logoFile;

  return (
    <div className="pb-10">
      {/* Editorial header */}
      <section className="flex flex-col gap-1 pt-2 pb-6">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-dark">
            Governance Suite
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-border-strong" />
          <span className="font-mono text-xs text-text-muted">PUT /admin/settings</span>
        </div>
        <div className="mt-1 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 className="font-serif text-3xl text-brand-dark">Platform Governance &amp; Settings</h1>
            <p className="mt-1 text-sm text-text-muted">
              Configure the platform commission take-rate, application branding, and fee parameters.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-xl bg-surface-muted px-4 py-1.5 text-text lg:self-auto">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-light opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-light" />
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-text">Live settings</span>
          </div>
        </div>
      </section>

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: form fieldsets */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Fieldset 1: Application Branding */}
          <div className="card flex flex-col gap-4">
            <div className="flex items-center justify-between pb-1">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container text-brand">
                  <Icon name="verified" size="18px" />
                </span>
                <h2 className="text-lg text-text">Application Branding</h2>
              </div>
              <span className="rounded-md bg-surface-container px-2 py-1 font-mono text-xs uppercase text-text-muted">
                Multipart/Form
              </span>
            </div>

            <div className="flex flex-col gap-1 pt-1">
              <label htmlFor="appName" className="flex items-center justify-between text-sm font-semibold text-text">
                <span>Application Name</span>
                <span className="text-xs font-normal text-text-muted">{appName.length} / 50</span>
              </label>
              <div className="relative">
                <input
                  id="appName"
                  className="input pr-10"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  maxLength={50}
                  placeholder="Enter formal platform name..."
                  required
                />
                <Icon name="badge" size="20px" className="absolute right-3 top-1/2 -translate-y-1/2 text-brand" />
              </div>
              <p className="flex items-center gap-1 text-xs text-text-muted">
                <Icon name="info" size="14px" />
                Shown in navigation headers and document titles. Max 50 characters.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <span className="text-sm font-semibold text-text">Brand Emblem &amp; Assets</span>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl bg-surface-muted p-4 text-center md:col-span-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Active in shell</span>
                  {logoPreview ? (
                    <img src={logoPreview} alt="New logo preview" className="h-16 w-16 rounded-2xl object-cover shadow-md" />
                  ) : settings.logoUrl ? (
                    <img src={`${FILES_URL}${settings.logoUrl}`} alt="Current logo" className="h-16 w-16 rounded-2xl object-cover shadow-md" />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand text-white shadow-md">
                      <Icon name="vital_signs" size="28px" />
                    </div>
                  )}
                  <span className="text-xs font-medium text-text">
                    {logoPreview ? 'Pending upload' : settings.logoUrl ? 'Uploaded' : 'Using default mark'}
                  </span>
                </div>
                <label
                  htmlFor="logo"
                  className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl bg-surface-container p-4 text-center transition-colors hover:bg-surface-container-high md:col-span-8"
                >
                  <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-surface text-brand shadow-sm">
                    <Icon name="cloud_upload" size="22px" />
                  </span>
                  <p className="text-base font-medium text-text">Upload new logo (.png, .jpg, .webp)</p>
                  <p className="text-xs text-text-muted">Maximum file size: 2.0 MB</p>
                  {logoFile && (
                    <span className="mt-2 flex items-center gap-1 rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-dark">
                      <Icon name="check_circle" size="16px" />
                      <span className="max-w-xs truncate">{logoFile.name} ({(logoFile.size / 1024).toFixed(0)} KB)</span>
                    </span>
                  )}
                  <input id="logo" type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleLogoChange} className="hidden" />
                </label>
              </div>

              <div className="mt-1 flex items-start gap-2 rounded-lg bg-surface-muted p-3 text-text-muted">
                <Icon name="auto_delete" size="18px" className="mt-0.5 text-brand-light" />
                <p className="text-xs leading-relaxed">
                  <strong className="font-semibold text-text">Rule R18 (Storage Invariant):</strong> replacing the logo
                  deletes the prior file from <code className="rounded bg-surface-container px-1 py-0.5 font-mono text-brand">uploads/logo/</code>, and
                  the fresh file is served immediately at <code className="rounded bg-surface-container px-1 py-0.5 font-mono text-brand">/uploads/logo/&lt;filename&gt;</code>.
                </p>
              </div>
            </div>
          </div>

          {/* Fieldset 2: Financial Commission Engine */}
          <div className="card flex flex-col gap-4">
            <div className="flex items-center justify-between pb-1">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container text-brand">
                  <Icon name="payments" size="18px" />
                </span>
                <div>
                  <h2 className="text-lg text-text">Financial Commission Engine</h2>
                  <span className="text-xs text-text-muted">Rules R9 &amp; R10 governance parameters</span>
                </div>
              </div>
              <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-dark">
                Live Parameter
              </span>
            </div>

            <div className="grid grid-cols-1 items-start gap-4 pt-1 md:grid-cols-12">
              <div className="flex flex-col gap-2 md:col-span-5">
                <span className="text-sm font-semibold text-text">Commission type</span>
                <div role="tablist" className="flex w-fit gap-1 rounded-xl bg-surface-muted p-1">
                  {[['percent', 'Percentage'], ['fixed', 'Fixed amount']].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={commissionType === value}
                      onClick={() => setCommissionType(value)}
                      className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                        commissionType === value ? 'bg-surface text-brand shadow-sm' : 'text-text-muted hover:text-text'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <label htmlFor="commissionValue" className="mt-1 text-sm font-semibold text-text">
                  Commission Take-Rate ({commissionType === 'percent' ? '%' : '₹'})
                </label>
                <div className="relative">
                  <input
                    id="commissionValue"
                    type="number"
                    min="0"
                    max={commissionType === 'percent' ? 100 : 100000}
                    step="0.01"
                    className="input pr-12 font-mono text-base"
                    value={commissionValue}
                    onChange={(e) => setCommissionValue(e.target.value)}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-text-muted">
                    {commissionType === 'percent' ? '%' : '₹'}
                  </span>
                </div>
                <span className="text-xs text-text-muted">
                  Permitted interval: 0 – {commissionType === 'percent' ? '100' : '100,000'}
                </span>
              </div>

              <div className="flex flex-col justify-center gap-2 pt-2 md:col-span-7 md:pt-8">
                {commissionType === 'percent' ? (
                  <>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="0.5"
                      value={previewValue}
                      onChange={(e) => setCommissionValue(e.target.value)}
                      className="h-2 w-full cursor-pointer rounded-lg bg-surface-container accent-brand"
                    />
                    <div className="flex justify-between font-mono text-xs text-text-muted">
                      <span>0% (Pro-bono)</span>
                      <span>Default: 10%</span>
                      <span>100% (Ceiling)</span>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-text-muted">
                    A fixed amount is added to every booking regardless of the doctor's own fee.
                  </p>
                )}
              </div>
            </div>

            {/* Live Commission Calculation Sandbox */}
            <div className="mt-1 flex flex-col gap-4 rounded-xl bg-surface-muted p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon name="calculate" size="20px" className="text-brand-light" />
                  <span className="text-base font-semibold text-text">Calculation Sandbox</span>
                </div>
                <span className="text-xs text-text-muted">Simulated Consultation Receipt</span>
              </div>
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                <div className="flex flex-col justify-between rounded-lg bg-surface p-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Clinician Remittance</span>
                  <span className="mt-2 font-mono text-xl text-text">{money(SAMPLE_FEE)}</span>
                  <span className="mt-1 text-xs text-text-muted">Fixed practitioner tariff</span>
                </div>
                <div className="flex flex-col justify-between rounded-lg bg-surface p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">CareSync Cut</span>
                    <span className="rounded bg-brand-tint px-1.5 py-0.5 font-mono text-xs font-bold text-brand-dark">
                      {commissionType === 'percent' ? `${previewValue}%` : money(previewValue)}
                    </span>
                  </div>
                  <span className="mt-2 font-mono text-xl text-brand-light">{money(previewCommission)}</span>
                  <span className="mt-1 text-xs text-text-muted">Platform service fee</span>
                </div>
                <div className="flex flex-col justify-between rounded-lg bg-brand p-4 text-white shadow-sm">
                  <span className="text-xs font-semibold uppercase tracking-wider text-white/70">Patient Grand Total</span>
                  <span className="mt-2 font-mono text-xl font-bold text-white">{money(previewTotal)}</span>
                  <span className="mt-1 text-xs text-brand-tint">Base + Platform Fee</span>
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-lg bg-surface-container p-3">
                <Icon name="policy" size="20px" className="mt-0.5 text-brand" />
                <p className="text-sm leading-normal text-text">
                  <strong className="font-semibold text-brand">Rule R9 Snapshot Guard:</strong> commission changes apply <em>strictly to future bookings</em>.
                  Every past and in-progress appointment keeps its locked fee snapshot.
                </p>
              </div>
            </div>
          </div>

          {/* Submit controls */}
          <div className="card flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2 text-text-muted">
              <Icon name="verified_user" size="18px" className="text-brand-light" />
              <span className="text-sm">Changes apply immediately to every connected portal.</span>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <button
                type="button"
                onClick={handleRevert}
                disabled={!dirty || saving}
                className="btn-secondary w-full justify-center sm:w-auto"
              >
                <Icon name="restart_alt" size="16px" />
                <span>Revert Unsaved</span>
              </button>
              <button type="submit" className="btn-primary w-full justify-center sm:w-auto" disabled={saving}>
                <Icon name={saving ? 'progress_activity' : 'save'} size="18px" className={saving ? 'animate-spin' : ''} />
                <span>{saving ? 'Saving changes…' : 'Save Platform Changes'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: live settings telemetry */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="card flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="database" size="20px" className="text-brand" />
                <h3 className="text-lg text-text">Stored Settings</h3>
              </div>
              <span className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-xs text-text-muted">public.settings</span>
            </div>
            <p className="text-xs text-text-muted">Live values for the single-row global settings table.</p>
            <div className="flex flex-col gap-2 pt-1">
              {[
                { key: 'app_name', value: `"${appName || settings.appName}"`, type: 'VARCHAR(50)' },
                {
                  key: commissionType === 'percent' ? 'commission_percent' : 'commission_fixed',
                  value: Number(commissionValue || 0).toFixed(2),
                  type: 'NUMERIC(10,2)',
                },
                { key: 'logo_path', value: settings.logoUrl ? settings.logoUrl.replace('/uploads/', '') : 'null', type: 'TEXT' },
              ].map((row) => (
                <div key={row.key} className="flex flex-col gap-1 rounded-lg bg-surface-muted p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-text">{row.key}</span>
                    <span className="rounded-full bg-brand-tint px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-dark">
                      Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs text-text-muted">
                    <span className="max-w-[170px] truncate">
                      Value: <span className="font-medium text-brand">{row.value}</span>
                    </span>
                    <span>{row.type}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-1.5 pt-1 text-xs text-text-muted">
              <div className="flex items-center gap-1.5">
                <Icon name="check_circle" size="16px" className="text-brand-light" />
                <span>R10: non-negative constraint enforced (percent: 0–100, fixed: 0–100,000)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Icon name="check_circle" size="16px" className="text-brand-light" />
                <span>R18: MIME verified against PNG/JPG/WEBP</span>
              </div>
            </div>
          </div>

          <div className="card flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Public Endpoint Preview</span>
              <span className="font-mono text-xs font-bold text-brand-light">200 OK</span>
            </div>
            <div className="flex flex-col gap-1 overflow-x-auto rounded-lg bg-surface-container p-3 font-mono text-xs text-text">
              <div className="text-text-muted">// GET /settings</div>
              <div>{'{'}</div>
              <div className="pl-3">&quot;appName&quot;: <span className="text-brand-light">&quot;{appName || settings.appName}&quot;</span>,</div>
              <div className="pl-3">&quot;logoUrl&quot;: <span className="text-brand-light">{settings.logoUrl ? `"${settings.logoUrl}"` : 'null'}</span>,</div>
              <div className="pl-3">&quot;commissionType&quot;: <span className="text-brand-light">&quot;{commissionType}&quot;</span>,</div>
              <div className="pl-3">&quot;commissionValue&quot;: <span className="text-brand-light">{Number(commissionValue || 0)}</span></div>
              <div>{'}'}</div>
            </div>
            <span className="text-xs text-text-muted">Serves unauthenticated booking clients across every portal.</span>
          </div>
        </div>
      </form>
    </div>
  );
}
