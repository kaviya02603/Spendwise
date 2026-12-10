import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from './api';
import type { Data, User } from './api';
import authArtwork from './auth-finance.png';
import './AuthPage.css';

const icons = {
  expenses: <><path d="M3 3v18h18"/><path d="M8 16v-3m5 3V8m5 8V5"/></>,
  budgets: <><path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6"/><path d="M22 12h-4a2 2 0 0 0 0 4h4"/></>,
  goals: <><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2"/></>,
  mail: <><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 6-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 6"/></>,
  lock: <><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>,
  eye: <><path d="M2.1 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.8 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.8 0"/><circle cx="12" cy="12" r="3"/></>,
  eyeOff: <><path d="M10.73 5.08a10.75 10.75 0 0 1 11.17 6.57 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-1.67 2.68M6.61 6.61a10.75 10.75 0 0 0-4.51 5.04 1 1 0 0 0 0 .7 10.75 10.75 0 0 0 15.29 5.04M9.88 9.88a3 3 0 0 0 4.24 4.24M2 2l20 20"/></>,
  arrow: <path d="M5 12h14m-7-7 7 7-7 7"/>,
};

function AuthIcon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {icons[name]}
  </svg>;
}

const features = [
  { icon: 'expenses', label: 'Track Expenses' },
  { icon: 'budgets', label: 'Set Budgets' },
  { icon: 'goals', label: 'Achieve Goals' },
] as const;

function AuthBrand() {
  return <aside className="auth-brand-panel" aria-label="About SpendWise">
    <div className="auth-brand-content">
      <div className="auth-wordmark"><span aria-hidden="true">{'\u20B9'}</span> SpendWise</div>
      <div className="auth-brand-intro">
        <h2>Welcome to<br />SpendWise</h2>
        <p>Take control of your money and build toward your financial goals.</p>
      </div>
      <div className="auth-art">
        <img src={authArtwork} alt="" />
      </div>
      <ul className="auth-features">
        {features.map(({ icon, label }) => <li key={icon}><span><AuthIcon name={icon} /></span>{label}</li>)}
      </ul>
    </div>
  </aside>;
}

export function AuthPage({ register, onAuth, sessionError }: {
  register: boolean; onAuth: (user: User) => void; sessionError: string;
}) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [passwordLength, setPasswordLength] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError('');
    setFields({});
    try {
      const result = await api<Data<User>>(register ? '/auth/register' : '/auth/login', {
        method: 'POST', body: JSON.stringify(body),
      });
      onAuth(result.data);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Request failed');
      if (failure instanceof ApiError) setFields(failure.fields ?? {});
    } finally {
      setPending(false);
    }
  }

  const strength = passwordLength < 15 ? 'Too short'
    : passwordLength < 24 ? 'Minimum length met' : 'Long passphrase';

  return <main className="auth-page">
    <AuthBrand />
    <section className="auth-card" aria-labelledby="auth-title">
      <div className="auth-content">
        <header>
          <h1 id="auth-title">{register ? 'Create your account' : 'Welcome Back!'}</h1>
          <p>{register ? 'Start managing your money with SpendWise.' : 'Sign in to manage your finances.'}</p>
        </header>
        {sessionError && <p className="error" role="alert">{sessionError}</p>}
        <form onSubmit={submit} aria-busy={pending}>
          {register && <div className="auth-field">
            <label htmlFor="auth-name">Full name</label>
            <div className="auth-input">
              <AuthIcon name="user" />
              <input id="auth-name" name="fullName" required maxLength={100} autoComplete="name"
                placeholder="Enter your full name" aria-invalid={Boolean(fields.fullName)}
                aria-describedby={fields.fullName ? 'name-error' : undefined} />
            </div>
            {fields.fullName && <span className="error" id="name-error">{fields.fullName}</span>}
          </div>}
          <div className="auth-field">
            <label htmlFor="auth-email">Email</label>
            <div className="auth-input">
              <AuthIcon name="mail" />
              <input id="auth-email" type="email" name="email" required maxLength={254} autoComplete="email"
                placeholder="Enter your email" aria-invalid={Boolean(fields.email)}
                aria-describedby={fields.email ? 'email-error' : undefined} />
            </div>
            {fields.email && <span className="error" id="email-error">{fields.email}</span>}
          </div>
          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <div className="auth-input">
              <AuthIcon name="lock" />
              <input id="password" name="password" type={passwordVisible ? 'text' : 'password'}
                required autoComplete={register ? 'new-password' : 'current-password'}
                placeholder="Enter your password" aria-invalid={Boolean(fields.password)}
                aria-describedby={register ? 'password-hint password-strength password-error' : 'password-error'}
                onChange={register ? (event) => {
                  setPasswordLength([...event.currentTarget.value].length);
                  setFields(({ password: _password, ...remaining }) => remaining);
                } : undefined} />
              <button type="button" aria-controls="password" aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                onClick={() => setPasswordVisible((visible) => !visible)}>
                <AuthIcon name={passwordVisible ? 'eyeOff' : 'eye'} />
              </button>
            </div>
            {register && <>
              <p id="password-hint">Use at least 15 characters. Try a few unrelated words. Spaces and emojis are allowed.</p>
              <div id="password-strength" className="auth-strength" data-sufficient={passwordLength >= 15}>
                <meter min={0} max={24} value={Math.min(passwordLength, 24)} aria-label="Length-based password strength estimate" />
                <span>{passwordLength ? strength : 'Password strength'}</span>
              </div>
            </>}
            <div id="password-error" aria-live="polite">
              {fields.password && <span className="error">{fields.password}</span>}
            </div>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={pending}>
            {pending ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
            {!pending && <AuthIcon name="arrow" />}
          </button>
        </form>
        <p className="auth-switch">{register ? 'Already have an account?' : 'New to SpendWise?'}{' '}
          <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </div>
    </section>
  </main>;
}
