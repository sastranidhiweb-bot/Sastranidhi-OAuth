import { useEffect, useMemo, useRef, useState } from 'react';
import Header from '../components/Header/Header.jsx';
import Footer from '../components/Footer/Footer.jsx';
import SiteBubbles from '../components/SiteBubbles.jsx';
import WhatsAppFloat from '../components/WhatsAppFloat.jsx';
import { PageHero, TickList } from '../components/PageSections/PageSections.jsx';
import SearchSelect from '../components/SearchSelect/SearchSelect.jsx';
import { useCodeVerification, VerifyButton, VerifyCodeBox } from '../components/VerifyCode/VerifyCode.jsx';
import { markLaunchRegistered } from '../components/LaunchPopup/LaunchPopup.jsx';
import { countries } from '../data/countries.js';
import { zohoCountries, zohoStates } from '../data/zohoPlaces.js';
import { COUNTRY_OPTIONS, zohoCountryCode } from '../data/countryOptions.js';
import { apiPostForm, ApiError } from '../services/api.js';
import { sendPhoneCode, resetPhoneVerification, phoneVerificationConfigured } from '../services/phoneVerification.js';
import '../styles/pages.css';
import FormPrivacyNote from '../components/FormPrivacyNote/FormPrivacyNote.jsx';
import { FORM_ENDPOINT } from '../utils/formEndpoint.js';
import '../styles/contact-page.css';

// Email verification (the Verify button and 6-digit code), sent by the login
// server through noreply@sastranidhi.org. If the server can't send a code
// (e.g. Zoho blocks the mailbox for "unusual sending activity"; unblock at
// https://mail.zoho.in/UnblockMe), visitors can still register and the team
// copy marks the email as not checked. Set to false to switch it off.
const EMAIL_VERIFICATION_ON = true;

// Zoho CRM Web-to-Lead form "Register for the launch" (supplied by the CRM
// team). Each registration becomes a lead; Zoho workflows then tag it
// "Registration Form", email the visitor, and create a follow-up task and call.
// Field names and hidden token values must match the form in Zoho CRM.
const ZOHO_FORM_ID = '1449582000000732001';
const ZOHO_ACTION = 'https://crm.zoho.in/crm/WebToLeadForm';
// Tokens and analytics URL from the CRM team's updated form (with Country Code).
// If the form is re-generated in Zoho, copy all three again.
const ZOHO_XNQSJSDP = '5b18379ae2153f3bea6a73a71a82be090d9fdae9636ed19f8683bab1a1fe1be5';
const ZOHO_XMIWTLD =
  'e6ad2fa609fc49cb8cad6c022945d1ee10b2b419aa3a9e567beaa405808312643928a8b69b69f5cc64b0f9a57ff6d30c';
const ZOHO_ANALYTICS_SRC =
  'https://crm.zohopublic.in/crm/WebFormAnalyticsServeServlet?rid=1cbf337277463693a5d8a675cb59cc9072a3ed0284674c66a7892272060fdf8a214fcd8e3748a7682067c113f265e99egid8964444c103640799527b73dd05e0d677db4794f226307319c354a776336442dgid58953e2d0eb278ef2511802c1df0a65b01e08f5a5d025c8014546043e3401df2gid0cfa57145082b1138075ee8bb0be9d83f8d4ff812aa3586f71d77888a6d93e02&tw=4fc50c92862833f0bd63e3a2b2d49e42ee059e896e78e6564c94e642c82ae1ea&version=v2';
const ZOHO_FRAME = 'zoho-registration-submit-frame';

// Zoho's own list of the Country and State values this form accepts (part of
// the same Zoho embed code). Zoho silently drops a lead whose State is not in
// this list (tested), so states it doesn't know are sent as "-None-".
const ZOHO_PICKLIST_SRC =
  'https://crm.zohopublic.in/crm/WebFormDependencies?rid=081bd54867b4cb267bb41722c3d85de80071d72ef74b6481b6796c5a48379ce2';

// Countries missing from Zoho's list (Country is required, so the lead would
// be dropped): send the nearest country Zoho has. The real one goes in Description.
const ZOHO_COUNTRY_STANDIN = { PF: 'France', VI: 'United States', UM: 'United States' };

