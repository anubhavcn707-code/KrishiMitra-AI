import express from 'express';
import crypto from 'crypto';
import { CropReport } from '../models/CropReport.js';
import { isDatabaseConnected } from '../config/db.js';
import { evaluateEscalation } from '../services/escalationEngine.js';
import { SYNTHETIC_OFFICER_REPORTS } from '../data/syntheticOfficerReports.js';

const router = express.Router();

function generateReportId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `KM-${year}-${suffix}`;
}

function normalizeSymptoms(symptoms) {
  if (Array.isArray(symptoms)) {
    return symptoms.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof symptoms === 'string') {
    return symptoms
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function requireDb(res) {
  if (!isDatabaseConnected()) {
    res.status(503).json({
      ok: false,
      errorCode: 'MONGODB_NOT_CONNECTED',
      message:
        'MongoDB Atlas is not connected. Configure MONGODB_URI in server/.env to save and manage live crop reports.',
    });
    return false;
  }
  return true;
}

/**
 * POST /api/reports
 * Creates a structured crop report and runs the deterministic escalation engine.
 */
router.post('/', async (req, res, next) => {
  try {
    if (!requireDb(res)) return;

    const body = req.body || {};
    const symptoms = normalizeSymptoms(body.symptoms);

    const escalation = evaluateEscalation({
      symptoms,
      affectedArea: body.affectedArea || '',
      duration: body.duration || '',
      transcript: body.rawTranscript || '',
      transcriptHistory: body.transcriptHistory || [],
    });

    const report = await CropReport.create({
      reportId: body.reportId || generateReportId(),
      crop: body.crop ? String(body.crop).trim() : null,
      sowingDate: body.sowingDate ? String(body.sowingDate).trim() : null,
      growthStage: body.growthStage ? String(body.growthStage).trim() : null,
      symptoms,
      affectedArea: body.affectedArea ? String(body.affectedArea).trim() : null,
      duration: body.duration ? String(body.duration).trim() : null,
      language: body.language || 'hi-IN',
      riskLevel: escalation.riskLevel,
      escalationRequired: escalation.escalationRequired,
      escalationReason: escalation.escalationReason,
      escalationRuleId: escalation.escalationRuleId,
      escalationGuideline: escalation.escalationGuideline,
      escalationTimestamp: escalation.escalationTimestamp
        ? new Date(escalation.escalationTimestamp)
        : null,
      confirmationStatus: body.confirmationStatus || 'CONFIRMED',
      farmerName: body.farmerName ? String(body.farmerName).trim() : 'Anonymous Farmer',
      village: body.village ? String(body.village).trim() : null,
      district: body.district ? String(body.district).trim() : null,
      state: body.state ? String(body.state).trim() : 'Odisha',
      transcriptHistory: Array.isArray(body.transcriptHistory) ? body.transcriptHistory : [],
      isSynthetic: false,
    });

    res.status(201).json({
      ok: true,
      report,
      escalation,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/reports
 * Lists reports with search and filtering by riskLevel and crop.
 */
router.get('/', async (req, res, next) => {
  try {
    const { search = '', riskLevel = 'ALL', crop = 'ALL', includeSynthetic = 'false' } = req.query;

    let dbReports = [];
    const dbConnected = isDatabaseConnected();

    if (dbConnected) {
      const query = {};
      if (riskLevel && riskLevel !== 'ALL') {
        query.riskLevel = riskLevel.toUpperCase();
      }
      if (crop && crop !== 'ALL') {
        query.crop = new RegExp(String(crop).trim(), 'i');
      }
      if (search && String(search).trim()) {
        const regex = new RegExp(String(search).trim(), 'i');
        query.$or = [
          { reportId: regex },
          { crop: regex },
          { symptoms: regex },
          { affectedArea: regex },
          { farmerName: regex },
          { escalationReason: regex },
        ];
      }
      dbReports = await CropReport.find(query).sort({ createdAt: -1 }).lean();
    }

    let combined = [...dbReports];

    if (includeSynthetic === 'true') {
      const syntheticFiltered = SYNTHETIC_OFFICER_REPORTS.filter((r) => {
        if (riskLevel && riskLevel !== 'ALL' && r.riskLevel !== riskLevel.toUpperCase()) {
          return false;
        }
        if (crop && crop !== 'ALL' && !String(r.crop || '').toLowerCase().includes(String(crop).toLowerCase())) {
          return false;
        }
        if (search && String(search).trim()) {
          const q = String(search).trim().toLowerCase();
          const haystack = [
            r.reportId,
            r.crop,
            ...(r.symptoms || []),
            r.affectedArea,
            r.farmerName,
            r.escalationReason,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });
      combined = [...dbReports, ...syntheticFiltered];
    }

    res.json({
      ok: true,
      databaseConnected: dbConnected,
      count: combined.length,
      reports: combined,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/reports/:reportId
 */
router.get('/:reportId', async (req, res, next) => {
  try {
    const { reportId } = req.params;
    const synthetic = SYNTHETIC_OFFICER_REPORTS.find((r) => r.reportId === reportId);
    if (synthetic) {
      return res.json({ ok: true, report: synthetic });
    }

    if (!requireDb(res)) return;

    const report = await CropReport.findOne({ reportId }).lean();
    if (!report) {
      return res.status(404).json({
        ok: false,
        errorCode: 'REPORT_NOT_FOUND',
        message: `Report ${reportId} not found.`,
      });
    }

    res.json({ ok: true, report });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/reports/:reportId
 * Updates report fields (e.g., voice correction or confirmation) and re-evaluates deterministic escalation.
 */
router.patch('/:reportId', async (req, res, next) => {
  try {
    if (!requireDb(res)) return;

    const { reportId } = req.params;
    const existing = await CropReport.findOne({ reportId });
    if (!existing) {
      return res.status(404).json({
        ok: false,
        errorCode: 'REPORT_NOT_FOUND',
        message: `Report ${reportId} not found.`,
      });
    }

    const updates = req.body || {};
    const updatableFields = [
      'crop',
      'sowingDate',
      'growthStage',
      'affectedArea',
      'duration',
      'language',
      'confirmationStatus',
      'farmerName',
      'village',
      'district',
      'state',
    ];

    for (const field of updatableFields) {
      if (updates[field] !== undefined) {
        existing[field] = updates[field];
      }
    }

    if (updates.symptoms !== undefined) {
      existing.symptoms = normalizeSymptoms(updates.symptoms);
    }

    if (Array.isArray(updates.transcriptHistory)) {
      existing.transcriptHistory = updates.transcriptHistory;
    }

    // Re-run deterministic escalation rules on updated data
    const escalation = evaluateEscalation({
      symptoms: existing.symptoms,
      affectedArea: existing.affectedArea,
      duration: existing.duration,
      transcriptHistory: existing.transcriptHistory,
    });

    existing.riskLevel = escalation.riskLevel;
    existing.escalationRequired = escalation.escalationRequired;
    existing.escalationReason = escalation.escalationReason;
    existing.escalationRuleId = escalation.escalationRuleId;
    existing.escalationGuideline = escalation.escalationGuideline;
    existing.escalationTimestamp = escalation.escalationTimestamp
      ? new Date(escalation.escalationTimestamp)
      : null;

    await existing.save();

    res.json({
      ok: true,
      report: existing,
      escalation,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
