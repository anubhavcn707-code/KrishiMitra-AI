import React, { useEffect, useState } from 'react';
import {
  Settings,
  User,
  Sun,
  Moon,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
  Server,
} from 'lucide-react';
import {
  fetchEscalationRules,
  updateEscalationRule,
  resetEscalationRules,
} from '../services/api';
import { TIMBRE_VOICES } from '../utils/i18n';

export default function SettingsPage({
  theme,
  onSetTheme,
  farmerProfile,
  onSaveProfile,
  serviceStatus,
  onRefreshStatus,
}) {
  const [profileForm, setProfileForm] = useState(farmerProfile);
  const [profileSaved, setProfileSaved] = useState(false);
  const [rules, setRules] = useState([]);
  const [loadingRules, setLoadingRules] = useState(true);

  const loadRules = async () => {
    setLoadingRules(true);
    try {
      const res = await fetchEscalationRules();
      setRules(res.rules || []);
    } catch {
      // Ignore if backend unreachable
    } finally {
      setLoadingRules(false);
    }
  };

  useEffect(() => {
    loadRules();
  }, []);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    onSaveProfile(profileForm);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  const handleToggleRule = async (rule) => {
    try {
      const res = await updateEscalationRule(rule.id, { enabled: !rule.enabled });
      setRules(res.rules || []);
    } catch {
      // ignore
    }
  };

  const handleResetRules = async () => {
    try {
      const res = await resetEscalationRules();
      setRules(res.rules || []);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Farmer Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <User className="w-5 h-5 text-[#14532D] dark:text-[#22C55E]" />
          <h2 className="text-lg font-bold text-[#14532D] dark:text-[#F0FDF4]">
            Farmer Profile & Voice Preferences
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Farmer Name</label>
            <input
              type="text"
              value={profileForm.farmerName}
              onChange={(e) => setProfileForm({ ...profileForm, farmerName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Village / Gram Panchayat</label>
            <input
              type="text"
              value={profileForm.village}
              onChange={(e) => setProfileForm({ ...profileForm, village: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">District</label>
            <input
              type="text"
              value={profileForm.district}
              onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">State</label>
            <input
              type="text"
              value={profileForm.state}
              onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Default Timbre v3.0 Voice</label>
            <select
              value={profileForm.preferredVoice || 'Shivani'}
              onChange={(e) =>
                setProfileForm({ ...profileForm, preferredVoice: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532]"
            >
              {TIMBRE_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#14532D] dark:bg-[#22C55E] text-white dark:text-[#07140D] text-sm font-bold cursor-pointer"
          >
            Save Profile
          </button>
          {profileSaved && (
            <span className="text-xs font-semibold text-[#14532D] dark:text-[#22C55E] flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Saved
            </span>
          )}
        </div>
      </form>

      {/* Appearance & Backend Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#14532D] dark:text-[#22C55E]" />
            <h3 className="text-lg font-bold text-[#14532D] dark:text-[#F0FDF4]">
              Theme Preference
            </h3>
          </div>
          <p className="text-xs text-[#172B1F]/75 dark:text-[#F0FDF4]/75">
            Saved in <code className="font-mono">localStorage</code> and remembered across refreshes.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => onSetTheme('light')}
              className={`flex-1 py-3 px-4 rounded-xl border text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                theme === 'light'
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-[#F5F9F6] dark:bg-[#0D2115] border-[#E2E8E5] dark:border-[#264532]'
              }`}
            >
              <Sun className="w-4 h-4" />
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => onSetTheme('dark')}
              className={`flex-1 py-3 px-4 rounded-xl border text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                theme === 'dark'
                  ? 'bg-[#22C55E] text-[#07140D] border-[#22C55E]'
                  : 'bg-[#F5F9F6] dark:bg-[#0D2115] border-[#E2E8E5] dark:border-[#264532]'
              }`}
            >
              <Moon className="w-4 h-4" />
              Dark Mode
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="w-5 h-5 text-[#14532D] dark:text-[#22C55E]" />
              <h3 className="text-lg font-bold text-[#14532D] dark:text-[#F0FDF4]">
                Backend Service Status
              </h3>
            </div>
            <button
              type="button"
              onClick={onRefreshStatus}
              className="text-xs font-semibold text-[#14532D] dark:text-[#22C55E] hover:underline cursor-pointer"
            >
              Re-check
            </button>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between p-2.5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115]">
              <span>Gnani Vachana API Key (Backend Env)</span>
              <span className="font-bold">
                {serviceStatus?.gnaniConfigured ? 'Configured' : 'Not Configured'}
              </span>
            </div>
            <div className="flex justify-between p-2.5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115]">
              <span>Models</span>
              <span className="font-mono">prisma-v3.0 · evon-v3.5 · timbre-v3.0</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115]">
              <span>MongoDB Atlas</span>
              <span className="font-bold">
                {serviceStatus?.databaseConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Deterministic Escalation Rules */}
      <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#14532D] dark:text-[#22C55E]" />
            <div>
              <h3 className="text-lg font-bold text-[#14532D] dark:text-[#F0FDF4]">
                Configurable Deterministic Emergency Escalation Rules
              </h3>
              <p className="text-xs text-[#166534] dark:text-[#F0FDF4]/70">
                Rule-based triggers grounded in public ICAR / DPPQS / FAO agricultural extension guidelines.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetRules}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8E5] dark:border-[#264532] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
        </div>

        {loadingRules ? (
          <p className="text-xs">Loading escalation rules...</p>
        ) : (
          <div className="space-y-3">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-4 rounded-xl bg-[#F5F9F6] dark:bg-[#0D2115] border border-[#E2E8E5] dark:border-[#264532] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#172B1F] dark:text-[#F0FDF4]">
                    {rule.name}
                  </p>
                  <p className="text-xs text-[#172B1F]/75 dark:text-[#F0FDF4]/75">
                    {rule.guidelineCitation}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleRule(rule)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                    rule.enabled
                      ? 'bg-[#14532D] text-white dark:bg-[#22C55E] dark:text-[#07140D]'
                      : 'bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {rule.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
