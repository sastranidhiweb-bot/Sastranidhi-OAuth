// Ribbons and colours for the home page platform cards (Initiatives.jsx).
// The cards themselves are the four `initiatives` in siteData.js.

// ribbons for the four core initiatives, keyed by shortLabel
export const initiativeTags = {
  Pravacana: 'Live',
};

// Each card's accent colour, keyed by shortLabel. The names map to colour
// sets in initiatives.css (`.tablet[data-accent=…]`), so a colour is changed
// in one place there.
export const platformAccents = {
  Svādhyāya: 'violet',
  Viśleṣaka: 'teal',
  Paripraśna: 'maroon',
  Pravacana: 'saffron',
};
