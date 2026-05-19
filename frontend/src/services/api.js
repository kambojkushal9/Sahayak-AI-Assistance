const API_BASE = '/api';

// ─── Helper: attach auth header ───
function authHeaders(token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

function getStoredToken() {
  return localStorage.getItem('sahayak_token') || null;
}

// ─── Auth APIs ───

export async function registerUser(email, password, name) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Registration failed');
  return data;
}

export async function loginUser(email, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Login failed');
  return data;
}

export async function googleAuth(idToken) {
  const res = await fetch(`${API_BASE}/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_token: idToken }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Google auth failed');
  return data;
}

export async function getCurrentUser(token) {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Not authenticated');
  return res.json();
}

export async function forgotPassword(email) {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed');
  return data;
}

export async function verifyOTP(email, otp) {
  const res = await fetch(`${API_BASE}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'OTP verification failed');
  return data;
}

export async function resetPassword(email, otp, newPassword) {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp, new_password: newPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Password reset failed');
  return data;
}

// ─── Chat APIs ───

export async function sendMessage(sessionId, message, language = 'en', goal = null, userId = null) {
  const body = { session_id: sessionId, message, language };
  if (goal) body.goal = goal;
  if (userId) body.user_id = userId;
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: authHeaders(getStoredToken()),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('Chat request failed');
  return res.json();
}

export async function clearSession(sessionId) {
  const res = await fetch(`${API_BASE}/chat/${sessionId}`, {
    method: 'DELETE',
    headers: authHeaders(getStoredToken()),
  });
  return res.json();
}

