// Country choices for the site's forms, and the value Zoho CRM expects in
// their "Country Code" field (LEADCF7), which the team uses to send WhatsApp
// messages to the right number.
import { countries } from './countries.js';
import { zohoCountries } from './zohoPlaces.js';

// Other names people may type when searching for a country
const COUNTRY_KEYWORDS = {
  IN: 'Bharat Bharata Hindustan',
  US: 'USA America United States of America',
  GB: 'UK Britain Great Britain England Scotland Wales Northern Ireland',
  AE: 'UAE Emirates Dubai',
  NL: 'Netherlands Holland',
  KR: 'Korea Republic of Korea',
  KP: 'Korea DPRK',
  CZ: 'Czech Republic',
  CI: 'Cote dIvoire',
  CV: 'Cape Verde',
  SZ: 'Swaziland',
  MM: 'Burma',
  TR: 'Turkiye',
  RU: 'Russian Federation',
  PS: 'Palestine',
  VA: 'Holy See Vatican City',
  LK: 'Ceylon',
};

export const COUNTRY_OPTIONS = countries.map((c) => ({
  value: c.code,
  label: c.name,
  hint: c.dial,
  keywords: `${c.code} ${COUNTRY_KEYWORDS[c.code] || ''}`,
}));

// Where Zoho's Country Code list spells a country differently from ours
const COUNTRY_CODE_NAMES = {
  VG: 'British Virgin Islands',
  CC: 'Cocos Islands',
  FJ: 'Fiji',
  GG: 'Guernsey',
  GW: 'GuineaBissau',
  HK: 'Hong Kong',
  CI: "Cote d'Ivoire",
  MO: 'Macao',
  PN: 'Pitcairn',
  SH: 'Saint Helena',
  KN: 'Saint Kitts And Nevis',
  VC: 'Saint Vincent And The Grenadines',
  SJ: 'Svalbard And Jan Mayen',
  TC: 'Turks And Caicos Islands',
  VI: 'Virgin Islands',
  VA: 'Vatican',
  WF: 'Wallis and Futuna',
};

// Not in Zoho's list at all. The field is required, so the nearest entry is
// sent and the real country and code go into the message for the team.
const COUNTRY_CODE_STANDINS = {
  BQ: 'Netherlands Antilles',
  CW: 'Netherlands Antilles',
  SX: 'Netherlands Antilles',
  IM: 'United Kingdom',
  BL: 'Guadeloupe',
  MF: 'Guadeloupe',
  SS: 'Sudan',
};

// The Country Code value for an ISO country code, and whether it is exact.
export function zohoCountryCode(code) {
  const c = countries.find((x) => x.code === code);
  if (!c) return { value: '-None-', exact: false };
  if (COUNTRY_CODE_STANDINS[code]) return { value: COUNTRY_CODE_STANDINS[code], exact: false };
  return { value: COUNTRY_CODE_NAMES[code] || zohoCountries[code] || c.name, exact: true };
}
