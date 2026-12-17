import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { errorMessage } from '../api/client';

/** A still of the product itself: what a conversation looks like here. Decorative only. */
function SampleConversation() {
  return (
    <div className="sample" aria-hidden="true">
      <span className="sample__bubble sample__bubble--theirs">Are we still on for Saturday?</span>
      <span className="sample__bubble sample__bubble--mine">Yes! I'll bring the board games</span>
      <span className="sample__bubble sample__bubble--theirs sample__bubble--typing">
        <span className="typing-dots"><span /><span /><span /></span>
      </span>
    </div>
  );
}

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { signIn, signUp } = useAuth();
  const [form, setForm] = useState({ userName: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (isRegister) await signUp(form.userName.trim(), form.email.trim(), form.password);
      else await signIn(form.email.trim(), form.password);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <section className="auth__brand">
        <p className="wordmark wordmark--large">ChatApp</p>
        <p className="auth__tagline">Talk with friends and groups. Messages arrive the moment they're sent.</p>
        <SampleConversation />
      </section>

      <section className="auth__panel">
        <form className="auth__form" onSubmit={onSubmit} noValidate={false}>
          <h1 className="auth__title">{isRegister ? 'Create your account' : 'Sign in'}</h1>

          {isRegister && (
            <div className="field">
              <label htmlFor="userName">Name</label>
              <input id="userName" autoComplete="nickname" required minLength={2} maxLength={20} value={form.userName} onChange={update('userName')} />
              <p className="field__hint">This is how others will find and see you.</p>
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" required value={form.email} onChange={update('email')} />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              minLength={isRegister ? 8 : undefined}
              maxLength={128}
              value={form.password}
              onChange={update('password')}
            />
            {isRegister && <p className="field__hint">At least 8 characters.</p>}
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
            {busy ? (isRegister ? 'Creating account…' : 'Signing in…') : (isRegister ? 'Create account' : 'Sign in')}
          </button>

          <p className="auth__switch">
            {isRegister
              ? <>Already have an account? <Link to="/login">Sign in</Link></>
              : <>New here? <Link to="/register">Create an account</Link></>}
          </p>
        </form>
      </section>
    </main>
  );
}
