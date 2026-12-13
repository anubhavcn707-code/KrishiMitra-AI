/**
 * Deterministic Rule-Based Emergency Escalation Engine
 *
 * Evaluates farmer crop-health observations against configurable, deterministic rules
 * grounded in public Indian & international agricultural extension guidelines.
 * Never depends on LLM judgment for final escalation decisions.
 */

const DEFAULT_ESCALATION_RULES = [
  {
    id: 'YELLOWING_WHOLE_PLOT',
    name: 'Yellowing spreading across the entire plot',
    enabled: true,
    priority: 'HIGH',
    guidelineCitation:
      'ICAR-NCIPM Integrated Pest Management Guidelines & IRRI Rice Knowledge Bank — Rapid, field-wide chlorosis/yellowing across an entire plot requires prompt field inspection by a qualified Agriculture Extension Officer to rule out systemic viral vectors or acute soil stress.',
    reasonTemplate:
      'Rapid yellowing reported spreading across the entire crop plot.',
    // Primary symptom + scope combinations or explicit whole-plot yellowing phrases
    symptomKeywords: [
      'yellow',
      'yellowing',
      'chlorosis',
      'peela',
      'peele',
      'peeli',
      'pila',
      'pile',
      'पीला',
      'पीले',
      'पीली',
      'halud',
      'holud',
      'হলুদ',
    ],
    spreadKeywords: [
      'entire plot',
      'whole plot',
      'entire field',
      'whole field',
      'entire farm',
      'whole farm',
      'all plants',
      'everywhere',
      'spreading across',
      'spread across',
      'pura khet',
      'poore khet',
      'pure khet',
      'sara khet',
      'saare khet',
      'sab paudhe',
      'sab fasal',
      'पूरे खेत',
      'पूरा खेत',
      'सारा खेत',
      'सभी पौधे',
      'पूरी फसल',
      'puro jomi',
      'puro khet',
      'sob gach',
      'sob chash',
      'পুরো জমি',
      'পুরো ক্ষেত',
      'সব গাছ',
      'সারা ক্ষেত',
      'ছড়িয়ে পড়ছে',
    ],
    directPhrases: [
      'yellowing spreading across the entire plot',
      'yellowing across entire plot',
      'whole field turning yellow',
      'entire plot is yellow',
      'pura khet peela',
      'poore khet me peela',
      'पूरे खेत में पीलापन',
      'পুরো জমিতে হলুদ',
    ],
  },
  {
    id: 'SUDDEN_WIDESPREAD_WILTING',
    name: 'Sudden widespread crop wilting',
    enabled: true,
    priority: 'HIGH',
    guidelineCitation:
      'ICAR-IARI Crop Health Advisory & FAO Plant Production and Protection Guidelines — Sudden, widespread wilting across standing crops warrants immediate Agriculture Officer inspection to assess vascular wilt, root damage, or acute abiotic stress.',
    reasonTemplate:
      'Sudden and widespread crop wilting detected across the field.',
    symptomKeywords: [
      'wilt',
      'wilting',
      'droop',
      'drooping',
      'drying up',
      'collapsing',
      'murjha',
      'murjhana',
      'murjhaana',
      'murcha',
      'sukha',
      'sukh raha',
      'sookh',
      'मुरझा',
      'मुरझाना',
      'सूख',
      'सूखना',
      'netiye',
      'jhimiye',
      'shukiye',
      'নেতিয়ে',
      'ঝিমিয়ে',
      'শুকিয়ে',
      'মরে যাচ্ছে',
    ],
    spreadKeywords: [
      'sudden',
      'suddenly',
      'widespread',
      'overnight',
      'rapidly',
      'entire',
      'whole',
      'large area',
      'achanak',
      'tezi se',
      'ekdam se',
      'pura',
      'poore',
      'bahut jyada',
      'अचानक',
      'तेजी से',
      'एकदम',
      'पूरे',
      'बड़े हिस्से',
      'hothat',
      'hathat',
      'druto',
      'bistrito',
      'হঠাৎ',
      'দ্রুত',
      'ব্যাপক',
      'পুরো',
    ],
    directPhrases: [
      'sudden widespread crop wilting',
      'sudden wilting',
      'widespread wilting',
      'crops suddenly wilting',
      'achanak fasal murjha',
      'अचानक पूरी फसल मुरझा',
      'হঠাৎ সব গাছ নেতিয়ে',
    ],
  },
  {
    id: 'LARGE_PEST_SWARM',
    name: 'Large pest swarm',
    enabled: true,
    priority: 'HIGH',
    guidelineCitation:
      'Directorate of Plant Protection, Quarantine & Storage (DPPQS, Govt. of India) & FAO Pest Outbreak Surveillance Protocol — Large pest swarms or sudden insect outbreaks exceed field-level control and must be reported immediately to the local Agriculture Officer.',
    reasonTemplate:
      'Large pest swarm or acute insect outbreak reported on crops.',
    symptomKeywords: [
      'pest',
      'locust',
      'swarm',
      'hopper',
      'caterpillar',
      'armyworm',
      'beetle',
      'insect',
      'bug',
      'keeda',
      'keede',
      'kide',
      'tiddi',
      'tiddi dal',
      'illi',
      'सुंडी',
      'टिड्डी',
      'कीड़े',
      'कीट',
      'poka',
      'pangapal',
      'ledapoka',
      'পোকা',
      'পঙ্গপাল',
      'লেদা পোকা',
    ],
    spreadKeywords: [
      'swarm',
      'swarms',
      'outbreak',
      'infestation',
      'huge',
      'large',
      'massive',
      'thousands',
      'lakhs',
      'crores',
      'cloud',
      'jhund',
      'bheed',
      'bahut sare',
      'bada hamla',
      'झुंड',
      'दल',
      'बहुत सारे',
      'हमला',
      'प्रकोप',
      'jhak',
      'jhank',
      'onek',
      'bapok',
      'ঝাঁক',
      'আক্রমণ',
      'ব্যাপক',
    ],
    directPhrases: [
      'large pest swarm',
      'pest swarm',
      'locust swarm',
      'tiddi dal',
      'टिड्डी दल',
      'कीड़ों का झुंड',
      'পোকার ঝাঁক',
      'পঙ্গপাল',
    ],
  },
];