export async function getUserChatSessions(userId) {
  const res = await fetch(`${API_BASE}/chat/sessions/${userId}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('Failed to fetch chat sessions');
  return res.json();
}

export async function getChatMessages(sessionId) {
  const res = await fetch(`${API_BASE}/chat/messages/${sessionId}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('Failed to fetch messages');
  return res.json();
}

// ─── Schemes APIs ───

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

// ─── Eligibility APIs ───

export async function checkEligibility(profile) {
  const res = await fetch(`${API_BASE}/eligibility`, {
    method: 'POST',
    headers: authHeaders(getStoredToken()),
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error('Eligibility check failed');
  return res.json();
}

// ─── Dashboard APIs ───

export async function getDashboard(userId) {
  const res = await fetch(`${API_BASE}/dashboard/${userId}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('Dashboard fetch failed');
  return res.json();
}

export async function saveScheme(userId, schemeId, schemeName) {
  const res = await fetch(`${API_BASE}/dashboard/save-scheme`, {
    method: 'POST',
    headers: authHeaders(getStoredToken()),
    body: JSON.stringify({ user_id: userId, scheme_id: schemeId, scheme_name: schemeName }),
  });
  return res.json();
}

export async function removeSavedScheme(userId, schemeId) {
  const res = await fetch(`${API_BASE}/dashboard/save-scheme/${userId}/${schemeId}`, {
    method: 'DELETE',
    headers: authHeaders(getStoredToken()),
  });
  return res.json();
}

export async function getHistory(userId) {
  const res = await fetch(`${API_BASE}/dashboard/history/${userId}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('History fetch failed');
  return res.json();
}

export async function submitFeedback(userId, rating, comment = '', schemeId = null) {
  const res = await fetch(`${API_BASE}/dashboard/feedback`, {
    method: 'POST',
    headers: authHeaders(getStoredToken()),
    body: JSON.stringify({ user_id: userId, scheme_id: schemeId, rating, comment }),
  });
  return res.json();
}

export async function trackScheme(userId, schemeId, action) {
  const res = await fetch(`${API_BASE}/dashboard/track/${userId}/${schemeId}/${action}`, {
    method: 'POST',
    headers: authHeaders(getStoredToken()),
  });
  return res.json();
}

// ─── Jobs APIs ───

export async function searchJobs(query = '', skills = '', location = '', page = 1, perPage = 10) {
  const params = new URLSearchParams();
  if (query) params.append('query', query);
  if (skills) params.append('skills', skills);
  if (location) params.append('location', location);
  params.append('page', page);
  params.append('per_page', perPage);
  const res = await fetch(`${API_BASE}/jobs?${params}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('Job search failed');
  return res.json();
}

export async function getRecommendedJobs(userId) {
  const res = await fetch(`${API_BASE}/jobs/recommended/${userId}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('Failed to fetch recommended jobs');
  return res.json();
}

export async function saveJob(userId, jobId, title, company, applyLink) {
  const res = await fetch(`${API_BASE}/jobs/save`, {
    method: 'POST',
    headers: authHeaders(getStoredToken()),
    body: JSON.stringify({ user_id: userId, job_id: jobId, title, company, apply_link: applyLink }),
  });
  return res.json();
}

export async function removeSavedJob(userId, jobId) {
  const res = await fetch(`${API_BASE}/jobs/save/${userId}/${jobId}`, {
    method: 'DELETE',
    headers: authHeaders(getStoredToken()),
  });
  return res.json();
}

export async function getSavedJobs(userId) {
  const res = await fetch(`${API_BASE}/jobs/saved/${userId}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('Failed to fetch saved jobs');
  return res.json();
}

// ─── Resume APIs ───

export async function uploadResume(file, userId = '') {
  const formData = new FormData();
  formData.append('file', file);
  if (userId) formData.append('user_id', userId);

  const token = getStoredToken();
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/resume/analyze`, {
    method: 'POST',
    headers,
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Resume upload failed');
  }
  return res.json();
}

export async function getResumeResults(userId) {
  const res = await fetch(`${API_BASE}/resume/results/${userId}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('No resume analysis found');
  return res.json();
}

// ─── Career Intelligence APIs ───

export async function getCareerRecommendations(userId, skills = [], location = '', goal = '') {
  const res = await fetch(`${API_BASE}/career/recommendations`, {
    method: 'POST',
    headers: authHeaders(getStoredToken()),
    body: JSON.stringify({
      user_id: userId,
      include_jobs: true,
      include_schemes: true,
      skills,
      location: location || null,
      goal: goal || null,
    }),
  });
  if (!res.ok) throw new Error('Career recommendations failed');
  return res.json();
}

export async function getSkillGap(userId, resumeSkills = [], targetRole = '') {
  const res = await fetch(`${API_BASE}/career/skill-gap`, {
    method: 'POST',
    headers: authHeaders(getStoredToken()),
    body: JSON.stringify({
      user_id: userId,
      resume_skills: resumeSkills,
      target_role: targetRole || null,
    }),
  });
  if (!res.ok) throw new Error('Skill gap analysis failed');
  return res.json();
}

export async function getMissedOpportunities(userId) {
  const res = await fetch(`${API_BASE}/career/missed/${userId}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('Failed to fetch missed opportunities');
  return res.json();
}

// ─── Map APIs ───

export async function getMapOpportunities(categories = '', lat = null, lng = null, radius = 500, userId = '') {
  const params = new URLSearchParams();
  if (categories) params.append('categories', categories);
  if (lat != null) params.append('lat', lat);
  if (lng != null) params.append('lng', lng);
  params.append('radius', radius);
  if (userId) params.append('user_id', userId);
  const res = await fetch(`${API_BASE}/map/opportunities?${params}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('Failed to fetch map data');
  return res.json();
}

export async function getMapCategories() {
  const res = await fetch(`${API_BASE}/map/categories`);
  if (!res.ok) throw new Error('Failed to fetch categories');
  return res.json();
}

// ─── Enhanced Dashboard API ───

export async function getEnhancedDashboard(userId) {
  const res = await fetch(`${API_BASE}/dashboard/enhanced/${userId}`, {
    headers: authHeaders(getStoredToken()),
  });
  if (!res.ok) throw new Error('Enhanced dashboard fetch failed');
  return res.json();
}

