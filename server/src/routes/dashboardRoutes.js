import express from 'express';
import { CropReport } from '../models/CropReport.js';
import { isDatabaseConnected } from '../config/db.js';
import { SYNTHETIC_OFFICER_REPORTS } from '../data/syntheticOfficerReports.js';
import {
  getEscalationRules,
  updateEscalationRule,
  resetEscalationRules,
  evaluateEscalation,
} from '../services/escalationEngine.js';

const router = express.Router();

/**
 * GET /api/dashboard/stats
 * Returns farmer dashboard stats & clearly separated synthetic officer demo metrics.
 */
router.get('/stats', async (req, res, next) => {
  try {
    const dbConnected = isDatabaseConnected();
    let farmerReports = [];

    if (dbConnected) {
      farmerReports = await CropReport.find({}).sort({ createdAt: -1 }).lean();
    }

    const totalReports = farmerReports.length;
    const highPriorityReports = farmerReports.filter((r) => r.riskLevel === 'HIGH').length;
    const normalReports = totalReports - highPriorityReports;
    const recentReports = farmerReports.slice(0, 5);

    const officerFeed = [...farmerReports, ...SYNTHETIC_OFFICER_REPORTS].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    const officerStats = {
      totalInFeed: officerFeed.length,
      highPriorityCount: officerFeed.filter((r) => r.riskLevel === 'HIGH').length,
      normalCount: officerFeed.filter((r) => r.riskLevel === 'NORMAL').length,
      syntheticCount: SYNTHETIC_OFFICER_REPORTS.length,
      liveSubmittedCount: farmerReports.length,
    };

    res.json({
      ok: true,
      databaseConnected: dbConnected,
      farmerStats: {
        totalReports,
        normalReports,
        highPriorityReports,
        recentReports,
      },
      officerStats,
      officerFeed,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/dashboard/escalation-rules
 */
router.get('/escalation-rules', (req, res) => {
  res.json({
    ok: true,
    rules: getEscalationRules(),
  });
});

/**
 * PUT /api/dashboard/escalation-rules/:ruleId
 */
router.put('/escalation-rules/:ruleId', (req, res) => {
  const updated = updateEscalationRule(req.params.ruleId, req.body || {});
  if (!updated) {
    return res.status(404).json({
      ok: false,
      errorCode: 'RULE_NOT_FOUND',
      message: `Escalation rule ${req.params.ruleId} not found.`,
    });
  }
  res.json({ ok: true, rule: updated, rules: getEscalationRules() });
});

/**
 * POST /api/dashboard/escalation-rules/reset
 */
router.post('/escalation-rules/reset', (req, res) => {
  res.json({ ok: true, rules: resetEscalationRules() });
});

/**
 * POST /api/dashboard/escalation-evaluate
 * Deterministic evaluation endpoint (used by New Crop Report form & Settings rule tester)
 */
router.post('/escalation-evaluate', (req, res) => {
  const evaluation = evaluateEscalation(req.body || {});
  res.json({ ok: true, ...evaluation });
});

export default router;
