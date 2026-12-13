import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FilePlus2,
  Loader2,
  Mic,
  PhoneCall,
} from 'lucide-react';
import { createCropReport, evaluateEscalationPreview } from '../services/api';
import StructuredReportCard from '../components/StructuredReportCard';
import { SUPPORTED_LANGUAGES } from '../utils/i18n';

export default function NewReportPage({ farmerProfile, onStartVoice, onReportSubmitted }) {
  const [form, setForm] = useState({
    crop: '',
    sowingDate: '',
    growthStage: '',
    symptoms: '',
    affectedArea: '',
    duration: '',
    language: 'hi-IN',
  });

  const [escalationPreview, setEscalationPreview] = useState({
    riskLevel: 'NORMAL',
    escalationRequired: false,
    escalationReason: null,
    escalationGuideline: null,
    escalationTimestamp: null,
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdReport, setCreatedReport] = useState(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const res = await evaluateEscalationPreview({
          symptoms: form.symptoms
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          affectedArea: form.affectedArea,
          duration: form.duration,
        });
        setEscalationPreview(res);
      } catch {
        // Ignore transient preview errors
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [form.symptoms, form.affectedArea, form.duration]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!form.crop.trim() && !form.symptoms.trim()) {
      setErrorMsg('Please enter at least the crop name or observed symptoms.');
      return;
    }

    setSubmitting(true);
    try {
      const symptomsArr = form.symptoms
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await createCropReport({
        crop: form.crop.trim() || null,
        sowingDate: form.sowingDate.trim() || null,
        growthStage: form.growthStage.trim() || null,
        symptoms: symptomsArr,
        affectedArea: form.affectedArea.trim() || null,
        duration: form.duration.trim() || null,
        language: form.language,
        confirmationStatus: 'CONFIRMED',
        farmerName: farmerProfile?.farmerName || 'Anonymous Farmer',
        village: farmerProfile?.village || null,
        district: farmerProfile?.district || null,
        state: farmerProfile?.state || 'Odisha',
      });

      setCreatedReport(res.report);
      if (onReportSubmitted) onReportSubmitted(res.report);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save report.');
    } finally {
      setSubmitting(false);
    }
  };

  const previewReport = {
    reportId: createdReport?.reportId || 'Draft Preview',
    crop: form.crop.trim() || null,
    sowingDate: form.sowingDate.trim() || null,
    growthStage: form.growthStage.trim() || null,
    symptoms: form.symptoms
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    affectedArea: form.affectedArea.trim() || null,
    duration: form.duration.trim() || null,
    language: form.language,
    riskLevel: escalationPreview.riskLevel,
    escalationRequired: escalationPreview.escalationRequired,
    escalationReason: escalationPreview.escalationReason,
    escalationGuideline: escalationPreview.escalationGuideline,
    escalationTimestamp: escalationPreview.escalationTimestamp,
    confirmationStatus: createdReport ? 'CONFIRMED' : 'DRAFT',
    createdAt: createdReport?.createdAt || null,
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#14532D] dark:text-[#F0FDF4] flex items-center gap-2">
            <FilePlus2 className="w-5 h-5" />
            New Crop Report
          </h2>
          <p className="text-xs text-[#166534] dark:text-[#F0FDF4]/70 mt-1">
            Prefer speaking? Switch to the Voice Assistant anytime — minimal typing required.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartVoice}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#14532D] dark:bg-[#22C55E] text-white dark:text-[#07140D] text-sm font-bold cursor-pointer"
        >
          <Mic className="w-4 h-4" />
          Use Voice Assistant Instead
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">Crop Name</label>
              <input
                type="text"
                value={form.crop}
                onChange={(e) => handleChange('crop', e.target.value)}
                placeholder="e.g., Paddy, Wheat, Brinjal"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Affected Area</label>
              <input
                type="text"
                value={form.affectedArea}
                onChange={(e) => handleChange('affectedArea', e.target.value)}
                placeholder="e.g., 2 acres, 1 bigha"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] focus:outline-none focus:border-[#22C55E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">
              Symptoms (comma-separated)
            </label>
            <textarea
              rows={3}
              value={form.symptoms}
              onChange={(e) => handleChange('symptoms', e.target.value)}
              placeholder="e.g., Yellow leaves, or Yellowing spreading across the entire plot"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">Problem Duration</label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => handleChange('duration', e.target.value)}
                placeholder="e.g., 3 weeks, 2 days"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Report Language</label>
              <select
                value={form.language}
                onChange={(e) => handleChange('language', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] focus:outline-none focus:border-[#22C55E]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">Sowing Date (Optional)</label>
              <input
                type="date"
                value={form.sowingDate}
                onChange={(e) => handleChange('sowingDate', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Growth Stage (Optional)</label>
              <input
                type="text"
                value={form.growthStage}
                onChange={(e) => handleChange('growthStage', e.target.value)}
                placeholder="e.g., Seedling, Tillering, Flowering"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] focus:outline-none focus:border-[#22C55E]"
              />
            </div>
          </div>

          {escalationPreview.escalationRequired && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-400 text-red-800 dark:text-red-200 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <div>
                <p className="font-bold">Emergency Trigger Matched: HIGH PRIORITY</p>
                <p className="mt-0.5 flex items-center gap-1">
                  <PhoneCall className="w-3.5 h-3.5" />
                  Contact your local Agriculture Officer immediately.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 text-red-800 dark:text-red-200 text-xs">
              {errorMsg}
            </div>
          )}

          {createdReport && (
            <div className="p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E] text-[#14532D] dark:text-[#F0FDF4] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
              <span>
                Report <strong>{createdReport.reportId}</strong> saved to MongoDB Atlas.
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#14532D] hover:bg-[#166534] dark:bg-[#22C55E] dark:hover:bg-[#22C55E]/90 text-white dark:text-[#07140D] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Submit Structured Crop Report
          </button>
        </form>

        <div className="lg:col-span-6">
          <StructuredReportCard report={previewReport} />
        </div>
      </div>
    </div>
  );
}
