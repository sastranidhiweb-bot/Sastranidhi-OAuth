// src/components/SsoLinkRouter.jsx
//
// Carries the portal login over to the child apps. Every card/link on the
// portal that points at a child app is a plain URL, so the app opens with no
// token and shows the visitor as logged out. While the visitor IS signed in
// here, this sends those clicks through the app's own SSO entry point instead
// (e.g. https://<pariprashna-api>/api/auth/login). The IdP sees the live portal
// session, answers straight away, and the app lands already signed in.
//
// Signed out: nothing changes, the link opens the app as before so visitors
// can still browse. An app is only handled when its env var is set:
//   VITE_SSO_LINK_PARIPRASHNA  e.g. https://<pariprashna-appsail>/api/auth/login
//   VITE_SSO_LINK_SVADHYA      e.g. https://<svadhya-appsail>/api/auth/sso/login
//   VITE_SSO_LINK_VISLESAKA    e.g. https://<vislesaka-appsail>/api/v1/auth/sso/login

import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const APPS = [
  { host: 'qna.sastranidhi.org', sso: import.meta.env.VITE_SSO_LINK_PARIPRASHNA },
  { host: 'svadhyaya.sastranidhi.org', sso: import.meta.env.VITE_SSO_LINK_SVADHYA },
  { host: 'vislesaka.sastranidhi.org', sso: import.meta.env.VITE_SSO_LINK_VISLESAKA },
].filter((a) => a.sso);

export default function SsoLinkRouter() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || APPS.length === 0) return undefined;

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a) return;
      let url;
      try {
        url = new URL(a.href, window.location.href);
      } catch {
        return;
      }
      const app = APPS.find((x) => x.host === url.hostname);
      if (!app) return;

      e.preventDefault();
      if (a.target === '_blank') window.open(app.sso, '_blank', 'noopener');
      else window.location.assign(app.sso);
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [isAuthenticated]);

  return null;
}
