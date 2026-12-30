import { METRICS_BASE_URL } from './services/metrics.js';

const tracker = document.createElement('script');
tracker.src = `${METRICS_BASE_URL}/metrics/tracker.js`;
tracker.async = true;
tracker.onerror = () => console.error('Unable to load website visit tracker.');
document.head.appendChild(tracker);
