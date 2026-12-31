import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ModalProvider } from './context/ModalContext.jsx';
import DonateModal from './components/Modals/DonateModal.jsx';
import AuthModal from './components/Modals/AuthModal.jsx';
import SsoLinkRouter from './components/SsoLinkRouter.jsx';
import CursorEffect from './components/CursorEffect/CursorEffect.jsx';

import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import InstitutesPage from './pages/InstitutesPage.jsx';
import InitiativesPage from './pages/InitiativesPage.jsx';
import CoursesPage from './pages/CoursesPage.jsx';
import ResearchPage from './pages/ResearchPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage.jsx';
import TermsOfUsePage from './pages/TermsOfUsePage.jsx';
import AccessibilityPage from './pages/AccessibilityPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import DonationResultPage from './pages/DonationResultPage.jsx';
import InternshipPage from './pages/InternshipPage.jsx';
// import LaunchRegistrationPage from './pages/LaunchRegistrationPage.jsx';
import SupportPage from './pages/SupportPage.jsx';
import EventsPage from './pages/EventsPage.jsx';
import SupportApplyPage from './pages/SupportApplyPage.jsx';
import CollaboratePage from './pages/CollaboratePage.jsx';
import CollaborateApplyPage from './pages/CollaborateApplyPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import LogoutPage from './pages/LogoutPage.jsx';
import SignupWizard from './pages/SignupWizard.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import ArticlesPage from './pages/content/ArticlesPage.jsx';
import ArticlePage from './pages/content/ArticlePage.jsx';
import { TopicsPage, TopicPage, VideosPage } from './pages/content/TopicsPages.jsx';

// Dev-only PKCE harness. Loaded lazily behind import.meta.env.DEV so the
// production build drops it entirely and /oauth-test is not on the live site.
const OAuthTestPage = import.meta.env.DEV
  ? lazy(() => import('./pages/OAuthTestPage.jsx'))
  : null;

// Routes drawn without the site header/footer (AuthLayout pages and the dev
// OAuth harness).
const AUTH_PATHS = [
  '/login', '/logout', '/signup', '/forgot-password', '/reset-password',
  ...(import.meta.env.DEV ? ['/oauth-test'] : []),
];

// Page-level effects live inside the router so they can re-run whenever the
// route changes, not only on the first load.
function AppRoutes() {
  const { pathname, hash } = useLocation();

  // Scroll to hash section (e.g., when arriving from /#platforms); otherwise
  // start each newly routed page at the top, as a full page load would.
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    const id = hash.replace('#', '');
    let frame;
    const timer = setTimeout(() => {
      const element = document.getElementById(id);
      if (element) {
        // An unrevealed .reveal/.stagger is still shifted down, so reveal the
        // target and its ancestors first and scroll to where they'll settle.
        for (let el = element; el && el !== document.body; el = el.parentElement) {
          if (el.matches('.reveal, .stagger')) el.classList.add('in');
        }
        frame = requestAnimationFrame(() => {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }, 100);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [pathname, hash]);

  useEffect(() => {
    const selector = [
      '.reveal',
      '.stagger',
      '.section-head',
      '.tablet',
      '.course',
      '.research-item',
      '.vision-card',
    ].join(', ');

    const revealTargets = document.querySelectorAll(selector);

    if (!('IntersectionObserver' in window)) {
      revealTargets.forEach((el) => el.classList.add('in'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
    );

    revealTargets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [pathname]);

  // The auth pages have their own full-page background, so the bubble layer
  // (styles/bubbles.css) is only drawn behind the site pages.
  const showBubbles = !AUTH_PATHS.includes(pathname);

  return (
    <>
      <CursorEffect />
      {showBubbles && (
        <div className="site-bubbles" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className={i % 2 ? 'gold' : undefined} />
          ))}
        </div>
      )}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/institutes" element={<InstitutesPage />} />
        <Route path="/institutes/:id" element={<InstitutesPage />} />
        <Route path="/initiatives" element={<InitiativesPage />} />
        <Route path="/initiatives/:id" element={<InitiativesPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/research" element={<ResearchPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-of-use" element={<TermsOfUsePage />} />
        <Route path="/accessibility" element={<AccessibilityPage />} />
        <Route path="/internship" element={<InternshipPage />} />
        {/* <Route path="/launch-registration" element={<LaunchRegistrationPage />} /> */}
        <Route path="/support" element={<SupportPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/support/apply" element={<SupportApplyPage />} />
        <Route path="/collaborate" element={<CollaboratePage />} />
        <Route path="/collaborate/apply" element={<CollaborateApplyPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/donation/result" element={<DonationResultPage />} />
        {/* Articles, topics and videos (content in src/content/) */}
        <Route path="/articles" element={<ArticlesPage />} />
        <Route path="/articles/:slug" element={<ArticlePage />} />
        <Route path="/topics" element={<TopicsPage />} />
        <Route path="/topics/:slug" element={<TopicPage />} />
        <Route path="/videos" element={<VideosPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/signup" element={<SignupWizard />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        {/* Dev-only PKCE harness; absent from production builds */}
        {OAuthTestPage && (
          <Route
            path="/oauth-test"
            element={<Suspense fallback={null}><OAuthTestPage /></Suspense>}
          />
        )}
        {/* Unknown paths fall back to the homepage, as before */}
        <Route path="*" element={<HomePage />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <ModalProvider>
      <BrowserRouter>
        <AppRoutes />
        {/* Rendered once so the header's Donate / Login / Sign up buttons work on every route */}
        <DonateModal />
        <AuthModal />
        <SsoLinkRouter />
      </BrowserRouter>
    </ModalProvider>
  );
}
