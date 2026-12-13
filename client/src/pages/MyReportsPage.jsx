import React, { useEffect, useState } from 'react';
import {
  Search,
  Download,
  Eye,
  X,
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { fetchReports } from '../services/api';
import { downloadCropReportPdf } from '../utils/pdfExport';
import StructuredReportCard from '../components/StructuredReportCard';

export default function MyReportsPage({ initialSelectedReport = null, onClearSelected }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [databaseConnected, setDatabaseConnected] = useState(true);
  const [selectedReport, setSelectedReport] = useState(initialSelectedReport);
  const [errorMsg, setErrorMsg] = useState('');

  const loadReports = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetchReports({
        search,
        riskLevel: riskFilter,
        includeSynthetic: false,
      });
      setReports(res.reports || []);
      setDatabaseConnected(res.databaseConnected);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [riskFilter]);

  useEffect(() => {
    if (initialSelectedReport) {
      setSelectedReport(initialSelectedReport);
    }
  }, [initialSelectedReport]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadReports();
  };

  const closeModal = () => {
    setSelectedReport(null);
    if (onClearSelected) onClearSelected();
  };

  return (
    <div className="space-y-6">
      {/* Header + Search & Risk Filter */}
      <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#14532D] dark:text-[#F0FDF4] flex items-center gap-2">
              <ClipboardList className="w-5 h-5" />
              My Reports
            </h2>
            <p className="text-xs text-[#166534] dark:text-[#F0FDF4]/70 mt-0.5">
              Search submitted crop-health reports, inspect details, or download PDF summaries.
            </p>
          </div>

          <button
            type="button"
            onClick={loadReports}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8E5] dark:border-[#264532] hover:border-[#22C55E] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#166534] dark:text-[#22C55E]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Report ID, crop, symptom, or area..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] focus:outline-none focus:border-[#22C55E]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#14532D] dark:bg-[#22C55E] text-white dark:text-[#07140D] text-sm font-semibold cursor-pointer"
            >
              Search
            </button>
          </form>

          <select
            aria-label="Filter by risk level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532]"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="HIGH">High Priority Only</option>
            <option value="NORMAL">Normal Only</option>
          </select>
        </div>
      </div>

      {!databaseConnected && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100 text-xs">
          MongoDB Atlas is currently disconnected. Configure <code className="font-mono">MONGODB_URI</code> in{' '}
          <code className="font-mono">server/.env</code> to persist and view saved farmer reports.
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 text-red-800 dark:text-red-200 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Reports List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-8 rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] text-center text-sm">
            Loading crop reports...
          </div>
        ) : reports.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] text-center text-sm text-[#172B1F]/70 dark:text-[#F0FDF4]/70">
            No crop reports found matching your search or filter.
          </div>
        ) : (
          reports.map((report) => {
            const isHigh = report.riskLevel === 'HIGH' || report.escalationRequired;
            return (
              <div
                key={report.reportId}
                className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] text-[#14532D] dark:text-[#22C55E]">
                      {report.reportId}
                    </span>
                    <h3 className="text-base font-bold text-[#172B1F] dark:text-[#F0FDF4]">
                      {report.crop || 'Unspecified Crop'}
                    </h3>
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

                  <p className="text-sm text-[#172B1F]/80 dark:text-[#F0FDF4]/80">
                    <strong>Symptoms:</strong>{' '}
                    {Array.isArray(report.symptoms) && report.symptoms.length > 0
                      ? report.symptoms.join(', ')
                      : 'Not provided'}
                  </p>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#166534] dark:text-[#F0FDF4]/70">
                    <span>
                      <strong>Affected Area:</strong> {report.affectedArea || 'Not provided'}
                    </span>
                    <span>
                      <strong>Escalation:</strong>{' '}
                      {report.escalationRequired ? 'Officer Contact Advised' : 'Normal'}
                    </span>
                    <span>
                      <strong>Submitted:</strong>{' '}
                      {new Date(report.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedReport(report)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E2E8E5] dark:border-[#264532] hover:border-[#22C55E] cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    View Full Report
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadCropReportPdf(report)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#14532D] dark:bg-[#22C55E] text-white dark:text-[#07140D] cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    PDF
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Full Report Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#FFFFFF] dark:bg-[#0D2115] rounded-2xl border border-[#E2E8E5] dark:border-[#264532] overflow-hidden my-8">
            <div className="px-5 py-4 border-b border-[#E2E8E5] dark:border-[#264532] flex items-center justify-between">
              <span className="font-bold text-sm text-[#14532D] dark:text-[#22C55E]">
                Full Report Details
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadCropReportPdf(selectedReport)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#14532D] dark:bg-[#22C55E] text-white dark:text-[#07140D] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close report modal"
                  className="p-1.5 rounded-lg hover:bg-[#F5F9F6] dark:hover:bg-[#12291B] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 max-h-[75vh] overflow-y-auto space-y-4">
              <StructuredReportCard report={selectedReport} showMissingHint={false} />

              {Array.isArray(selectedReport.transcriptHistory) &&
                selectedReport.transcriptHistory.length > 0 && (
                  <div className="rounded-xl bg-[#F5F9F6] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-4 space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-[#166534] dark:text-[#22C55E]">
                      Voice Conversation Log
                    </h4>
                    {selectedReport.transcriptHistory.map((entry, idx) => (
                      <div key={idx} className="text-xs">
                        <strong className="uppercase">
                          {entry.speaker === 'assistant' ? 'KrishiMitra AI' : 'Farmer'}:
                        </strong>{' '}
                        <span>{entry.text}</span>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
