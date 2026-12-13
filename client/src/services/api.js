const PRODUCTION_BACKEND_ORIGIN = 'https://krishimitra-ai-9579.onrender.com';

function resolveApiBase() {
  const configured = (import.meta.env.VITE_API_URL || '').trim();
  if (configured) {
    const cleaned = configured.replace(/\/+$/, '');
    return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  }
  if (import.meta.env.PROD) {
    return `${PRODUCTION_BACKEND_ORIGIN}/api`;
  }
  return '/api';
}

function resolveWsBase(apiBase) {
  if (/^https?:\/\//i.test(apiBase)) {
    return apiBase.replace(/\/api$/i, '').replace(/^http/i, 'ws');
  }
  if (typeof window !== 'undefined') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}`;
  }
  return '';
}

export const API_BASE = resolveApiBase();
export const WS_BASE = resolveWsBase(API_BASE);

async function handleJsonResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.statusCode = res.status;
    err.errorCode = data.errorCode || 'API_ERROR';
    err.details = data.details;
    throw err;
  }
  return data;
}

export async function fetchServiceStatus() {
  const res = await fetch(`${API_BASE}/voice/status`);
  return handleJsonResponse(res);
}

export async function processVoiceAudio({
  audioBlob,
  languageCode = 'indic-auto',
  currentDraft = {},
  conversationHistory = [],
}) {
  const form = new FormData();
  const filename = audioBlob instanceof File && audioBlob.name ? audioBlob.name : 'farmer-speech.wav';
  form.append('audio', audioBlob, filename);
  form.append('languageCode', languageCode);
  form.append('currentDraft', JSON.stringify(currentDraft));
  form.append('conversationHistory', JSON.stringify(conversationHistory));

  const res = await fetch(`${API_BASE}/voice/process`, {
    method: 'POST',
    body: form,
  });
  return handleJsonResponse(res);
}

export async function understandTextTurn({
  transcript,
  currentDraft = {},
  conversationHistory = [],
  preferredLanguage = 'indic-auto',
}) {
  const res = await fetch(`${API_BASE}/voice/understand`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      transcript,
      currentDraft,
      conversationHistory,
      preferredLanguage,
    }),
  });
  return handleJsonResponse(res);
}

export async function synthesizeTtsAudio({ text, language = 'hi-IN', voice = 'Shivani' }) {
  const res = await fetch(`${API_BASE}/voice/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language, voice, container: 'wav' }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.message || `TTS synthesis failed (${res.status})`);
    err.errorCode = data.errorCode || 'TTS_ERROR';
    throw err;
  }

  return res.blob();
}

export async function createCropReport(payload) {
  const res = await fetch(`${API_BASE}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJsonResponse(res);
}

export async function fetchReports({ search = '', riskLevel = 'ALL', crop = 'ALL', includeSynthetic = false } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (riskLevel) params.set('riskLevel', riskLevel);
  if (crop) params.set('crop', crop);
  params.set('includeSynthetic', String(includeSynthetic));

  const res = await fetch(`${API_BASE}/reports?${params.toString()}`);
  return handleJsonResponse(res);
}

export async function updateCropReport(reportId, updates) {
  const res = await fetch(`${API_BASE}/reports/${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  return handleJsonResponse(res);
}

export async function fetchDashboardStats() {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  return handleJsonResponse(res);
}

export async function fetchEscalationRules() {
  const res = await fetch(`${API_BASE}/dashboard/escalation-rules`);
  return handleJsonResponse(res);
}

export async function updateEscalationRule(ruleId, updates) {
  const res = await fetch(`${API_BASE}/dashboard/escalation-rules/${encodeURIComponent(ruleId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  return handleJsonResponse(res);
}

export async function resetEscalationRules() {
  const res = await fetch(`${API_BASE}/dashboard/escalation-rules/reset`, {
    method: 'POST',
  });
  return handleJsonResponse(res);
}

export async function evaluateEscalationPreview(payload) {
  const res = await fetch(`${API_BASE}/dashboard/escalation-evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJsonResponse(res);
}
