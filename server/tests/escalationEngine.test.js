import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateEscalation,
  getEscalationRules,
  updateEscalationRule,
  resetEscalationRules,
} from '../src/services/escalationEngine.js';
import { sanitizeAssistantReply } from '../src/services/safetyGuardrail.js';

test('Triggers HIGH PRIORITY for yellowing spreading across entire plot (English, Hindi, Bengali)', () => {
  resetEscalationRules();

  const en = evaluateEscalation({
    symptoms: ['Yellowing spreading across the entire plot'],
    affectedArea: '3 acres',
  });
  assert.equal(en.riskLevel, 'HIGH');
  assert.equal(en.escalationRequired, true);
  assert.equal(en.escalationRuleId, 'YELLOWING_WHOLE_PLOT');
  assert.ok(en.escalationGuideline.includes('ICAR-NCIPM'));

  const hi = evaluateEscalation({
    transcript: 'Mere poore khet me dhan ke patte peele ho rahe hain',
  });
  assert.equal(hi.riskLevel, 'HIGH');
  assert.equal(hi.escalationRequired, true);
  assert.equal(hi.escalationRuleId, 'YELLOWING_WHOLE_PLOT');

  const bn = evaluateEscalation({
    transcript: 'পুরো জমিতে ধানের পাতা হলুদ হয়ে যাচ্ছে',
  });
  assert.equal(bn.riskLevel, 'HIGH');
  assert.equal(bn.escalationRequired, true);
  assert.equal(bn.escalationRuleId, 'YELLOWING_WHOLE_PLOT');
});

test('Triggers HIGH PRIORITY for sudden widespread crop wilting', () => {
  resetEscalationRules();

  const en = evaluateEscalation({
    symptoms: ['Sudden widespread crop wilting'],
  });
  assert.equal(en.riskLevel, 'HIGH');
  assert.equal(en.escalationRuleId, 'SUDDEN_WIDESPREAD_WILTING');
  assert.ok(en.escalationGuideline.includes('ICAR-IARI'));

  const hi = evaluateEscalation({
    transcript: 'Achanak puri fasal murjha rahi hai',
  });
  assert.equal(hi.riskLevel, 'HIGH');
  assert.equal(hi.escalationRuleId, 'SUDDEN_WIDESPREAD_WILTING');

  const bn = evaluateEscalation({
    transcript: 'হঠাৎ সব গাছ নেতিয়ে যাচ্ছে',
  });
  assert.equal(bn.riskLevel, 'HIGH');
  assert.equal(bn.escalationRuleId, 'SUDDEN_WIDESPREAD_WILTING');
});

test('Triggers HIGH PRIORITY for large pest swarm', () => {
  resetEscalationRules();

  const en = evaluateEscalation({
    symptoms: ['Large pest swarm on maize'],
  });
  assert.equal(en.riskLevel, 'HIGH');
  assert.equal(en.escalationRuleId, 'LARGE_PEST_SWARM');
  assert.ok(en.escalationGuideline.includes('DPPQS'));

  const hi = evaluateEscalation({
    transcript: 'Khet me tiddi dal ka bada hamla hua hai',
  });
  assert.equal(hi.riskLevel, 'HIGH');
  assert.equal(hi.escalationRuleId, 'LARGE_PEST_SWARM');

  const bn = evaluateEscalation({
    transcript: 'ক্ষেতের মধ্যে অনেক বড় পোকার ঝাঁক এসেছে',
  });
  assert.equal(bn.riskLevel, 'HIGH');
  assert.equal(bn.escalationRuleId, 'LARGE_PEST_SWARM');
});

test('Does NOT trigger escalation for localized minor symptoms', () => {
  resetEscalationRules();

  const normal = evaluateEscalation({
    symptoms: ['Yellow leaves'],
    affectedArea: '2 acres',
    duration: '3 weeks',
    transcript: 'Mere dhan ke fasal mein pichle teen hafte se patte peele ho rahe hain aur do acre area affected hai.',
  });

  assert.equal(normal.riskLevel, 'NORMAL');
  assert.equal(normal.escalationRequired, false);
  assert.equal(normal.escalationReason, null);
});

test('Configurable rules can be toggled and reset', () => {
  resetEscalationRules();
  updateEscalationRule('LARGE_PEST_SWARM', { enabled: false });

  const disabledResult = evaluateEscalation({ symptoms: ['Large pest swarm'] });
  assert.equal(disabledResult.escalationRequired, false);

  resetEscalationRules();
  const reEnabled = evaluateEscalation({ symptoms: ['Large pest swarm'] });
  assert.equal(reEnabled.escalationRequired, true);
  assert.equal(getEscalationRules().length, 3);
});

test('Safety guardrail blocks pesticide recommendations, dosages, and confirmed diagnosis', () => {
  const chem = sanitizeAssistantReply('Spray Imidacloprid 2 ml/litre on your paddy.', 'en-IN');
  assert.equal(chem.guardrailTriggered, true);
  assert.ok(!chem.text.includes('Imidacloprid'));

  const diag = sanitizeAssistantReply('This is a confirmed diagnosis of bacterial blight.', 'en-IN');
  assert.equal(diag.guardrailTriggered, true);

  const safe = sanitizeAssistantReply('I have noted 2 acres of paddy with yellow leaves. Is that correct?', 'en-IN');
  assert.equal(safe.guardrailTriggered, false);
});