// Clone rules in memory so Settings can toggle/customize them safely during runtime
let activeRules = structuredClone(DEFAULT_ESCALATION_RULES);

export function getEscalationRules() {
  return structuredClone(activeRules);
}

export function resetEscalationRules() {
  activeRules = structuredClone(DEFAULT_ESCALATION_RULES);
  return getEscalationRules();
}

export function updateEscalationRule(ruleId, updates = {}) {
  const idx = activeRules.findIndex((r) => r.id === ruleId);
  if (idx === -1) {
    return null;
  }
  const current = activeRules[idx];
  activeRules[idx] = {
    ...current,
    enabled: typeof updates.enabled === 'boolean' ? updates.enabled : current.enabled,
    symptomKeywords: Array.isArray(updates.symptomKeywords)
      ? updates.symptomKeywords.map((k) => String(k).trim()).filter(Boolean)
      : current.symptomKeywords,
    spreadKeywords: Array.isArray(updates.spreadKeywords)
      ? updates.spreadKeywords.map((k) => String(k).trim()).filter(Boolean)
      : current.spreadKeywords,
    directPhrases: Array.isArray(updates.directPhrases)
      ? updates.directPhrases.map((k) => String(k).trim()).filter(Boolean)
      : current.directPhrases,
  };
  return structuredClone(activeRules[idx]);
}

function normalizeText(input) {
  if (!input) return '';
  return String(input).toLowerCase().replace(/\s+/g, ' ').trim();
}

function matchesAnyKeyword(haystack, keywords) {
  return keywords.some((kw) => {
    const normalizedKw = normalizeText(kw);
    return normalizedKw.length > 0 && haystack.includes(normalizedKw);
  });
}

