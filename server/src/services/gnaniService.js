import { env } from '../config/env.js';
import { evaluateEscalation, getEmergencyOfficerInstruction } from './escalationEngine.js';
import { sanitizeAssistantReply } from './safetyGuardrail.js';

export class GnaniConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'GnaniConfigError';
    this.statusCode = 503;
    this.errorCode = 'GNANI_NOT_CONFIGURED';
  }
}

export class GnaniUpstreamError extends Error {
  constructor(message, statusCode = 502, details = null) {
    super(message);
    this.name = 'GnaniUpstreamError';
    this.statusCode = statusCode;
    this.errorCode = 'GNANI_UPSTREAM_ERROR';
    this.details = details;
  }
}

function assertGnaniConfigured() {
  if (!env.gnaniApiKey || env.gnaniApiKey === 'your_gnani_vachana_api_key_here') {
    throw new GnaniConfigError(
      'GNANI_API_KEY is not configured in server/.env. Add a valid Gnani Vachana API key to enable Prisma STT, Evon LLM, and Timbre TTS.'
    );
  }
}

const REPORT_TRACKED_FIELDS = [
  'crop',
  'sowingDate',
  'growthStage',
  'symptoms',
  'affectedArea',
  'duration',
];

export function computeMissingFields(report = {}) {
  const missing = [];
  for (const field of REPORT_TRACKED_FIELDS) {
    const val = report[field];
    if (field === 'symptoms') {
      if (!Array.isArray(val) || val.length === 0) missing.push(field);
    } else if (!val || String(val).trim() === '') {
      missing.push(field);
    }
  }
  return missing;
}

/**
 * Normalize language code to Gnani-supported BCP-47 locale.
 */
export function normalizeLanguageCode(lang) {
  const raw = String(lang || '').toLowerCase().trim();
  if (raw === 'indic-auto' || raw === 'auto') return 'indic-auto';
  if (raw.startsWith('hi')) return 'hi-IN';
  if (raw.startsWith('bn')) return 'bn-IN';
  if (raw.startsWith('en')) return 'en-IN';
  return 'indic-auto';
}

/**
 * 1. Gnani Prisma v3.0 — Speech-to-Text
 * POST https://api.vachana.ai/stt/v3
 */
export async function transcribeAudio({
  buffer,
  filename = 'recording.wav',
  mimeType = 'audio/wav',
  languageCode = 'indic-auto',
  outputStyle = 'codemix',
}) {
  assertGnaniConfigured();

  const form = new FormData();
  const blob = new Blob([buffer], { type: mimeType || 'audio/wav' });
  form.append('audio_file', blob, filename);
  form.append('model', 'prisma-v3.0');
  form.append('language_code', normalizeLanguageCode(languageCode));
  if (outputStyle) {
    form.append('output_style', outputStyle);
  }

  const response = await fetch(`${env.gnaniBaseUrl}/stt/v3`, {
    method: 'POST',
    headers: {
      'X-API-Key-ID': env.gnaniApiKey,
    },
    body: form,
  });

  const rawText = await response.text();
  let data = null;
  try {
    data = JSON.parse(rawText);
  } catch {
    data = { raw: rawText };
  }

  if (!response.ok) {
    throw new GnaniUpstreamError(
      data?.message || data?.detail || `Gnani Prisma STT request failed with status ${response.status}`,
      response.status >= 400 && response.status < 500 ? response.status : 502,
      data
    );
  }

  return {
    requestId: data.request_id || null,
    transcript: (data.transcript || data.text || '').trim(),
    detectedLanguageCode: data.detected_language_code || languageCode,
    status: data.status || 'success',
    model: 'prisma-v3.0',
  };
}

