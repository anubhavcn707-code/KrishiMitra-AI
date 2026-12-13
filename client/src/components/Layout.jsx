import React, { useState } from 'react';
import {
  Home,
  Mic,
  FilePlus2,
  ClipboardList,
  ShieldAlert,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
  User,
  Globe,
  Sprout,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, getUiText } from '../utils/i18n';

export const NAV_ITEMS = [
  { id: 'home', key: 'home', icon: Home },
  { id: 'voice', key: 'voice', icon: Mic },
  { id: 'new-report', key: 'newReport', icon: FilePlus2 },
  { id: 'history', key: 'history', icon: ClipboardList },
  { id: 'officer', key: 'officer', icon: ShieldAlert },
  { id: 'settings', key: 'settings', icon: Settings },
];

export default function Layout({
  activeTab,
  onNavigate,
  theme,
  onToggleTheme,
  language,
  onChangeLanguage,
  farmerProfile,
  serviceStatus,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = getUiText(language);

  const handleSelectNav = (id) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-[#E2E8E5] dark:border-[#264532]">
        <div className="w-10 h-10 rounded-xl bg-[#14532D] dark:bg-[#22C55E] flex items-center justify-center text-white dark:text-[#07140D] shrink-0">
          <Sprout className="w-6 h-6" />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-bold tracking-tight text-[#14532D] dark:text-[#22C55E] truncate">
            {t.appName}
          </h1>
          <p className="text-xs text-[#166534] dark:text-[#F0FDF4]/70 truncate">
            {t.tagline}
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left text-sm font-medium cursor-pointer ${
                isActive
                  ? 'bg-[#14532D] text-white dark:bg-[#22C55E] dark:text-[#07140D]'
                  : 'text-[#172B1F] dark:text-[#F0FDF4] hover:bg-[#F5F9F6] dark:hover:bg-[#12291B]'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="truncate">{t.nav[item.key]}</span>
            </button>
          );
        })}
      </nav>

      {/* Farmer Profile Card */}
      <div className="p-4 border-t border-[#E2E8E5] dark:border-[#264532]">
        <button
          type="button"
          onClick={() => handleSelectNav('settings')}
          className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#F5F9F6] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] text-left cursor-pointer hover:border-[#22C55E]"
        >
          <div className="w-9 h-9 rounded-full bg-[#14532D]/10 dark:bg-[#22C55E]/20 flex items-center justify-center text-[#14532D] dark:text-[#22C55E] shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#172B1F] dark:text-[#F0FDF4] truncate">
              {farmerProfile.farmerName || 'Farmer Profile'}
            </p>
            <p className="text-xs text-[#166534] dark:text-[#F0FDF4]/70 truncate">
              {[farmerProfile.village, farmerProfile.district, farmerProfile.state]
                .filter(Boolean)
                .join(', ') || 'Set village & district'}
            </p>
          </div>
        </button>

        {/* System Status Pill */}
        <div className="mt-3 flex items-center justify-between text-[11px] px-1 text-[#172B1F]/70 dark:text-[#F0FDF4]/70">
          <span className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                serviceStatus?.gnaniConfigured ? 'bg-[#22C55E]' : 'bg-amber-500'
              }`}
            />
            Gnani {serviceStatus?.gnaniConfigured ? 'Ready' : 'Key Needed'}
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                serviceStatus?.databaseConnected ? 'bg-[#22C55E]' : 'bg-amber-500'
              }`}
            />
            Atlas {serviceStatus?.databaseConnected ? 'Connected' : 'Offline'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FFFFFF] dark:bg-[#07140D] text-[#172B1F] dark:text-[#F0FDF4]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#FFFFFF] dark:bg-[#0D2115] border-r border-[#E2E8E5] dark:border-[#264532] z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FFFFFF] dark:bg-[#0D2115] border-r border-[#E2E8E5] dark:border-[#264532] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-4 p-2 rounded-lg text-[#172B1F] dark:text-[#F0FDF4] hover:bg-[#F5F9F6] dark:hover:bg-[#12291B]"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#FFFFFF]/95 dark:bg-[#0D2115]/95 backdrop-blur-sm border-b border-[#E2E8E5] dark:border-[#264532] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl border border-[#E2E8E5] dark:border-[#264532] text-[#14532D] dark:text-[#22C55E] hover:bg-[#F5F9F6] dark:hover:bg-[#12291B]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden min-w-0">
              <Sprout className="w-5 h-5 text-[#14532D] dark:text-[#22C55E] shrink-0" />
              <span className="font-bold text-[#14532D] dark:text-[#22C55E] truncate">
                {t.appName}
              </span>
            </div>
            <span className="hidden lg:inline-block text-sm font-semibold text-[#172B1F] dark:text-[#F0FDF4]">
              {t.nav[NAV_ITEMS.find((n) => n.id === activeTab)?.key || 'home']}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Language Selector */}
            <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F5F9F6] dark:bg-[#12291B] border border-[#E2E8E5] dark:border-[#264532] text-xs sm:text-sm font-medium">
              <Globe className="w-4 h-4 text-[#14532D] dark:text-[#22C55E] shrink-0" />
              <select
                aria-label="Select interface language"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value)}
                className="bg-transparent text-[#172B1F] dark:text-[#F0FDF4] focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option
                    key={lang.code}
                    value={lang.code}
                    className="bg-[#FFFFFF] dark:bg-[#12291B] text-[#172B1F] dark:text-[#F0FDF4]"
                  >
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E2E8E5] dark:border-[#264532] bg-[#F5F9F6] dark:bg-[#12291B] text-[#14532D] dark:text-[#22C55E] hover:border-[#22C55E] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
              <span className="hidden sm:inline text-xs font-semibold">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 bg-[#F5F9F6] dark:bg-[#07140D] px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Quick Bar for Low-Literacy Touch Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF] dark:bg-[#0D2115] border-t border-[#E2E8E5] dark:border-[#264532] grid grid-cols-4 px-1 py-1.5"
      >
        {[
          { id: 'home', key: 'home', icon: Home },
          { id: 'voice', key: 'voice', icon: Mic },
          { id: 'history', key: 'history', icon: ClipboardList },
          { id: 'officer', key: 'officer', icon: ShieldAlert },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] font-medium ${
                active
                  ? 'text-[#14532D] dark:text-[#22C55E] font-bold'
                  : 'text-[#172B1F]/70 dark:text-[#F0FDF4]/70'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="truncate max-w-[76px]">{t.nav[item.key]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
