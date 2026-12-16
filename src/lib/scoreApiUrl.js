// Score server base URL, kept free of viem so the public page can import it.
export const DEFAULT_SCORE_API_URL = 'https://j9j79vdvkj.execute-api.eu-central-1.amazonaws.com';

export function scoreApiBaseUrl(hostname = globalThis.location?.hostname, override = import.meta.env.VITE_SCORE_API_URL) {
  if (override) return override.replace(/\/$/, '');
  return ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname) ? '/api' : DEFAULT_SCORE_API_URL;
}