// [Zoho picklist value, label]. The values are spelled as in Zoho CRM.
const ROLES = [
  ['Student', 'Student'],
  ['Scholar / Teacher', 'Scholar / Teacher'],
  ['Researcher', 'Researcher'],
  ['Intitution Representative', 'Institution representative'],
  ['Well Wisher', 'Well-wisher'],
  ['Other', 'Other'],
];

// The four platforms launching together: [name, what it is for]
const PILLARS = [
  ['Svādhyāya', 'Study'],
  ['Viśleṣaka', 'Analyse'],
  ['Paripraśna', 'Inquire'],
  ['Pravacana', 'Learn'],
];

// States and cities are per country in public/data/places/<ISO>.json
// (scripts/build-geo-data.py); each is fetched once when its country is picked.
const placesCache = new Map();
const NO_PLACES = { states: [], cities: [] };

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  country: '',
  state: '',
  city: '',
  phoneCountry: '', // country code for the phone (WhatsApp); follows Country until changed
  phone: '',
  role: '',
  organisation: '',
  message: '',
};

// Email codes come from the IdP's endpoints (see SignupWizard.jsx).
// /auth/register/resend is used to send because, unlike /register/start, it
// doesn't refuse addresses that already have an account.
// Phone codes come from Firebase (services/phoneVerification.js).
const friendlyApiError = (err, fallback) => {
  const e = new Error(err instanceof ApiError && err.status !== 0 ? err.message : fallback);
  e.retryAfterSeconds = err.details?.retryAfterSeconds;
  return e;
};

// Number in international format, e.g. +91 98765 43210 -> +919876543210
const toE164 = (dial, phone) => `${dial}${phone.replace(/\D/g, '').replace(/^0+/, '')}`;