function buildEvonSystemPrompt(preferredLanguage) {
  return `You are KrishiMitra AI, a calm, respectful agricultural voice assistant helping Indian farmers report crop problems in Hindi, Bengali, English, or Hindi/Bengali-English code-mixing.

STRICT RULES:
1. Extract ONLY facts explicitly stated by the farmer. NEVER invent, guess, or hallucinate missing values (keep unstated fields as null, or [] for symptoms).
2. Preserve ALL previously collected fields from currentDraft unless the farmer explicitly corrects a field.
3. VOICE CORRECTIONS: If the farmer corrects an existing field (for example: "No, five acres", "Nahi, do nahi paanch acre", "Na, dhan noy gom", "Actually it started 2 weeks ago"), update ONLY that corrected field while keeping every other field intact. Set "correctionApplied" to { "field": "<fieldName>", "previousValue": "<old>", "newValue": "<new>" } and read back the updated report clearly before asking to confirm.
4. SAFETY PROHIBITIONS:
   - NEVER suggest or name any pesticides, fungicides, insecticides, fertilizers, or chemical doses.
   - NEVER provide medical/chemical treatment advice.
   - NEVER claim a confirmed disease diagnosis (do not say "your crop definitely has X disease").
5. CONVERSATIONAL FLOW:
   - Respond in the farmer's language (${preferredLanguage === 'indic-auto' ? 'match the language of the farmer input: Hindi, Bengali, or English' : preferredLanguage}).
   - Keep "assistantReply" concise, warm, and natural for voice playback (2-4 short sentences max).
   - Prioritize collecting: crop, symptoms, affectedArea, duration (and optionally sowingDate, growthStage if offered or asked gently once core fields are present).
   - If core fields (crop, symptoms, affectedArea, duration) are still missing, ask ONE short follow-up question for the next missing field.
   - When core fields are present or after a correction, read back the structured summary clearly and ask the farmer to confirm ("Is this correct? Should I submit your report?").
   - If the farmer explicitly confirms ("yes", "haan", "submit", "theek hai", "thik ache", "confirm"), set "farmerConfirmed": true.

Return ONLY valid JSON matching this exact schema:
{
  "extracted": {
    "crop": string | null,
    "sowingDate": string | null,
    "growthStage": string | null,
    "symptoms": string[],
    "affectedArea": string | null,
    "duration": string | null,
    "language": "hi-IN" | "bn-IN" | "en-IN"
  },
  "correctionApplied": {
    "field": string,
    "previousValue": string | null,
    "newValue": string
  } | null,
  "farmerConfirmed": boolean,
  "assistantReply": string
}`;
}

function safeParseJsonObject(text) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

function mergeReportDraft(currentDraft = {}, extracted = {}, correctionApplied = null) {
  const merged = {
    crop: currentDraft.crop ?? null,
    sowingDate: currentDraft.sowingDate ?? null,
    growthStage: currentDraft.growthStage ?? null,
    symptoms: Array.isArray(currentDraft.symptoms) ? [...currentDraft.symptoms] : [],
    affectedArea: currentDraft.affectedArea ?? null,
    duration: currentDraft.duration ?? null,
    language: currentDraft.language || 'hi-IN',
  };

  const scalarFields = ['crop', 'sowingDate', 'growthStage', 'affectedArea', 'duration'];
  for (const field of scalarFields) {
    const incoming = extracted?.[field];
    if (incoming !== undefined && incoming !== null && String(incoming).trim() !== '') {
      // Update if field was empty OR if LLM explicitly applied a correction or provided updated value
      merged[field] = String(incoming).trim();
    }
  }

  if (Array.isArray(extracted?.symptoms) && extracted.symptoms.length > 0) {
    const cleanedIncoming = extracted.symptoms
      .map((s) => String(s).trim())
      .filter(Boolean);

    if (correctionApplied?.field === 'symptoms') {
      merged.symptoms = cleanedIncoming;
    } else {
      const existingLower = new Set(merged.symptoms.map((s) => s.toLowerCase()));
      for (const sym of cleanedIncoming) {
        if (!existingLower.has(sym.toLowerCase())) {
          merged.symptoms.push(sym);
          existingLower.add(sym.toLowerCase());
        }
      }
    }
  }

  if (extracted?.language && ['hi-IN', 'bn-IN', 'en-IN'].includes(extracted.language)) {
    merged.language = extracted.language;
  }

  return merged;
}

/**
 * 2. Gnani Evon v3.5 — Conversational Understanding & Structured Extraction
 * POST https://api.vachana.ai/v1/chat/completions
 */
