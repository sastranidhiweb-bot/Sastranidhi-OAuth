// /logout: ends the SSO session (and every refresh token) then sends the visitor on.
//
// Child apps (Paripraśna, Svādhyāya, Viśleṣaka) and the Academy bridge send the
// browser here for single logout: the IdP's own logout is a POST that needs the
// SSO cookie, so it has to be called from the portal, not from a plain link.
// After logout the visitor lands on the main Sastranidhi login page, unless an optional
// `?returnTo=` says otherwise (honoured only for https://*.sastranidhi.org or this origin).
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

function safeReturnTo(raw) {
  if (!raw) return '/login';
  try {
    const url = new URL(raw, window.location.origin);
    const sameOrigin = url.origin === window.location.origin;
    const ownHost = url.protocol === 'https:' && /(^|\.)sastranidhi\.org$/i.test(url.hostname);
    // http://localhost is allowed in the dev server only, so local apps can be tested.
    const devLocal = import.meta.env.DEV && url.hostname === 'localhost';
    return sameOrigin || ownHost || devLocal ? url.toString() : '/login';
  } catch {
    return '/';
  }
}

export default function LogoutPage() {
  const { logout } = useAuth();

  useEffect(() => {
    const target = safeReturnTo(new URLSearchParams(window.location.search).get('returnTo'));
    logout(true).catch(() => {}).finally(() => window.location.replace(target));
  }, [logout]);

  return <p style={{ padding: 32, textAlign: 'center' }}>Signing you out…</p>;
}
