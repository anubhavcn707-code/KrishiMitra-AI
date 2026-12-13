import React from 'react';
import {
  Mic,
  FileCheck2,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  MessageSquare,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { getUiText } from '../utils/i18n';

export default function HomePage({
  language,
  stats,
  loading,
  onStartVoice,
  onNavigate,
  onViewReport,
}) {
  const t = getUiText(language);
  const farmerStats = stats?.farmerStats || {
    totalReports: 0,
    normalReports: 0,
    highPriorityReports: 0,
    recentReports: [],
  };

  const steps = [
    {
      num: '01',
      icon: Mic,
      title: t.home.step1Title,
      desc: t.home.step1Desc,
    },
    {
      num: '02',
      icon: FileCheck2,
      title: t.home.step2Title,
      desc: t.home.step2Desc,
    },
    {
      num: '03',
      icon: ShieldCheck,
      title: t.home.step3Title,
      desc: t.home.step3Desc,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero / Welcome Card */}
      <section className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#F5F9F6] dark:bg-[#0D2115] text-[#14532D] dark:text-[#22C55E] border border-[#E2E8E5] dark:border-[#264532]">
              <Volume2 className="w-3.5 h-3.5" />
              Hindi · Bengali · English · Code-Mix
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#14532D] dark:text-[#F0FDF4] tracking-tight">
              {t.home.welcomeTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#172B1F]/80 dark:text-[#F0FDF4]/80 leading-relaxed">
              {t.home.welcomeSubtitle}
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onStartVoice}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl bg-[#14532D] hover:bg-[#166534] dark:bg-[#22C55E] dark:hover:bg-[#22C55E]/90 text-white dark:text-[#07140D] font-bold text-base sm:text-lg shadow-sm cursor-pointer"
            >
              <Mic className="w-6 h-6" />
              <span>{t.home.startVoiceBtn}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* Summary Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#166534] dark:text-[#F0FDF4]/70">
              {t.home.totalReports}
            </p>
            <p className="mt-2 text-3xl font-bold text-[#172B1F] dark:text-[#F0FDF4]">
              {loading ? '...' : farmerStats.totalReports}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115] flex items-center justify-center text-[#14532D] dark:text-[#22C55E]">
            <MessageSquare className="w-6 h-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#166534] dark:text-[#F0FDF4]/70">
              {t.home.normalReports}
            </p>
            <p className="mt-2 text-3xl font-bold text-[#14532D] dark:text-[#22C55E]">
              {loading ? '...' : farmerStats.normalReports}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#22C55E]/15 flex items-center justify-center text-[#14532D] dark:text-[#22C55E]">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-red-700 dark:text-red-300">
              {t.home.highPriorityReports}
            </p>
            <p className="mt-2 text-3xl font-bold text-red-600 dark:text-red-400">
              {loading ? '...' : farmerStats.highPriorityReports}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-950/60 flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </section>

      {/* 3-Step Guide */}
      <section className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-6">
        <h3 className="text-lg font-bold text-[#14532D] dark:text-[#F0FDF4] mb-4">
          {t.home.howItWorks}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="p-5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#14532D] text-white dark:bg-[#22C55E] dark:text-[#07140D]">
                    {step.num}
                  </span>
                  <Icon className="w-5 h-5 text-[#14532D] dark:text-[#22C55E]" />
                </div>
                <h4 className="text-sm font-bold text-[#172B1F] dark:text-[#F0FDF4]">
                  {step.title}
                </h4>
                <p className="text-xs sm:text-sm text-[#172B1F]/75 dark:text-[#F0FDF4]/75 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Crop Reports */}
      <section className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 className="text-lg font-bold text-[#14532D] dark:text-[#F0FDF4]">
            {t.home.recentReports}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs sm:text-sm font-semibold text-[#14532D] dark:text-[#22C55E] hover:underline cursor-pointer"
          >
            {t.home.viewAll} →
          </button>
        </div>

        {farmerStats.recentReports.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115] border border-dashed border-[#E2E8E5] dark:border-[#264532] text-center">
            <p className="text-sm text-[#172B1F]/75 dark:text-[#F0FDF4]/75">
              {t.home.noReportsYet}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8E5] dark:divide-[#264532]">
            {farmerStats.recentReports.map((report) => (
              <div
                key={report.reportId}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[#14532D] dark:text-[#22C55E]">
                      {report.reportId}
                    </span>
                    <span className="text-sm font-bold text-[#172B1F] dark:text-[#F0FDF4]">
                      {report.crop || 'Unspecified Crop'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        report.riskLevel === 'HIGH'
                          ? 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-200'
                          : 'bg-[#22C55E]/15 text-[#14532D] dark:text-[#22C55E]'
                      }`}
                    >
                      {report.riskLevel}
                    </span>
                  </div>
                  <p className="text-xs text-[#172B1F]/75 dark:text-[#F0FDF4]/75 mt-1 truncate">
                    {(report.symptoms || []).join(', ') || 'No symptoms recorded'} · Area:{' '}
                    {report.affectedArea || 'Not specified'}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-[#172B1F]/60 dark:text-[#F0FDF4]/60">
                    {new Date(report.createdAt).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewReport(report)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2E8E5] dark:border-[#264532] hover:border-[#22C55E] cursor-pointer"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
