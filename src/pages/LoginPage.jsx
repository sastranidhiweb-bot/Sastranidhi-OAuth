// src/pages/LoginPage.jsx
//
// The portal's own branded login page. This is now what /oauth/authorize
// redirects unauthenticated users to (see the backend's routes/oauth.js) —
// so this page has to handle a `?returnTo=` query param that, when
// present, is a pending child-app authorization request waiting to be
// completed once login succeeds.
//
// The header's Login button shows this same form in AuthModal (`inModal`):
// a successful login just closes the popup, and "Sign up" swaps the popup
// to the signup form instead of navigating away.

import { useEffect, useState } from 'react';
import { useAuth, ApiError } from '../context/AuthContext.jsx';
import { apiGet, API_BASE_URL } from '../services/api.js';
import { useModal } from '../context/ModalContext.jsx';
import AuthLayout from '../components/Auth/AuthLayout.jsx';
import PasswordInput from '../components/Auth/PasswordInput.jsx';

export default function LoginPage({ inModal = false }) {
  const { login, googleLoginUrl } = useAuth();
  const { open, close } = useModal();

  const params = new URLSearchParams(window.location.search);
  const returnTo = params.get('returnTo'); // backend-relative path, e.g. /oauth/authorize?... — or null
  const oauthError = params.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(
    oauthError ? 'That sign-in attempt didn\u2019t complete. Please try again.' : ''
  );
  const [messageType, setMessageType] = useState(oauthError ? 'error' : '');
  const [submitting, setSubmitting] = useState(false);

  // Already signed in and sent here with a returnTo (e.g. by the Academy SSO
  // bridge, whose cookie had expired): go straight on instead of showing the
  // form again. GET /auth/session refreshes that cookie and returns returnTo
  // only if the IdP allows it, so the raw query string is never trusted.
  useEffect(() => {
    if (inModal || !returnTo) return;
    let cancelled = false;
    apiGet(`/auth/session?returnTo=${encodeURIComponent(returnTo)}`)
      .then((data) => {
        if (cancelled || !data.authenticated || !data.returnTo) return;
        // Loop guard: if the destination sent us straight back (it rejected
        // the sign-in), stop and show the form instead of bouncing forever.
        const last = Number(sessionStorage.getItem('loginAutoRedirectAt') || 0);
        if (Date.now() - last < 15000) {
          setMessageType('error');
          setMessage(
            'You’re signed in, but the page you came from couldn’t use this sign-in. If your email isn’t verified yet, please verify it, or contact us.'
          );
          return;
        }
        sessionStorage.setItem('loginAutoRedirectAt', String(Date.now()));
        window.location.replace(
          data.returnTo.startsWith('/') ? `${API_BASE_URL}${data.returnTo}` : data.returnTo
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [inModal, returnTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');

    try {
      const result = await login(email, password, returnTo);

      if (result.mfaRequired) {
        setMessageType('error');
        setMessage(
          'This account has multi-factor authentication enabled. MFA entry isn\u2019t supported on this page yet — please use an account without MFA for now.'
        );
        return;
      }

      if (inModal && !result.returnTo) {
        close();
        return;
      }
      window.location.href = result.returnTo || '/';
    } catch (err) {
      setMessageType('error');
      setMessage(err instanceof ApiError ? err.message : 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout inModal={inModal} title="Welcome back" subtitle="Sign in to access Sastra Nidhi and its connected platforms.">
      {message && <div className={messageType === 'error' ? 'auth-error' : 'auth-success'}>{message}</div>}

      <form className="form" onSubmit={handleSubmit} style={{ marginTop: message ? 14 : 0 }}>
        <input
          type="text"
          required
          placeholder="Email or username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
        />
        <PasswordInput
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoComplete="current-password"
          required
        />
        <div style={{ textAlign: 'right' }}>
          <a href={`/forgot-password${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`} style={{ fontSize: 13, color: 'var(--muted)' }}>
            Forgot password?
          </a>
        </div>
        <button className="btn primary" type="submit" disabled={submitting}>
          {submitting ? 'Signing in\u2026' : 'Login'}
        </button>
      </form>

      <div className="auth-divider">or</div>

      <a className="btn-google" href={googleLoginUrl(returnTo)}>
        <svg viewBox="0 0 48 48" aria-hidden="true" width="18" height="18">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
          <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-2.9-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
        </svg>
        Continue with Google
      </a>

      <p className="auth-links" style={{ justifyContent: 'center' }}>
        Don&apos;t have an account?{' '}
        {inModal ? (
          <button type="button" className="auth-link-btn" onClick={() => open('signup')}>
            Sign up
          </button>
        ) : (
          <a href={`/signup${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}>Sign up</a>
        )}
      </p>
    </AuthLayout>
  );
}
