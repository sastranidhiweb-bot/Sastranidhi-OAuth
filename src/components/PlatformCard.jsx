import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { METRICS_BASE_URL } from '../services/metrics.js';

function recordPravacanaClick(href) {
  const production = ['sastranidhi.org', 'www.sastranidhi.org'].includes(window.location.hostname);
  const local = import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(window.location.hostname) && window.location.port === '5173';
  if (new URL(href, window.location.href).hostname !== 'pravacana.onslate.in' || (!production && !local)) return;
  fetch(`${METRICS_BASE_URL}/metrics/hit`, {
    method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true,
    body: new URLSearchParams({ event: 'pravacana' }),
  }).then(() => window.dispatchEvent(new Event('sastranidhi:metrics-updated')))
    .catch((error) => console.error('Unable to record Pravacana click:', error));
}

export default function PlatformCard({
  icon,
  shortLabel,
  title,
  subtitle,
  subtitleUnderlined,
  subtitleHref,
  description,
  href,
  moreTo,
  tag,
  accent,
  inert,
}) {
  // site pages ("/…") open in place; external platforms open a new tab
  const internal = href?.startsWith('/');
  // briefly shows "Opening…" on the name badge after it is clicked
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (!opening) return undefined;
    const timer = setTimeout(() => setOpening(false), 1500);
    return () => clearTimeout(timer);
  }, [opening]);

  return (
    // `inert` (cards scrolled out of view in the carousel) keeps their links
    // out of the Tab order
    <div className="tablet" data-accent={accent} inert={inert ? '' : undefined}>
      {tag && <span className="tablet-tag">{tag}</span>}
      <div className="tablet-main">
        <div className="tablet-head">
          {internal ? (
            <Link className="icon icon-pill" to={href}>
              {shortLabel || icon}
              <span className="pill-arrow" aria-hidden="true">→</span>
            </Link>
          ) : (
            <a
              className="icon icon-pill"
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => { setOpening(true); recordPravacanaClick(href); }}
              onAuxClick={(event) => { if (event.button === 1) recordPravacanaClick(href); }}
            >
              {opening ? 'Opening…' : shortLabel || icon}
              <span className="pill-arrow" aria-hidden="true">↗</span>
            </a>
          )}
        </div>
        <h3>
          {title}
          {(subtitle || subtitleUnderlined) && (
            <span className="tablet-subtitle">
              {subtitle}{' '}
              {subtitleHref ? (
                <a
                  className="tablet-subtitle-link"
                  href={subtitleHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {subtitleUnderlined}
                </a>
              ) : (
                <span style={{ textDecoration: 'underline' }}>{subtitleUnderlined}</span>
              )}
            </span>
          )}
        </h3>
        <p>{description}</p>
        {moreTo && (
          <Link className="tablet-more" to={moreTo}>
            More…
          </Link>
        )}
      </div>
    </div>
  );
}
