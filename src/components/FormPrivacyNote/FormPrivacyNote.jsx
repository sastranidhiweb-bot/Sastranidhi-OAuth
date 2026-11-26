import { Link } from 'react-router-dom';
import './form-privacy-note.css';

// Short notice shown under every site form: submissions are delivered to our
// inbox by a third-party service (security report item AI-09).
export default function FormPrivacyNote({ services = 'FormSubmit, a third-party service' }) {
  return (
    <p className="form-privacy-note">
      Your submission is delivered to our team through {services}. See our{' '}
      <Link to="/privacy-policy">Privacy Policy</Link>.
    </p>
  );
}
