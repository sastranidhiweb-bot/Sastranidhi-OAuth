import { apiFetch, API_BASE_URL } from './api.js';

export const METRICS_BASE_URL = (import.meta.env.VITE_METRICS_BASE_URL || API_BASE_URL).replace(/\/+$/, '');

export const getMetrics = () => apiFetch(`${METRICS_BASE_URL}/metrics`, { credentials: 'omit' });
