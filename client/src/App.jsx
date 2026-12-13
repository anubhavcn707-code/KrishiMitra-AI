import React, { useCallback, useEffect, useState } from 'react';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import VoiceAssistantPage from './pages/VoiceAssistantPage';
import NewReportPage from './pages/NewReportPage';
import MyReportsPage from './pages/MyReportsPage';
import OfficerDashboardPage from './pages/OfficerDashboardPage';
import SettingsPage from './pages/SettingsPage';
import { fetchDashboardStats, fetchServiceStatus } from './services/api';

const THEME_STORAGE_KEY = 'krishimitra-theme';
const LANG_STORAGE_KEY = 'krishimitra-language';
const PROFILE_STORAGE_KEY = 'krishimitra-profile';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // ignore
  }
  return 'light';
}

function getInitialProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    farmerName: 'Bikash Nayak',
    village: 'Pipili',
    district: 'Puri',
    state: 'Odisha',
    preferredVoice: 'Shivani',
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [theme, setTheme] = useState(getInitialTheme);
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) || 'en-IN';
    } catch {
      return 'en-IN';
    }
  });
  const [farmerProfile, setFarmerProfile] = useState(getInitialProfile);
  const [serviceStatus, setServiceStatus] = useState(null);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [selectedHistoryReport, setSelectedHistoryReport] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const handleChangeLanguage = (lang) => {
    setLanguage(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  };

  const handleSaveProfile = (profile) => {
    setFarmerProfile(profile);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  };

  const loadStatusAndStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const [statusRes, statsRes] = await Promise.all([
        fetchServiceStatus().catch(() => null),
        fetchDashboardStats().catch(() => null),
      ]);
      if (statusRes) setServiceStatus(statusRes);
      if (statsRes) setDashboardStats(statsRes);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatusAndStats();
  }, [loadStatusAndStats]);

  const handleViewReportFromHome = (report) => {
    setSelectedHistoryReport(report);
    setActiveTab('history');
  };

  return (
    <Layout
      activeTab={activeTab}
      onNavigate={setActiveTab}
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      language={language}
      onChangeLanguage={handleChangeLanguage}
      farmerProfile={farmerProfile}
      serviceStatus={serviceStatus}
    >
      {activeTab === 'home' && (
        <HomePage
          language={language}
          stats={dashboardStats}
          loading={statsLoading}
          onStartVoice={() => setActiveTab('voice')}
          onNavigate={setActiveTab}
          onViewReport={handleViewReportFromHome}
        />
      )}

      {activeTab === 'voice' && (
        <VoiceAssistantPage
          language={language}
          farmerProfile={farmerProfile}
          serviceStatus={serviceStatus}
          onReportSubmitted={() => loadStatusAndStats()}
        />
      )}

      {activeTab === 'new-report' && (
        <NewReportPage
          farmerProfile={farmerProfile}
          onStartVoice={() => setActiveTab('voice')}
          onReportSubmitted={() => loadStatusAndStats()}
        />
      )}

      {activeTab === 'history' && (
        <MyReportsPage
          initialSelectedReport={selectedHistoryReport}
          onClearSelected={() => setSelectedHistoryReport(null)}
        />
      )}

      {activeTab === 'officer' && <OfficerDashboardPage />}

      {activeTab === 'settings' && (
        <SettingsPage
          theme={theme}
          onSetTheme={setTheme}
          farmerProfile={farmerProfile}
          onSaveProfile={handleSaveProfile}
          serviceStatus={serviceStatus}
          onRefreshStatus={loadStatusAndStats}
        />
      )}
    </Layout>
  );
}