export async function understandFarmerInput({
  transcript,
  currentDraft = {},
  conversationHistory = [],
  preferredLanguage = 'indic-auto',
}) {
  assertGnaniConfigured();

  if (!transcript || !String(transcript).trim()) {
    throw new GnaniUpstreamError('Transcript text is empty. Please speak clearly and try again.', 400);
  }

  const recentHistory = Array.isArray(conversationHistory)
    ? conversationHistory.slice(-8).map((entry) => ({
        role: entry.speaker === 'assistant' ? 'assistant' : 'user',
        content: String(entry.text || ''),
      }))
    : [];

  const userPayload = JSON.stringify({
    farmerSpeech: String(transcript).trim(),
    currentDraft: {
      crop: currentDraft.crop ?? null,
      sowingDate: currentDraft.sowingDate ?? null,
      growthStage: currentDraft.growthStage ?? null,
      symptoms: Array.isArray(currentDraft.symptoms) ? currentDraft.symptoms : [],
      affectedArea: currentDraft.affectedArea ?? null,
      duration: currentDraft.duration ?? null,
      language: currentDraft.language || null,
    },
    preferredLanguage,
  });

  const messages = [
    { role: 'system', content: buildEvonSystemPrompt(preferredLanguage) },
    ...recentHistory,
    { role: 'user', content: userPayload },
  ];

  const response = await fetch(`${env.gnaniBaseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key-ID': env.gnaniApiKey,
      Authorization: `Bearer ${env.gnaniApiKey}`,
    },
    body: JSON.stringify({
      model: 'evon-v3.5',
      messages,
      temperature: 0.2,
      reasoning_effort: 'none',
      response_format: { type: 'json_object' },
    }),
  });

  const rawText = await response.text();
  let data = null;
  try {
    data = JSON.parse(rawText);
  } catch {
    data = { raw: rawText };
  }

  if (!response.ok) {
    throw new GnaniUpstreamError(
      data?.error?.message || data?.message || `Gnani Evon LLM request failed with status ${response.status}`,
      response.status >= 400 && response.status < 500 ? response.status : 502,
      data
    );
  }

  const content = data?.choices?.[0]?.message?.content || '';
  const parsed = safeParseJsonObject(content);
  if (!parsed || !parsed.extracted) {
    throw new GnaniUpstreamError('Gnani Evon v3.5 returned an unexpected response format.', 502, {
      content,
    });
  }

  const updatedReport = mergeReportDraft(currentDraft, parsed.extracted, parsed.correctionApplied);
  const missingFields = computeMissingFields(updatedReport);

  // Run deterministic emergency escalation engine (NEVER rely on LLM for escalation!)
  const escalation = evaluateEscalation({
    symptoms: updatedReport.symptoms,
    affectedArea: updatedReport.affectedArea,
    duration: updatedReport.duration,
    transcript,
    transcriptHistory: conversationHistory,
  });

  const effectiveLang =
    updatedReport.language ||
    (preferredLanguage !== 'indic-auto' ? normalizeLanguageCode(preferredLanguage) : 'en-IN');

  const safeReply = sanitizeAssistantReply(parsed.assistantReply, effectiveLang);
  let finalReply = safeReply.text;

  if (escalation.escalationRequired) {
    const emergencyAlert = getEmergencyOfficerInstruction(effectiveLang);
    if (!finalReply.toLowerCase().includes('agriculture officer') && !finalReply.includes('कृषि अधिकारी') && !finalReply.includes('কৃষি আধিকারিক')) {
      finalReply = `${emergencyAlert} ${finalReply}`.trim();
    }
  }

  return {
    model: 'evon-v3.5',
    report: {
      ...updatedReport,
      riskLevel: escalation.riskLevel,
      escalationRequired: escalation.escalationRequired,
      escalationReason: escalation.escalationReason,
      escalationRuleId: escalation.escalationRuleId,
      escalationGuideline: escalation.escalationGuideline,
      escalationTimestamp: escalation.escalationTimestamp,
      confirmationStatus: parsed.farmerConfirmed ? 'CONFIRMED' : 'AWAITING_CONFIRMATION',
    },
    missingFields,
    correctionApplied: parsed.correctionApplied || null,
    farmerConfirmed: Boolean(parsed.farmerConfirmed),
    assistantReply: finalReply,
    guardrailTriggered: safeReply.guardrailTriggered,
    escalation,
  };
}

/**
 * 3. Gnani Timbre v3.0 — Text-to-Speech
 * POST https://api.vachana.ai/api/v1/tts/inference
 */
export async function synthesizeSpeech({
  text,
  language = 'hi-IN',
  voice = 'Shivani',
  container = 'wav',
}) {
  assertGnaniConfigured();

  if (!text || !String(text).trim()) {
    throw new GnaniUpstreamError('Text for speech synthesis cannot be empty.', 400);
  }

  const targetLang = normalizeLanguageCode(language);
  const payload = {
    text: String(text).trim(),
    voice: voice || 'Shivani',
    model: 'timbre-v3.0',
    language: targetLang === 'indic-auto' ? 'auto' : targetLang,
    audio_config: {
      sample_rate: 24000,
      encoding: container === 'mp3' ? 'mp3' : 'linear_pcm',
      container: container === 'mp3' ? 'mp3' : 'wav',
    },
  };

  const response = await fetch(`${env.gnaniBaseUrl}/api/v1/tts/inference`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key-ID': env.gnaniApiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    let errJson = null;
    try {
      errJson = JSON.parse(errText);
    } catch {
      errJson = { raw: errText };
    }
    throw new GnaniUpstreamError(
      errJson?.message || errJson?.detail || `Gnani Timbre TTS request failed with status ${response.status}`,
      response.status >= 400 && response.status < 500 ? response.status : 502,
      errJson
    );
  }

  const arrayBuffer = await response.arrayBuffer();
  const contentType =
    response.headers.get('content-type') || (container === 'mp3' ? 'audio/mpeg' : 'audio/wav');

  return {
    buffer: Buffer.from(arrayBuffer),
    contentType,
    model: 'timbre-v3.0',
  };
}
