/**
 * Safety Guardrail Filter
 *
 * Ensures AI responses never contain pesticide names, chemical dosages,
 * prescriptive treatment regimens, or confirmed disease diagnoses.
 */

const FORBIDDEN_PATTERNS = [
  // Chemical / pesticide names & classes
  /\b(chlorpyrifos|imidacloprid|carbendazim|mancozeb|monocrotophos|glyphosate|paraquat|endosulfan|malathion|cypermethrin|fipronil|thiamethoxam|azoxystrobin|propiconazole|tricyclazole|hexaconazole|copper oxychloride|neem oil|bordeaux mixture|urea|dap|mop)\b/i,
  // Dosage patterns
  /\b\d+(\.\d+)?\s*(ml|l|litre|liter|g|gm|gram|kg|kilogram)\s*(\/|per)\s*(litre|liter|acre|hectare|bigha|tank|pump)\b/i,
  // Confirmed diagnosis claims
  /\b(confirmed diagnosis|definitely infected with|diagnosed with|you have bacterial blight|this is definitely)\b/i,
];

const SAFE_REPLACEMENTS = {
  'hi-IN':
    'मैं रासायनिक दवा, छिड़काव की मात्रा या पक्की बीमारी की पुष्टि नहीं कर सकता। कृपया सही जांच के लिए अपने नजदीकी कृषि अधिकारी या कृषि विज्ञान केंद्र से सलाह लें।',
  'bn-IN':
    'আমি কোনো রাসায়নিক ওষুধ, মাত্রা বা নিশ্চিত রোগ নির্ণয় দিতে পারি না। সঠিক পরীক্ষার জন্য অনুগ্রহ করে আপনার নিকটবর্তী কৃষি আধিকারিকের সাথে পরামর্শ করুন।',
  'en-IN':
    'I cannot recommend pesticides, chemical dosages, or provide a confirmed disease diagnosis. Please consult your local Agriculture Officer for field verification and guidance.',
};

export function sanitizeAssistantReply(replyText, language = 'en-IN') {
  if (!replyText || typeof replyText !== 'string') {
    return { text: '', guardrailTriggered: false };
  }

  const triggered = FORBIDDEN_PATTERNS.some((pattern) => pattern.test(replyText));
  if (!triggered) {
    return { text: replyText.trim(), guardrailTriggered: false };
  }

  const langKey = String(language || 'en-IN').startsWith('hi')
    ? 'hi-IN'
    : String(language || 'en-IN').startsWith('bn')
    ? 'bn-IN'
    : 'en-IN';

  return {
    text: SAFE_REPLACEMENTS[langKey],
    guardrailTriggered: true,
  };
}
