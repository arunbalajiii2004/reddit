import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useAnimate } from 'motion/react';
import { Button } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Page } from '../components/ui/Feedback';
import { BrandMark } from '../components/layout/TopBar';
import { errorMessage } from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const MODES = [{ value: 'login', label: 'Log in' }, { value: 'register', label: 'Sign up' }];

export default function Login() {
  const { user, login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [card, animate] = useAnimate();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const from = location.state?.from || '/';

  if (user && !busy) return <Navigate to={from} replace />;

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setError(''); };

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await login(form.username, form.password);
      else await register(form);
      toast(mode === 'login' ? 'Welcome back' : 'Account created');
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) animate(card.current, { x: [0, -10, 9, -6, 4, 0] }, { duration: 0.42 });
      setBusy(false);
    }
  }

  return (
    <Page className="page auth-page">
      <div ref={card} className="card auth-card">
        <div style={{ display: 'grid', placeItems: 'center', marginBottom: 14 }}><BrandMark /></div>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="sub">{mode === 'login' ? 'Log in to vote, save and join communities.' : 'It takes less than a minute.'}</p>
        <SegmentedControl id="auth-mode" label="Log in or sign up" options={MODES} value={mode} onChange={(m) => { setMode(m); setError(''); }} />
        <form className="form" onSubmit={submit} noValidate>
          <div className="field">
            <input id="au-user" placeholder=" " autoComplete="username" autoCapitalize="none" spellCheck={false} value={form.username} onChange={set('username')} required />
            <label htmlFor="au-user">Username</label>
          </div>
          <AnimatePresence initial={false}>
            {mode === 'register' && (
              <motion.div
                key="email"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
                style={{ overflow: 'hidden', margin: '-7px 0' }}
              >
                <div className="field" style={{ padding: '7px 0' }}>
                  <input id="au-email" type="email" placeholder=" " autoComplete="email" value={form.email} onChange={set('email')} />
                  <label htmlFor="au-email" style={{ top: 24 }}>Email</label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="field">
            <input id="au-pass" type="password" placeholder=" " autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} required />
            <label htmlFor="au-pass">Password</label>
          </div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <Button type="submit" size="lg" block busy={busy}>{mode === 'login' ? 'Log in' : 'Create account'}</Button>
        </form>
        {mode === 'login' && (
          <div className="demo-hint">
            <span>Demo account: <b>hestoic</b> / <b>demo1234</b></span>
            <Button variant="secondary" size="sm" onClick={() => { setForm((f) => ({ ...f, username: 'hestoic', password: 'demo1234' })); setError(''); }}>Fill in</Button>
          </div>
        )}
      </div>
    </Page>
  );
}
