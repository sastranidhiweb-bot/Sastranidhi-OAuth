# Sastranidhi — React Conversion

A React.js (Vite) frontend for Sastranidhi. It includes the public landing
page, OAuth test harness, and the branded authentication pages used by the
backend OAuth flow.

## Run it

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (defaults to http://localhost:5173).

To build for production:

```bash
npm run build
npm run preview
```

## Administration

The `/admin` dashboard uses the existing SSO session. It is available to
active accounts with both `users.manage` and `roles.manage` global
permissions (the seeded `SUPER_ADMIN` role has both). Application-scoped
roles do not grant portal administration. Administrators can search and
page through members, edit names and phone numbers, and assign or remove
global or application-scoped roles. Email and username remain read-only.
The backend's `FRONTEND_BASE_URL` must match the portal origin for changes
to be accepted, and its CORS configuration must allow that origin.

## Website statistics

The website-hit counter starts at zero when the new backend is deployed.
Each page load on Śāstra Nidhi, Svādhyāya, Viśleṣaka or Paripraśna sends
one event; navigating between pages within an already-loaded SPA does not.
Pravacana is hosted externally, so only clicks on its platform card are
counted, not direct visits. The homepage refreshes totals every 10 seconds.
Users are counted directly from the backend's `users` collection. Śāstras,
Courses and Publications are the active rows in Svādhyāya's `Books`, `Courses`
and `Publications` tables, served by its `GET /api/stats` and read by the
backend (`SVADHYAYA_STATS_URL`).

Deploy the Svādhyāya backend, this backend and all four frontend builds to
activate tracking and totals. The
child apps load `https://auth.sastranidhi.org/metrics/tracker.js`; update
that URL in those apps if the backend uses another public origin. The main
website uses `VITE_METRICS_BASE_URL`, falling back to `VITE_API_BASE_URL`,
and its origin must be allowed by backend/deployment CORS. Only the production
hostnames listed in the backend's metrics route report visits. Page-load
counts are approximate: refreshes and bots can count, while blockers,
network failures, rate limits and script-disabled browsers can miss events.

For explicitly approved local administration against production, start
`npm run dev:production-portal` in the backend, then set both frontend
process environment variables `VITE_API_BASE_URL` and `VITE_METRICS_BASE_URL`
to `http://localhost:44041` before starting Vite on port 5173. This
loopback-only service uses the production MongoDB configuration: local
sign-ins, admin edits, and page refreshes affect real production data.
It uses a separate localhost session cookie. Stop it after testing.

## Project structure

```
src/
  main.jsx                     Mounts <App /> into #root
  App.jsx                      Composes the page, imports all global CSS
  context/
    AuthContext.jsx            Shared authentication state and API calls
    ModalContext.jsx           Shared state for the donate modal
  hooks/
    useDemoForm.js             Reproduces the original "demo" form submit behavior
  data/
    siteData.js                 Nav links, initiative cards, courses, stats, footer links
                                (verbatim text from the original HTML)
  components/
    Header/
      Header.jsx                 Sticky header: brand, desktop nav, action buttons, hamburger
      MobileNav.jsx               Collapsible mobile navigation drawer
    Hero/
      Hero.jsx                    Hero heading/copy + renders SearchCard and Initiatives
      SearchCard.jsx               Search form + result message (useState)
    Initiatives/
      Initiatives.jsx              4-card initiatives grid
    Stats/
      Stats.jsx                    Stats band (100+, 18,000+, 50+, 4)
    About/
      About.jsx                    About copy + "Guiding Vision" quote card
    Courses/
      Courses.jsx                  Featured courses grid
    Research/
      Research.jsx                 Research & publications feature grid
    Contact/
      Contact.jsx                  Donation CTA + contact form
    Footer/
      Footer.jsx                   Footer columns + copyright
    Modals/
      Modal.jsx                    Reusable modal shell (backdrop click + close button)
      DonateModal.jsx
  pages/
    OAuthTestPage.jsx              Manual PKCE/OAuth test harness
    LoginPage.jsx                  OAuth login page
    SignupWizard.jsx               Account creation flow
    ForgotPasswordPage.jsx         Password recovery request page
    ResetPasswordPage.jsx          Password reset page
  services/
    api.js                         Backend API client
  styles/
    base.css                     :root variables, resets, typography, .container
    header.css                   header, nav, buttons, hamburger, mobile drawer
    hero.css                     home-screen, hero, search card
    initiatives.css              section-title, grid, card, icon, link
    sections.css                 shared .section / .section-head wrapper rules
    stats.css                    stats band
    about.css                    split layout + quote card
    courses.css                  course grid/card
    research.css                 feature grid
    contact.css                  CTA, form, message
    footer.css                   footer layout
    modal.css                    modal overlay + box
    responsive.css                all @media rules, unchanged from the original
```

## Behavior parity notes

- **Auth routes** are available at `/login`, `/signup`, `/forgot-password`,
  `/reset-password`, and `/oauth-test`. The landing page is rendered for all
  other paths.

- **Modals** (`login`, `signup`, `donate`) are controlled by a single
  `ModalContext` instead of `data-open` attributes + `classList`. Clicking
  the backdrop (not the box) or the `×` button closes the modal, exactly
  like the original `.modal` click-outside handler.
- **Mobile nav** toggles via local `useState` in `Header`, mirroring the
  original `mobileNav.classList.toggle('open')`. Selecting a link or
  opening a modal from the drawer closes it, matching the original
  `mobile a[href^="#"]` handler.
- **Search** and all three modal forms plus the contact form reproduce the
  original "demo" submit behavior (`preventDefault` + show a message),
  now via `useState`/`useDemoForm` instead of direct DOM writes.
- All class names (`.btn`, `.card`, `.section`, `.modal`, etc.) are kept
  exactly as in the original so the CSS cascade and every visual detail
  (gradients, shadows, hover transforms, breakpoints) is unchanged.
