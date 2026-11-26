// Single place for the FormSubmit address every site form posts to.
//
// Set VITE_FORMSUBMIT_ID to the random alias FormSubmit emails to the inbox
// (formsubmit.co -> "use this random string instead of your email"), so the
// real address is no longer shipped in the site's JavaScript. Until that is
// set, the forms keep posting to the plain address as before.
const FORMSUBMIT_ID = import.meta.env.VITE_FORMSUBMIT_ID || 'noreply@sastranidhi.org';

export const FORM_ENDPOINT = `https://formsubmit.co/ajax/${FORMSUBMIT_ID}`;
