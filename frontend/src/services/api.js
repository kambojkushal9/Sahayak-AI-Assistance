const API_BASE = '/api';

export async function sendMessage(sessionId, message, language = 'en') {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, message, language }),
  });
  if (!res.ok) throw new Error('Chat request failed');
  return res.json();
}

export async function getSchemes(category = null, search = null) {
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (search) params.append('search', search);
  const res = await fetch(`${API_BASE}/schemes?${params}`);
  if (!res.ok) throw new Error('Failed to fetch schemes');
  return res.json();
}

export async function getScheme(schemeId) {
  const res = await fetch(`${API_BASE}/schemes/${schemeId}`);
  if (!res.ok) throw new Error('Scheme not found');
  return res.json();
}

export async function getCategories() {
  const res = await fetch(`${API_BASE}/schemes/categories`);
  if (!res.ok) throw new Error('Failed to fetch categories');
  return res.json();
}

export async function checkEligibility(profile) {
  const res = await fetch(`${API_BASE}/eligibility`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error('Eligibility check failed');
  return res.json();
}

export async function clearSession(sessionId) {
  const res = await fetch(`${API_BASE}/chat/${sessionId}`, { method: 'DELETE' });
  return res.json();
}