/**
 * Deterministically evaluates a crop report and optional raw transcript text.
 *
 * @param {Object} params
 * @param {string[]} [params.symptoms]
 * @param {string|null} [params.affectedArea]
 * @param {string|null} [params.duration]
 * @param {string|null} [params.transcript]
 * @param {string[]} [params.transcriptHistory]
 * @returns {{
 *   riskLevel: 'NORMAL' | 'HIGH',
 *   escalationRequired: boolean,
 *   escalationReason: string | null,
 *   escalationRuleId: string | null,
 *   escalationGuideline: string | null,
 *   escalationTimestamp: string | null,
 *   matchedTriggers: Array<{ id: string, name: string, guidelineCitation: string, reason: string }>
 * }}
 */
export function evaluateEscalation({
  symptoms = [],
  affectedArea = '',
  duration = '',
  transcript = '',
  transcriptHistory = [],
} = {}) {
  const symptomStr = Array.isArray(symptoms) ? symptoms.join(' ') : String(symptoms || '');
  const historyStr = Array.isArray(transcriptHistory)
    ? transcriptHistory.map((item) => (typeof item === 'string' ? item : item?.text || '')).join(' ')
    : '';

  const combinedText = normalizeText(
    [symptomStr, affectedArea, duration, transcript, historyStr].filter(Boolean).join(' ')
  );

  if (!combinedText) {
    return {
      riskLevel: 'NORMAL',
      escalationRequired: false,
      escalationReason: null,
      escalationRuleId: null,
      escalationGuideline: null,
      escalationTimestamp: null,
      matchedTriggers: [],
    };
  }

  const matchedTriggers = [];

  for (const rule of activeRules) {
    if (!rule.enabled) continue;

    const hitDirect = matchesAnyKeyword(combinedText, rule.directPhrases);
    const hitSymptom = matchesAnyKeyword(combinedText, rule.symptomKeywords);
    const hitSpread = matchesAnyKeyword(combinedText, rule.spreadKeywords);

    if (hitDirect || (hitSymptom && hitSpread)) {
      matchedTriggers.push({
        id: rule.id,
        name: rule.name,
        guidelineCitation: rule.guidelineCitation,
        reason: rule.reasonTemplate,
      });
    }
  }

  if (matchedTriggers.length === 0) {
    return {
      riskLevel: 'NORMAL',
      escalationRequired: false,
      escalationReason: null,
      escalationRuleId: null,
      escalationGuideline: null,
      escalationTimestamp: null,
      matchedTriggers: [],
    };
  }

  const primary = matchedTriggers[0];
  const combinedReason = matchedTriggers.map((t) => t.reason).join(' ');
  const combinedGuideline = matchedTriggers.map((t) => t.guidelineCitation).join(' | ');

  return {
    riskLevel: 'HIGH',
    escalationRequired: true,
    escalationReason: combinedReason,
    escalationRuleId: primary.id,
    escalationGuideline: combinedGuideline,
    escalationTimestamp: new Date().toISOString(),
    matchedTriggers,
  };
}

export function getEmergencyOfficerInstruction(language = 'en-IN') {
  const lang = String(language || 'en-IN').toLowerCase();
  if (lang.startsWith('hi')) {
    return 'चेतावनी: आपकी फसल में गंभीर लक्षण पाए गए हैं। कृपया तुरंत अपने नजदीकी कृषि अधिकारी (Agriculture Officer) से संपर्क करें।';
  }
  if (lang.startsWith('bn')) {
    return 'সতর্কবার্তা: আপনার ফসলে গুরুতর লক্ষণ ধরা পড়েছে। অনুগ্রহ করে অবিলম্বে আপনার নিকটবর্তী কৃষি আধিকারিকের (Agriculture Officer) সাথে যোগাযোগ করুন।';
  }
  return 'URGENT WARNING: High-priority crop symptoms detected. Please contact your local Agriculture Officer immediately for field inspection.';
}
