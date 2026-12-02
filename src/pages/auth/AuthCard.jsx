import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../../api/api';
import Icon from '../../components/Icon';
import { useAuth } from '../../context/AuthContext';
import { homeFor } from '../../routes/ProtectedRoute';

export default function AuthCard({ initialMode }) {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const isRegister = mode === 'register';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      const data = isRegister
        ? await api('/auth/register', { method: 'POST', body: { name, email, password } })
        : await api('/auth/login', { method: 'POST', body: { email, password } });
      login(data);
      navigate(homeFor(data.user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-canvas p-4">
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-brand-tint/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-border/40 blur-3xl" />

      <div className="relative z-10 flex w-full flex-col items-center py-10">
        <div className="card relative w-full max-w-md overflow-hidden !p-10">
          <div className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full bg-brand-tint/10 blur-xl" />

          <div className="relative mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-brand/15 bg-brand/10 text-brand">
              <Icon name="medical_services" filled size="26px" />
            </div>
            <h1 className="text-xl text-text">CareSync</h1>
            <p className="mt-1 text-sm text-text-muted">Clinical scheduling &amp; patient care portal</p>
          </div>

          <div role="tablist" aria-label="Authentication mode" className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface-muted p-1">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              onClick={() => setMode('signin')}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                !isRegister ? 'bg-surface text-brand shadow-sm' : 'text-text-muted hover:text-text'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              onClick={() => setMode('register')}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                isRegister ? 'bg-surface text-brand shadow-sm' : 'text-text-muted hover:text-text'
              }`}
            >
              Create Patient Account
            </button>
          </div>

          {error && <p className="mb-4 text-sm text-danger">{error}</p>}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {isRegister && (
              <div className="flex flex-col gap-1">
                <label htmlFor="name" className="text-xs font-medium text-text-muted">Full Name</label>
                <input
                  id="name"
                  className="input"
                  placeholder="e.g. Elena Rostova"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="email" className="text-xs font-medium text-text-muted">Email Address</label>
              <input
                id="email"
                type="email"
                className="input"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-medium text-text-muted">Password</label>
                {!isRegister && (
                  <a href="#forgot-password" className="text-xs font-medium text-brand hover:text-brand-light">
                    Forgot password?
                  </a>
                )}
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-text-muted hover:text-text"
                >
                  <Icon name={showPassword ? 'visibility_off' : 'visibility'} size="20px" />
                </button>
              </div>
            </div>

            {isRegister && (
              <div className="flex flex-col gap-1">
                <label htmlFor="confirmPassword" className="text-xs font-medium text-text-muted">Confirm Password</label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            )}

            <button type="submit" className="btn-primary mt-1 w-full" disabled={submitting}>
              <span>{submitting ? 'Please wait…' : isRegister ? 'Create Patient Account' : 'Sign In'}</span>
              <Icon name="arrow_forward" size="18px" />
            </button>
          </form>

          <div className="-mx-10 -mb-10 mt-6 flex flex-col items-center justify-between gap-2 border-t border-border bg-canvas/60 px-10 py-4 sm:flex-row">
            <span className="text-xs font-medium text-text-muted">Are you a healthcare provider?</span>
            <Link to="/register-doctor" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-brand-light">
              <span>Register as a Doctor</span>
              <Icon name="stethoscope" size="16px" />
            </Link>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 text-xs text-text-muted">
          <Icon name="verified_user" size="16px" className="text-brand-light" />
          <span>Private clinical access • your data stays encrypted</span>
        </div>
      </div>
    </main>
  );
}
