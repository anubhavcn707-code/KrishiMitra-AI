import express from 'express';
import multer from 'multer';
import { getServiceStatus } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import {
  transcribeAudio,
  understandFarmerInput,
  synthesizeSpeech,
} from '../services/gnaniService.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max audio clip
  },
});

router.get('/status', (req, res) => {
  const status = getServiceStatus();
  res.json({
    ok: true,
    ...status,
    databaseConnected: isDatabaseConnected(),
  });
});

/**
 * POST /api/voice/stt
 * Transcribes uploaded audio using Gnani Prisma v3.0
 */
router.post('/stt', upload.single('audio'), async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        ok: false,
        errorCode: 'MISSING_AUDIO',
        message: 'No audio file uploaded. Send multipart form-data with field "audio".',
      });
    }

    const languageCode = req.body.languageCode || 'indic-auto';
    const outputStyle = req.body.outputStyle || 'codemix';

    const result = await transcribeAudio({
      buffer: req.file.buffer,
      filename: req.file.originalname || 'recording.wav',
      mimeType: req.file.mimetype || 'audio/wav',
      languageCode,
      outputStyle,
    });

    res.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/voice/understand
 * Understands farmer transcript with Gnani Evon v3.5 and evaluates deterministic escalation rules
 */
router.post('/understand', async (req, res, next) => {
  try {
    const { transcript, currentDraft, conversationHistory, preferredLanguage } = req.body || {};

    if (!transcript || !String(transcript).trim()) {
      return res.status(400).json({
        ok: false,
        errorCode: 'MISSING_TRANSCRIPT',
        message: 'Transcript text is required.',
      });
    }

    const result = await understandFarmerInput({
      transcript,
      currentDraft: currentDraft || {},
      conversationHistory: conversationHistory || [],
      preferredLanguage: preferredLanguage || 'indic-auto',
    });

    res.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/voice/process
 * End-to-end voice turn: Audio -> Prisma v3.0 STT -> Evon v3.5 + Escalation Engine
 */
router.post('/process', upload.single('audio'), async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        ok: false,
        errorCode: 'MISSING_AUDIO',
        message: 'No audio file uploaded.',
      });
    }

    const languageCode = req.body.languageCode || 'indic-auto';
    const currentDraft = req.body.currentDraft ? JSON.parse(req.body.currentDraft) : {};
    const conversationHistory = req.body.conversationHistory
      ? JSON.parse(req.body.conversationHistory)
      : [];

    const sttResult = await transcribeAudio({
      buffer: req.file.buffer,
      filename: req.file.originalname || 'recording.wav',
      mimeType: req.file.mimetype || 'audio/wav',
      languageCode,
      outputStyle: 'codemix',
    });

    if (!sttResult.transcript) {
      return res.status(422).json({
        ok: false,
        errorCode: 'EMPTY_TRANSCRIPT',
        message: 'Could not detect clear speech in the recording. Please try speaking closer to the microphone.',
      });
    }

    const understanding = await understandFarmerInput({
      transcript: sttResult.transcript,
      currentDraft,
      conversationHistory,
      preferredLanguage: languageCode === 'indic-auto' ? sttResult.detectedLanguageCode : languageCode,
    });

    res.json({
      ok: true,
      stt: sttResult,
      ...understanding,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/voice/tts
 * Synthesizes speech using Gnani Timbre v3.0 and streams audio bytes
 */
router.post('/tts', async (req, res, next) => {
  try {
    const { text, language = 'hi-IN', voice = 'Shivani', container = 'wav' } = req.body || {};

    if (!text || !String(text).trim()) {
      return res.status(400).json({
        ok: false,
        errorCode: 'MISSING_TEXT',
        message: 'Text is required for speech synthesis.',
      });
    }

    const tts = await synthesizeSpeech({ text, language, voice, container });
    res.setHeader('Content-Type', tts.contentType);
    res.setHeader('X-Gnani-Model', tts.model);
    res.send(tts.buffer);
  } catch (err) {
    next(err);
  }
});

export default router;
