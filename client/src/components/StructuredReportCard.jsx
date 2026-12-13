import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';

function FieldRow({ label, value, isMissing, highlight = false }) {
  return (
    <div
      className={`p-3 rounded-xl border ${
        isMissing
          ? 'border-dashed border-amber-400/70 dark:border-amber-500/50 bg-amber-50/50 dark:bg-amber-950/20'
          : highlight
          ? 'border-[#22C55E] bg-[#F5F9F6] dark:bg-[#0D2115]'
          : 'border-[#E2E8E5] dark:border-[#264532] bg-[#F5F9F6]/60 dark:bg-[#0D2115]/60'
      }`}
    >
      <p className="text-xs font-medium text-[#166534] dark:text-[#F0FDF4]/70 mb-1">
        {label}
      </p>
      {isMissing ? (
        <p className="text-sm font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span>Not yet provided — speak to add</span>
        </p>
      ) : (
        <p className="text-sm font-semibold text-[#172B1F] dark:text-[#F0FDF4] break-words">
          {value}
        </p>
      )}
    </div>
  );
}

export default function StructuredReportCard({
  report,
  missingFields = [],
  recentlyCorrectedField = null,
  showMissingHint = true,
}) {
  if (!report) return null;

  const isHighPriority = report.riskLevel === 'HIGH' || report.escalationRequired;
  const symptomsText =
    Array.isArray(report.symptoms) && report.symptoms.length > 0
      ? report.symptoms.join(', ')
      : '';

  const isMissing = (field) => {
    if (missingFields.includes(field)) return true;
    if (field === 'symptoms') return !symptomsText;
    return !report[field];
  };

  return (
    <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#E2E8E5] dark:border-[#264532] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FileText className="w-5 h-5 text-[#14532D] dark:text-[#22C55E]" />
          <div>
            <h3 className="text-base font-bold text-[#172B1F] dark:text-[#F0FDF4]">
              Structured Crop Health Report
            </h3>
            <p className="text-xs text-[#166534] dark:text-[#F0FDF4]/70">
              Report ID: <span className="font-mono font-semibold">{report.reportId || 'Draft (Assigned on Submit)'}</span>
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
            isHighPriority
              ? 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-200 border border-red-300 dark:border-red-700'
              : 'bg-[#22C55E]/15 text-[#14532D] dark:text-[#22C55E] border border-[#22C55E]/40'
          }`}
        >
          {isHighPriority ? (
            <>
              <ShieldAlert className="w-3.5 h-3.5" />
              HIGH PRIORITY
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              NORMAL
            </>
          )}
        </span>
      </div>

      {/* Prominent Red Emergency Warning */}
      {isHighPriority && (
        <div
          role="alert"
          className="m-4 p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border-2 border-red-500 text-red-900 dark:text-red-100"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1">
              <p className="text-sm font-extrabold uppercase tracking-wide text-red-700 dark:text-red-300">
                Emergency Symptom Detected — High Priority Escalation
              </p>
              <p className="text-sm font-semibold flex items-center gap-2">
                <PhoneCall className="w-4 h-4 shrink-0" />
                Please contact your local Agriculture Officer immediately.
              </p>
              {report.escalationReason && (
                <p className="text-xs text-red-800 dark:text-red-200">
                  <strong>Reason:</strong> {report.escalationReason}
                </p>
              )}
              {report.escalationGuideline && (
                <p className="text-xs text-red-800/90 dark:text-red-200/90">
                  <strong>Extension Guideline:</strong> {report.escalationGuideline}
                </p>
              )}
              {report.escalationTimestamp && (
                <p className="text-[11px] text-red-700/80 dark:text-red-300/80 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Escalated at: {new Date(report.escalationTimestamp).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Report Fields Grid */}
      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FieldRow
          label="Crop Name"
          value={report.crop}
          isMissing={isMissing('crop')}
          highlight={recentlyCorrectedField === 'crop'}
        />
        <FieldRow
          label="Affected Area"
          value={report.affectedArea}
          isMissing={isMissing('affectedArea')}
          highlight={recentlyCorrectedField === 'affectedArea'}
        />
        <FieldRow
          label="Symptoms"
          value={symptomsText}
          isMissing={isMissing('symptoms')}
          highlight={recentlyCorrectedField === 'symptoms'}
        />
        <FieldRow
          label="Problem Duration"
          value={report.duration}
          isMissing={isMissing('duration')}
          highlight={recentlyCorrectedField === 'duration'}
        />
        <FieldRow
          label="Sowing Date"
          value={report.sowingDate}
          isMissing={isMissing('sowingDate')}
          highlight={recentlyCorrectedField === 'sowingDate'}
        />
        <FieldRow
          label="Growth Stage"
          value={report.growthStage}
          isMissing={isMissing('growthStage')}
          highlight={recentlyCorrectedField === 'growthStage'}
        />
        <FieldRow
          label="Language"
          value={report.language || 'en-IN'}
          isMissing={false}
        />
        <FieldRow
          label="Escalation Status"
          value={
            report.escalationRequired
              ? 'Escalated — Officer Contact Advised'
              : 'Normal — Standard Monitoring'
          }
          isMissing={false}
        />
        <FieldRow
          label="Escalation Reason"
          value={report.escalationReason || 'None'}
          isMissing={false}
        />
        <FieldRow
          label="Submission Date"
          value={
            report.createdAt
              ? new Date(report.createdAt).toLocaleString()
              : 'Pending confirmation'
          }
          isMissing={false}
        />
      </div>

      {showMissingHint && (
        <div className="px-5 py-3 bg-[#F5F9F6] dark:bg-[#0D2115] border-t border-[#E2E8E5] dark:border-[#264532] text-xs text-[#166534] dark:text-[#F0FDF4]/80 flex items-center justify-between flex-wrap gap-2">
          <span>
            Missing fields are never invented. Ask or speak to update any highlighted field.
          </span>
          <span className="font-semibold">
            Status: {report.confirmationStatus || 'DRAFT'}
          </span>
        </div>
      )}
    </div>
  );
}