// Registration for the platform launch (27–31 December 2026, see EventsPage.jsx).
// Layout follows InternshipPage. On submit, the hidden Zoho form below posts
// the details to Zoho CRM (as on ContactPage); a copy also goes to the team
// inbox through FormSubmit.
export default function LaunchRegistrationPage() {
  const [formData, setFormData] = useState(EMPTY_FORM);
  // places.code tells which country the loaded lists belong to (null while loading)
  const [places, setPlaces] = useState({ code: null, ...NO_PLACES });
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [toastMessage, setToastMessage] = useState('');
  const [isSmartUrl] = useState(
    () => new URLSearchParams(window.location.search).get('service') === 'smarturl'
  );
  const zohoFormRef = useRef(null);
  const submittingRef = useRef(false);
  const timeoutRef = useRef(null);
  const formCardRef = useRef(null);
  const firstNameRef = useRef(null);

  // Open the page at the registration form, not the heading, and put the
  // cursor in "First name" so visitors can type straight away.
  // - Runs just after App.jsx's "start each page at the top" scroll, which
  //   would otherwise undo it; skipped when the URL has its own #section.
  // - The card is revealed first, or its slide-in animation would shift it
  //   after we scroll. The sticky header is allowed for by scroll-padding-top.
  // - Focus only with a mouse/trackpad: on phones it would pop the keyboard up.
  useEffect(() => {
    if (window.location.hash) return undefined;
    let frame;
    const timer = setTimeout(() => {
      const card = formCardRef.current;
      if (!card) return;
      card.classList.add('in');
      frame = requestAnimationFrame(() => {
        card.scrollIntoView({ behavior: 'instant', block: 'start' });
        if (window.matchMedia?.('(pointer: fine)').matches) {
          firstNameRef.current?.focus({ preventScroll: true });
        }
      });
    }, 100);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, []);

  const country = useMemo(() => countries.find((c) => c.code === formData.country), [formData.country]);
  const phoneCountry = useMemo(
    () => countries.find((c) => c.code === formData.phoneCountry),
    [formData.phoneCountry]
  );
  // Zoho's accepted states per country (null until Zoho's list has loaded)
  const [zohoStatesByCountry, setZohoStatesByCountry] = useState(null);

  useEffect(() => {
    const readList = () => window[`mapObj${ZOHO_FORM_ID}`]?.countryVsStates || null;
    if (readList()) {
      setZohoStatesByCountry(readList());
      return undefined;
    }
    const script = document.createElement('script');
    script.src = ZOHO_PICKLIST_SRC;
    script.onload = () => setZohoStatesByCountry(readList());
    document.body.appendChild(script);
    return () => script.remove();
  }, []);

  useEffect(() => {
    // Zoho web-form analytics (from Zoho's embed code): must load after the
    // form is in the DOM. Leads are created without any extra handling (tested).
    window._wFa_ajax_will_be_replaced = false;
    window._wfa_fstprtcken = window._wfa_fstprtcken || {};
    window._wfa_fstprtcken[ZOHO_FORM_ID] = true;

    const script = document.createElement('script');
    script.id = 'wf_anal';
    script.src = ZOHO_ANALYTICS_SRC;
    document.body.appendChild(script);

    return () => {
      script.remove();
      clearTimeout(timeoutRef.current);
    };
  }, []);

  // Set when the server cannot send the code email at all (a server-side
  // fault, not a wrong address or a cooldown). Registration then goes ahead
  // without email verification, marked as unverified for the team, rather
  // than turning every participant away.
  const [emailCodeUnavailable, setEmailCodeUnavailable] = useState(false);

  const emailCheck = useCodeVerification({
    codeLabel: 'email',
    send: async () => {
      try {
        const res = await apiPostForm('/auth/register/resend', { email: formData.email.trim() });
        return { cooldownSeconds: res.resendCooldownSeconds };
      } catch (err) {
        // 5xx: the server failed to send it; 0: the server could not be reached
        if (err instanceof ApiError && (err.status >= 500 || err.status === 0)) {
          setEmailCodeUnavailable(true);
          throw new Error(
            "We can't send verification codes right now. You can still register: just fill in the rest of the form and press Register."
          );
        }
        throw friendlyApiError(err, 'We could not send the code right now. Please try again in a moment.');
      }
    },
    confirm: async (code) => {
      try {
        await apiPostForm('/auth/register/verify', { email: formData.email.trim(), code });
      } catch (err) {
        throw friendlyApiError(err, 'We could not check the code right now. Please try again.');
      }
    },
  });

  const confirmPhoneRef = useRef(null);
  const phoneCheck = useCodeVerification({
    codeLabel: 'SMS',
    send: async () => {
      confirmPhoneRef.current = await sendPhoneCode(toE164(phoneCountry.dial, formData.phone), 'r-recaptcha');
      return {};
    },
    confirm: (code) => confirmPhoneRef.current(code),
  });

  useEffect(() => resetPhoneVerification, []);

  // Checks the field with the browser's own validation before sending a code.
  const sendIfValid = (inputId, check) => () => {
    const input = document.getElementById(inputId);
    if (!input.checkValidity()) {
      input.reportValidity();
      return;
    }
    check.sendCode();
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3600);
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // A changed email or phone number has to be verified again.
  const handleEmailChange = (e) => {
    handleChange(e);
    emailCheck.reset();
  };

  const handlePhoneChange = (e) => {
    handleChange(e);
    phoneCheck.reset();
  };

  // Country -> state -> city: each choice clears the ones after it.
  // The phone's country code follows Country unless the visitor changed it
  // (a WhatsApp number can be from another country).
  const handleCountry = (code) => {
    const followsCountry = !formData.phoneCountry || formData.phoneCountry === formData.country;
    if (followsCountry && code !== formData.phoneCountry) phoneCheck.reset();
    setFormData((prev) =>
      prev.country === code
        ? prev
        : { ...prev, country: code, state: '', city: '', phoneCountry: followsCountry ? code : prev.phoneCountry }
    );
  };

  // A new country code means the phone needs verifying again.
  const handlePhoneCountry = (code) => {
    if (code !== formData.phoneCountry) phoneCheck.reset();
    setFormData((prev) => ({ ...prev, phoneCountry: code }));
  };

  const handleState = (state) => {
    setFormData((prev) => (prev.state === state ? prev : { ...prev, state, city: '' }));
  };

  useEffect(() => {
    const code = formData.country;
    if (!code) {
      setPlaces({ code: null, ...NO_PLACES });
      return undefined;
    }
    let cancelled = false;
    setPlaces({ code: null, ...NO_PLACES });
    const load =
      placesCache.get(code) || fetch(`/data/places/${code}.json`).then((r) => (r.ok ? r.json() : NO_PLACES));
    placesCache.set(code, load);
    load
      .then((data) => {
        if (!cancelled) setPlaces({ code, ...data });
      })
      .catch(() => {
        placesCache.delete(code);
        if (!cancelled) setPlaces({ code, ...NO_PLACES });
      });
    return () => {
      cancelled = true;
    };
  }, [formData.country]);

  const placesLoaded = Boolean(formData.country) && places.code === formData.country;
  // A few small countries (e.g. Singapore, Vatican City) have no states.
  const hasStates = placesLoaded && places.states.length > 0;

  const stateOptions = useMemo(() => places.states.map((n) => ({ value: n, label: n })), [places]);

  // Cities of the chosen state (or of the whole country if it has no states)
  const cityOptions = useMemo(() => {
    if (!placesLoaded) return [];
    const stateIndex = hasStates ? places.states.indexOf(formData.state) : -1;
    if (hasStates && stateIndex < 0) return [];
    return places.cities
      .filter(([, i]) => !hasStates || i === stateIndex)
      .map(([city]) => ({ value: city, label: city }));
  }, [places, placesLoaded, hasStates, formData.state]);

  let statePlaceholder = 'Choose a country first';
  if (formData.country) statePlaceholder = !placesLoaded ? 'Loading…' : hasStates ? 'Start typing your state' : 'Not applicable';
  let cityPlaceholder = 'Choose a country first';
  if (formData.country) cityPlaceholder = hasStates && !formData.state ? 'Choose a state first' : 'Start typing your city';

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!e.target.checkValidity()) {
      e.target.reportValidity();
      return;
    }

    // Zoho rejects these when blank, and `required` lets "   " through.
    const blank = [
      ['r-first-name', formData.firstName, 'Please enter your first name.'],
      ['r-last-name', formData.lastName, 'Please enter your last name.'],
      ['r-city', formData.city, 'Please enter your city.'],
    ].find(([, value]) => !value.trim());
    if (blank) {
      const [id, , msg] = blank;
      showToast(msg);
      document.getElementById(id)?.focus();
      return;
    }
    if (!phoneCountry) {
      showToast('Please choose the country code for your phone number.');
      document.getElementById('r-phone-country')?.focus();
      return;
    }
    if (formData.phone.replace(/\D/g, '').length < 4) {
      showToast('Please enter a valid phone number.');
      document.getElementById('r-phone')?.focus();
      return;
    }

    if (EMAIL_VERIFICATION_ON && !emailCheck.verified && !emailCodeUnavailable) {
      emailCheck.setError('Please verify your email address before registering.');
      document.getElementById('r-email').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    // Phone verification only applies once the Firebase keys are in .env.
    if (phoneVerificationConfigured && !phoneCheck.verified) {
      phoneCheck.setError('Please verify your phone number before registering.');
      document.getElementById('r-phone').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setStatus('loading');
    submittingRef.current = true;

    // The browser posts the hidden Zoho form natively; Zoho's reply loads
    // into a hidden iframe (handleFrameLoad) so the visitor stays here.
    const zohoForm = zohoFormRef.current;
    if (zohoForm.requestSubmit) zohoForm.requestSubmit();
    else zohoForm.submit();

    timeoutRef.current = setTimeout(() => {
      if (!submittingRef.current) return;
      submittingRef.current = false;
      setStatus('error');
      showToast('Something went wrong. Please try again.');
      setTimeout(() => setStatus('idle'), 2600);
    }, 20000);

    // Copy for the team inbox; the Zoho lead is what counts, so a failure
    // here is not shown to the visitor.
    const data = new FormData();
    data.append('name', fullName);
    data.append('email', formData.email);
    data.append(
      'email_verified',
      !EMAIL_VERIFICATION_ON ? 'Not checked (verification off)' : emailCheck.verified ? 'Yes' : 'No (code email was unavailable)'
    );
    data.append('phone_verified', phoneCheck.verified ? 'Yes' : 'No');
    data.append('country', country ? country.name : '');
    data.append('state_province', formData.state);
    data.append('city', formData.city);
    data.append('phone', phoneWithCode);
    data.append('i_am_a', roleLabel);
    data.append('organisation', formData.organisation);
    data.append('message', formData.message);
    data.append('_subject', 'New Registration: Śāstra Nidhi Launch');
    data.append('_captcha', 'false');
    data.append('_template', 'table');
    data.append('_replyto', formData.email);
    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: data,
    }).catch(() => {});
  };

  const handleFrameLoad = () => {
    if (!submittingRef.current) return; // ignore the iframe's initial blank load
    submittingRef.current = false;
    clearTimeout(timeoutRef.current);

    markLaunchRegistered();
    setStatus('success');
    showToast('Thank you for registering! We look forward to welcoming you at the launch.');
    setFormData(EMPTY_FORM);
    emailCheck.reset();
    phoneCheck.reset();

    setTimeout(() => setStatus('idle'), 2600);
  };

  // Values as the Zoho form expects them
  const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim();
  const phoneWithCode = `${phoneCountry?.dial || ''} ${formData.phone.trim()}`.trim();
  // Zoho silently drops the lead if Phone is "+91 98765 43210" or
  // "+919876543210"; digits only works (all tested). The country goes to Zoho
  // in its own field.
  const zohoPhone = formData.phone.replace(/\D/g, '');
  const roleLabel = ROLES.find(([value]) => value === formData.role)?.[1] || '';
  const countryStandIn = country ? ZOHO_COUNTRY_STANDIN[country.code] : undefined;
  const zohoCountry = country ? countryStandIn || zohoCountries[country.code] || country.name : '-None-';
  // Country Code (for WhatsApp): Zoho's name for the phone's country
  const countryCode = phoneCountry ? zohoCountryCode(phoneCountry.code) : { value: '-None-', exact: true };
  const mappedState = formData.state ? zohoStates[formData.country]?.[formData.state] || formData.state : '';
  // Only send a state Zoho knows for this country. If Zoho's list hasn't
  // loaded, send none: the lead matters more than the state.
  const stateAccepted =
    !countryStandIn && Boolean(mappedState) && Boolean(zohoStatesByCountry?.[zohoCountry]?.includes(mappedState));
  const zohoState = stateAccepted ? mappedState : '-None-';
  // Keep what Zoho couldn't take, so the team still sees it on the lead.
  const lostPlace = [
    countryStandIn && `Country: ${country.name}`,
    !countryCode.exact && `Country code: ${phoneCountry.name} ${phoneCountry.dial}`,
    formData.state && !stateAccepted && `State / Province: ${formData.state}`,
  ].filter(Boolean);
  const zohoDescription = [lostPlace.length ? `[${lostPlace.join('; ')}]` : '', formData.message.trim()]
    .filter(Boolean)
    .join('\n');

  return (
    <>
      <SiteBubbles />
      <Header />
      <main>
        <PageHero title="Launch Event Registration" />

        <section className="contact-section">
          <div className="wrap">
            <div className="contact-shell internship-shell launch-shell">
              <div className="contact-intro internship-intro launch-intro reveal">
                <div className="contact-badge">✦ 27 – 31 DECEMBER 2026 · FIVE DAYS OF CELEBRATION</div>
                <h2>
                  Join us for the launch of <span>Śāstra Nidhi</span>
                </h2>
                <p className="contact-lede">
                  The <strong>Śāstra Nidhi Digital Platform</strong> brings India’s vast śāstric
                  heritage into one living digital treasury. For the first time, four platforms come
                  together to explore the knowledge traditions of Bhārata, for everyone, everywhere.
                </p>

                <ul className="launch-pillars">
                  {PILLARS.map(([name, verb]) => (
                    <li key={name}>
                      <strong>{name}</strong>
                      <small>{verb}</small>
                    </li>
                  ))}
                </ul>

                <h3>Be a part of it</h3>
                <TickList
                  items={[
                    'Witness the launch of a revolutionary platform for Indian Knowledge Systems.',
                    'Receive the launch programme and joining details by email.',
                    'Be among the first to explore each platform as it opens.',
                  ]}
                />
                <p className="launch-invite">
                  An auspicious occasion and a shared offering to our tradition. Students, scholars,
                  teachers, institutions and every well-wisher of Indian Knowledge Systems are warmly
                  invited.
                </p>
              </div>

              <div className="contact-form-card launch-form reveal" ref={formCardRef}>
                <div className="form-glow"></div>
                <div className="form-topline">
                  <span>LAUNCH REGISTRATION</span>
                  <span>27 – 31 DEC 2026</span>
                </div>
                <h3>Register for the launch</h3>
                <p>Be part of this historic moment. Fields marked * are required.</p>

                <form className="verify-form" onSubmit={handleSubmit} noValidate>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="r-first-name">
                        First name <i>*</i>
                      </label>
                      <input
                        id="r-first-name"
                        ref={firstNameRef}
                        type="text"
                        name="firstName"
                        autoComplete="given-name"
                        maxLength={40}
                        placeholder="Your first name"
                        value={formData.firstName}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="r-last-name">
                        Last name <i>*</i>
                      </label>
                      <input
                        id="r-last-name"
                        type="text"
                        name="lastName"
                        autoComplete="family-name"
                        maxLength={80}
                        placeholder="Your last name"
                        value={formData.lastName}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="r-email">
                      Email address <i>*</i>
                    </label>
                    <div
                      className={EMAIL_VERIFICATION_ON ? `verify-field ${emailCheck.verified ? 'is-verified' : ''}` : undefined}
                    >
                      <input
                        id="r-email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        maxLength={100}
                        placeholder="you@example.com"
                        aria-describedby="r-email-status"
                        value={formData.email}
                        onChange={handleEmailChange}
                        required
                      />
                      {EMAIL_VERIFICATION_ON && (
                        <VerifyButton v={emailCheck} onClick={sendIfValid('r-email', emailCheck)} />
                      )}
                    </div>
                    {EMAIL_VERIFICATION_ON && (
                      <VerifyCodeBox v={emailCheck} id="r-email" sentTo={formData.email} via="email" />
                    )}
                  </div>
                  <div className="field">
                    <label htmlFor="r-country">
                      Country <i>*</i>
                    </label>
                    <SearchSelect
                      id="r-country"
                      name="country"
                      options={COUNTRY_OPTIONS}
                      value={formData.country}
                      onChange={handleCountry}
                      placeholder="Start typing your country"
                      invalidMessage="Please choose your country from the list."
                      letterIndex
                      required
                    />
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="r-state">
                        State / Province {hasStates && <i>*</i>}
                      </label>
                      <SearchSelect
                        id="r-state"
                        name="state"
                        options={stateOptions}
                        value={formData.state}
                        onChange={handleState}
                        placeholder={statePlaceholder}
                        disabled={!hasStates}
                        invalidMessage="Please choose your state or province from the list."
                        letterIndex
                        required={hasStates}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="r-city">
                        City <i>*</i>
                      </label>
                      <SearchSelect
                        id="r-city"
                        name="city"
                        options={cityOptions}
                        value={formData.city}
                        onChange={(city) => setFormData((prev) => ({ ...prev, city }))}
                        placeholder={cityPlaceholder}
                        disabled={!placesLoaded || (hasStates && !formData.state)}
                        invalidMessage="Please enter your city."
                        emptyText="Type your city"
                        allowCustom
                        otherLabel="Other (my city is not listed)"
                        otherPlaceholder="Type your city name"
                        letterIndex
                        required
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="r-phone-country">
                      Country code <i>*</i>
                    </label>
                    <SearchSelect
                      id="r-phone-country"
                      name="phoneCountry"
                      options={COUNTRY_OPTIONS}
                      value={formData.phoneCountry}
                      onChange={handlePhoneCountry}
                      placeholder="Start typing a country"
                      invalidMessage="Please choose the country code from the list."
                      letterIndex
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="r-phone">
                      Phone number <i>*</i>
                    </label>
                    {/* the prefix follows the chosen country code */}
                    <div className={`phone-field verify-field ${phoneCheck.verified ? 'is-verified' : ''}`}>
                      <span className="phone-prefix" aria-hidden="true">
                        {phoneCountry?.dial || '+'}
                      </span>
                      <input
                        id="r-phone"
                        type="tel"
                        name="phone"
                        autoComplete="tel-national"
                        inputMode="tel"
                        aria-describedby="r-phone-code r-phone-status"
                        placeholder={phoneCountry ? 'Phone number' : 'Choose a country code first'}
                        pattern="[0-9 ()\-]{4,20}"
                        title="Your number without the country code"
                        value={formData.phone}
                        onChange={handlePhoneChange}
                        required
                      />
                      {phoneVerificationConfigured && (
                        <VerifyButton
                          v={phoneCheck}
                          onClick={
                            phoneCountry
                              ? sendIfValid('r-phone', phoneCheck)
                              : () => phoneCheck.setError('Please choose the country code first.')
                          }
                        />
                      )}
                    </div>
                    <span id="r-phone-code" className="visually-hidden">
                      {phoneCountry ? `Country code ${phoneCountry.dial} is added automatically.` : 'Choose the country code first.'}
                    </span>
                    <VerifyCodeBox
                      v={phoneCheck}
                      id="r-phone"
                      sentTo={phoneCountry ? `${phoneCountry.dial} ${formData.phone}` : formData.phone}
                      via="SMS"
                    />
                    {/* Firebase's invisible reCAPTCHA attaches here */}
                    <div id="r-recaptcha"></div>
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="r-role">
                        I am a <i>*</i>
                      </label>
                      <select
                        id="r-role"
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                        required
                      >
                        <option value="" disabled>
                          Select one
                        </option>
                        {ROLES.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="r-org">Institution / Organisation</label>
                      <input
                        id="r-org"
                        type="text"
                        name="organisation"
                        autoComplete="organization"
                        maxLength={200}
                        placeholder="Optional"
                        value={formData.organisation}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="r-message">Anything you would like to tell us?</label>
                    <textarea
                      id="r-message"
                      name="message"
                      maxLength={32000}
                      placeholder="Optional"
                      value={formData.message}
                      onChange={handleChange}
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    className={`contact-submit ${
                      status === 'loading' ? 'is-loading' : ''
                    } ${status === 'success' ? 'is-success' : ''} ${
                      status === 'error' ? 'is-error' : ''
                    }`}
                    disabled={status === 'loading'}
                  >
                    <span className="btn-label">➤ Register</span>
                    <span className="btn-spin">
                      <span className="spin-ring"></span>
                    </span>
                    <span className="btn-check">✓</span>
                  </button>
                  <FormPrivacyNote services="Zoho CRM and FormSubmit, third-party services" />
                  <p className="geo-credit">
                    Country and city lists from{' '}
                    <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">
                      GeoNames
                    </a>{' '}
                    (CC BY 4.0).
                  </p>
                </form>

                {/* Zoho CRM form: filled from the form above and posted by handleSubmit */}
                <iframe name={ZOHO_FRAME} title="Zoho CRM form submission" onLoad={handleFrameLoad} hidden />
                <form
                  ref={zohoFormRef}
                  id={`webform${ZOHO_FORM_ID}`}
                  name={`WebToLeads${ZOHO_FORM_ID}`}
                  action={ZOHO_ACTION}
                  method="POST"
                  acceptCharset="UTF-8"
                  target={ZOHO_FRAME}
                  hidden
                >
                  <input type="hidden" name="xnQsjsdp" value={ZOHO_XNQSJSDP} />
                  <input type="hidden" name="zc_gad" id="zc_gad" defaultValue="" />
                  <input type="hidden" name="xmIwtLD" value={ZOHO_XMIWTLD} />
                  <input type="hidden" name="actionType" value="TGVhZHM=" />
                  <input type="hidden" name="returnURL" value="null" />
                  {isSmartUrl && <input type="hidden" name="service" value="smarturl" />}
                  <input type="hidden" name="First Name" value={formData.firstName.trim()} />
                  <input type="hidden" name="Last Name" value={formData.lastName.trim()} />
                  <input type="hidden" name="Email" value={formData.email.trim()} />
                  <input type="hidden" name="Address - Country / Region" value={zohoCountry} />
                  <input type="hidden" name="Address - State / Province" value={zohoState} />
                  <input type="hidden" name="Address - City" value={formData.city.trim()} />
                  <input type="hidden" name="LEADCF7" value={countryCode.value} />
                  <input type="hidden" name="Phone" value={zohoPhone} />
                  <input type="hidden" name="LEADCF5" value={formData.role || '-None-'} />
                  <input type="hidden" name="Company" value={formData.organisation.trim()} />
                  <input type="hidden" name="Description" value={zohoDescription} />
                  {/* Zoho honeypot: always empty */}
                  <input type="hidden" name="aG9uZXlwb3Q" value="" />
                </form>
              </div>
            </div>
          </div>

          {toastMessage && <div className="contact-toast show">{toastMessage}</div>}
        </section>
      </main>
      <Footer />
      <WhatsAppFloat />
    </>
  );
}
