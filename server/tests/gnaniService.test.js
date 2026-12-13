import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { env } from '../src/config/env.js';
import {
  computeMissingFields,
  transcribeAudio,
  understandFarmerInput,
  synthesizeSpeech,
  GnaniConfigError,
} from '../src/services/gnaniService.js';

test('computeMissingFields highlights unprovided fields without inventing values', () => {
  const missing = computeMissingFields({
    crop: 'Paddy',
    symptoms: ['Yellow leaves'],
    affectedArea: '2 acres',
    duration: '3 weeks',
    sowingDate: null,
    growthStage: null,
  });

  assert.deepEqual(missing, ['sowingDate', 'growthStage']);
});

test('Gnani functions throw GnaniConfigError when GNANI_API_KEY is missing', async () => {
  const orig = env.gnaniApiKey;
  env.gnaniApiKey = '';
  try {
    await assert.rejects(
      () => transcribeAudio({ buffer: Buffer.from('RIFF'), filename: 'test.wav' }),
      GnaniConfigError
    );
    await assert.rejects(
      () => understandFarmerInput({ transcript: 'Hello' }),
      GnaniConfigError
    );
    await assert.rejects(
      () => synthesizeSpeech({ text: 'Namaste' }),
      GnaniConfigError
    );
  } finally {
    env.gnaniApiKey = orig;
  }
});

test('Voice correction preserves all existing fields while updating corrected field', async () => {
  const origKey = env.gnaniApiKey;
  env.gnaniApiKey = 'test-gnani-key';

  const fetchMock = mock.method(globalThis, 'fetch', async () => {
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                extracted: {
                  crop: null,
                  sowingDate: null,
                  growthStage: null,
                  symptoms: [],
                  affectedArea: '5 acres',
                  duration: null,
                  language: 'en-IN',
                },
                correctionApplied: {
                  field: 'affectedArea',
                  previousValue: '2 acres',
                  newValue: '5 acres',
                },
                farmerConfirmed: false,
                assistantReply:
                  'I have updated your affected area to 5 acres while keeping Paddy, yellow leaves, and 3 weeks duration. Is this report correct?',
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  });

  try {
    const result = await understandFarmerInput({
      transcript: 'No, five acres.',
      currentDraft: {
        crop: 'Paddy',
        symptoms: ['Yellow leaves'],
        affectedArea: '2 acres',
        duration: '3 weeks',
        language: 'en-IN',
      },
      preferredLanguage: 'en-IN',
    });

    assert.equal(result.report.crop, 'Paddy');
    assert.deepEqual(result.report.symptoms, ['Yellow leaves']);
    assert.equal(result.report.duration, '3 weeks');
    assert.equal(result.report.affectedArea, '5 acres');
    assert.equal(result.correctionApplied.newValue, '5 acres');
    assert.equal(fetchMock.mock.callCount(), 1);
  } finally {
    fetchMock.mock.restore();
    env.gnaniApiKey = origKey;
  }
});
