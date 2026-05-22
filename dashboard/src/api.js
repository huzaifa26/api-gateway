const API_BASE = import.meta.env.VITE_API_URL || '/api';

export async function fetchAnalytics(apiKey, endpoint, days = 30) {
  const res = await fetch(`${API_BASE}${endpoint}?days=${days}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Request failed (${res.status})`);
  }
  return res.json();
}
