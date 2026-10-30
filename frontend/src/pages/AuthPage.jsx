import { useState } from 'react';
import { loginAccount, signupAccount } from '../services/api.js';

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const session = mode === 'signup'
        ? await signupAccount({ full_name: fullName, username, email, phone, password })
        : await loginAccount(login, password);
      onAuthenticated(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-section" id="account-access">
      <div className="section-head">
        <div><p className="eyebrow">YOUR ROAM ACCOUNT</p><h2>{mode === 'signup' ? 'Create an account' : 'Welcome back'}</h2></div>
        <button className="button button-light auth-mode-button" type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }}>
          {mode === 'login' ? 'Create account' : 'I already have an account'}
        </button>
      </div>
      <p className="staff-note">Customer registration is open. Staff accounts are created by an administrator.</p>
      {error && <p className="notice error auth-notice">{error}</p>}
      <form className="auth-form" onSubmit={submit}>
        {mode === 'signup' ? <>
          <label>Full name<input value={fullName} onChange={e => setFullName(e.target.value)} minLength="2" maxLength="120" autoComplete="name" required /></label>
          <label>Username<input value={username} onChange={e => setUsername(e.target.value)} minLength="3" maxLength="30" pattern="[A-Za-z0-9_]+" autoComplete="username" required /></label>
          <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength="254" autoComplete="email" required /></label>
          <label>Phone (optional)<input value={phone} onChange={e => setPhone(e.target.value)} maxLength="30" autoComplete="tel" /></label>
        </> : <label>Username or email<input value={login} onChange={e => setLogin(e.target.value)} autoComplete="username" required /></label>}
        <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength="8" maxLength="128" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required /></label>
        <button className="button button-dark" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create customer account' : 'Sign in'} <span>↗</span></button>
      </form>
    </section>
  );
}
