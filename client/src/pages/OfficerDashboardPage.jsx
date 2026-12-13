import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Info,
  Filter,
  RefreshCw,
} from 'lucide-react';
import { fetchDashboardStats } from '../services/api';

export default function OfficerDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [cropFilter, setCropFilter] = useState('ALL');
  const [errorMsg, setErrorMsg] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetchDashboardStats();
      setData(res);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load Agriculture Officer Dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const officerFeed = data?.officerFeed || [];
  const officerStats = data?.officerStats || {
    totalInFeed: 0,
    highPriorityCount: 0,
    normalCount: 0,
    syntheticCount: 0,
    liveSubmittedCount: 0,
  };

  const availableCrops = useMemo(() => {
    const set = new Set();
    officerFeed.forEach((r) => {
      if (r.crop) set.add(r.crop);
    });
    return Array.from(set).sort();
  }, [officerFeed]);

  const filteredReports = useMemo(() => {
    return officerFeed.filter((r) => {
      if (priorityFilter !== 'ALL' && r.riskLevel !== priorityFilter) {
        return false;
      }
      if (cropFilter !== 'ALL' && r.crop !== cropFilter) {
        return false;
      }
      return true;
    });
  }, [officerFeed, priorityFilter, cropFilter]);

  return (
    <div className="space-y-6">
      {/* Prototype vs Live Officer Notification Notice */}
      <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 p-4 flex items-start gap-3 text-amber-950 dark:text-amber-100">
        <Info className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <div className="text-xs sm:text-sm space-y-1">
          <p className="font-bold">
            Prototype Demonstration Notice — Synthetic Demo Data vs Farmer Submissions
          </p>
          <p>
            Records labeled <span className="font-mono font-bold">SYNTHETIC DEMO</span> use
            synthetic data for demonstration only. Records labeled{' '}
            <span className="font-mono font-bold">PROTOTYPE FARMER REPORT</span> are submitted
            through this prototype app and are <strong>not</strong> live government officer
            dispatches; farmers with High-Priority alerts are instructed directly to contact their
            local Agriculture Officer.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-300">
            High-Priority Reports
          </p>
          <p className="mt-2 text-3xl font-bold text-red-600 dark:text-red-400">
            {loading ? '...' : officerStats.highPriorityCount}
          </p>
          <p className="text-xs text-[#172B1F]/65 dark:text-[#F0FDF4]/65 mt-1">
            Requires immediate Agriculture Officer follow-up
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#166534] dark:text-[#22C55E]">
            Normal Reports
          </p>
          <p className="mt-2 text-3xl font-bold text-[#14532D] dark:text-[#22C55E]">
            {loading ? '...' : officerStats.normalCount}
          </p>
          <p className="text-xs text-[#172B1F]/65 dark:text-[#F0FDF4]/65 mt-1">
            Routine crop monitoring queue
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#166534] dark:text-[#F0FDF4]/70">
            Feed Composition
          </p>
          <p className="mt-2 text-xl font-bold text-[#172B1F] dark:text-[#F0FDF4]">
            {officerStats.liveSubmittedCount} Farmer · {officerStats.syntheticCount} Demo
          </p>
          <p className="text-xs text-[#172B1F]/65 dark:text-[#F0FDF4]/65 mt-1">
            Clearly separated in queue below
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#14532D] dark:text-[#22C55E]" />
          <h2 className="text-lg font-bold text-[#14532D] dark:text-[#F0FDF4]">
            Agriculture Officer Triage Queue
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#166534] dark:text-[#22C55E]">
            <Filter className="w-4 h-4" />
            Filters:
          </div>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532]"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High Priority</option>
            <option value="NORMAL">Normal</option>
          </select>

          <select
            aria-label="Filter by crop type"
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532]"
          >
            <option value="ALL">All Crops</option>
            {availableCrops.map((crop) => (
              <option key={crop} value={crop}>
                {crop}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8E5] dark:border-[#264532] hover:border-[#22C55E] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 text-red-800 dark:text-red-200 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Queue List */}
      <div className="space-y-3">
        {filteredReports.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] text-center text-sm">
            No reports match the selected priority or crop filter.
          </div>
        ) : (
          filteredReports.map((report) => {
            const isHigh = report.riskLevel === 'HIGH' || report.escalationRequired;
            return (
              <div
                key={report.reportId}
                className={`rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border p-5 space-y-3 ${
                  isHigh
                    ? 'border-red-400 dark:border-red-700'
                    : 'border-[#E2E8E5] dark:border-[#264532]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#14532D] dark:text-[#22C55E]">
                      {report.reportId}
                    </span>
                    <span className="text-base font-bold">{report.crop || 'Unspecified Crop'}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        isHigh
                          ? 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-200'
                          : 'bg-[#22C55E]/15 text-[#14532D] dark:text-[#22C55E]'
                      }`}
                    >
                      {isHigh ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {report.riskLevel}
                    </span>
                  </div>

                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                      report.isSynthetic
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                        : 'bg-[#F5F9F6] dark:bg-[#0D2115] text-[#14532D] dark:text-[#22C55E] border-[#E2E8E5] dark:border-[#264532]'
                    }`}
                  >
                    {report.isSynthetic
                      ? 'SYNTHETIC DEMO DATA'
                      : 'PROTOTYPE FARMER REPORT'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115]">
                    <span className="block font-semibold text-[#166534] dark:text-[#22C55E]">
                      Symptoms
                    </span>
                    <span className="mt-0.5 block">
                      {Array.isArray(report.symptoms) && report.symptoms.length > 0
                        ? report.symptoms.join(', ')
                        : 'Not provided'}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115]">
                    <span className="block font-semibold text-[#166534] dark:text-[#22C55E]">
                      Affected Area
                    </span>
                    <span className="mt-0.5 block">{report.affectedArea || 'Not provided'}</span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115]">
                    <span className="block font-semibold text-[#166534] dark:text-[#22C55E]">
                      Location & Farmer
                    </span>
                    <span className="mt-0.5 block">
                      {report.farmerName} (
                      {[report.village, report.district, report.state].filter(Boolean).join(', ') ||
                        'Odisha'}
                      )
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115]">
                    <span className="block font-semibold text-[#166534] dark:text-[#22C55E]">
                      Submission Date
                    </span>
                    <span className="mt-0.5 block">
                      {new Date(report.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                {report.escalationReason && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-900 dark:text-red-100 space-y-1">
                    <p>
                      <strong>Escalation Reason:</strong> {report.escalationReason}
                    </p>
                    {report.escalationGuideline && (
                      <p className="text-[11px] opacity-90">
                        <strong>Cited Guideline:</strong> {report.escalationGuideline}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
