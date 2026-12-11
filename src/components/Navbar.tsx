import React, { useState, useEffect } from 'react';
import {
  Bell,
  Globe,
  Plus,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ChevronDown,
  Sparkles,
  User as UserIcon,
  LogIn,
  Info,
  Settings as SettingsIcon,
  Home as HomeIcon,
  Menu,
} from 'lucide-react';
import { LanguageCode, NotificationItem, UserRole, UserProfile } from '../types';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { TranslationDictionary } from '../i18n/translations';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: TranslationDictionary;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onClearNotifications: () => void;
  onOpenAddContract: () => void;
  onOpenAiAssistant?: () => void;
  onOpenLanguageModal: () => void;
  currentUser?: UserProfile | null;
  isAuthenticated?: boolean;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
  onOpenProfile?: () => void;
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  language,
  setLanguage,
  t,
  userRole,
  setUserRole,
  notifications,
  onMarkNotificationRead,
  onClearNotifications,
  onOpenAddContract,
  onOpenAiAssistant,
  onOpenLanguageModal,
  currentUser,
  isAuthenticated = true,
  onOpenAuth,
  onOpenProfile,
  onToggleSidebar,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const currentLangObj =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  const roles: UserRole[] = ['Admin', 'Manager', 'Employee', 'Analyst', 'Viewer'];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 text-slate-800 transition-all shadow-xs">
      {/* Top Announcement Bar — Deep Executive Navy */}
      <div className="bg-[#0B1528] text-slate-300 text-xs sm:text-sm py-1.5 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 border-b border-slate-800">
        {/* Left Brand Descriptor */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-300 shrink-0">
          <span className="font-medium tracking-wide">ContractGuard Governance Suite</span>
        </div>

        {/* Center Announcement */}
        <div className="flex-1 text-center tracking-wider uppercase font-medium flex items-center justify-center gap-2 sm:gap-3 text-[11px] sm:text-xs md:text-sm truncate">
          <span className="font-semibold text-white truncate">Never Miss a Contract Renewal Again</span>
          <span className="hidden md:inline text-slate-600">•</span>
          <span className="hidden md:inline text-slate-300 normal-case tracking-normal">
            Multi-Company &amp; 23 Indian Languages
          </span>
        </div>

        {/* Right Spacer to keep announcement centered on large screens */}
        <div className="hidden lg:flex items-center justify-end text-xs text-slate-400 shrink-0 min-w-[180px]" />
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 sm:h-20">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 sm:gap-6">
            {/* Mobile Sidebar Hamburger Toggle */}
            {onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label="Open sidebar menu"
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <button
              onClick={() => setCurrentTab('home')}
              className="group text-left flex items-center gap-2.5 cursor-pointer focus:outline-none shrink-0"
            >
              <div className="w-9 h-9 rounded-xl bg-[#0B1528] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform border border-slate-700/50">
                <ShieldCheck className="w-5 h-5 text-[#E8836B]" />
              </div>
              <span className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap">
                CONTRACTLY
              </span>
            </button>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Home Page Navigation Icon Button */}
            <button
              id="navbar-home-page-btn"
              onClick={() => setCurrentTab('home')}
              aria-label="Home Page"
              title="Home Page"
              className={`p-2 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer flex items-center justify-center border ${
                currentTab === 'home' || currentTab === 'landing'
                  ? 'bg-slate-100 text-[#0F172A] border-slate-300 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
              }`}
            >
              <HomeIcon className="w-4.5 h-4.5" />
            </button>

            {/* Language Selector Dropdown (Languages Choosing) */}
            <div className="relative">
              <button
                id="navbar-languages-choosing-btn"
                onClick={() => setShowLangMenu(!showLangMenu)}
                className="flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-all cursor-pointer shadow-2xs"
                title="Change Interface Language (23 Indian Languages)"
              >
                <Globe className="w-4 h-4 text-[#2563EB]" />
                <span className="font-semibold max-w-[90px] sm:max-w-none truncate">
                  {currentLangObj.nativeName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showLangMenu && (
                <div className="absolute right-0 mt-2 w-72 max-h-84 overflow-y-auto bg-white rounded-2xl shadow-xl border border-slate-200 p-2.5 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-2.5 py-2 text-xs font-bold tracking-wider text-slate-500 uppercase flex items-center justify-between border-b border-slate-100 mb-1">
                    <span>Indian Languages (23)</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setShowLangMenu(false);
                          setCurrentTab('home');
                        }}
                        className="text-slate-500 hover:text-slate-900 cursor-pointer font-semibold text-[11px]"
                      >
                        Home Page
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        onClick={() => {
                          setShowLangMenu(false);
                          onOpenLanguageModal();
                        }}
                        className="text-[#2563EB] hover:underline cursor-pointer font-bold"
                      >
                        Grid View
                      </button>
                    </div>
                  </div>
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLanguage(l.code);
                        setShowLangMenu(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-sm flex items-center justify-between transition-colors cursor-pointer ${
                        language === l.code
                          ? 'bg-blue-50 text-blue-900 font-bold border border-blue-200'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-medium">{l.nativeName}</span>
                      <span className="text-xs text-slate-400">
                        {l.englishName} {l.isRTL ? '(RTL)' : ''}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer shadow-2xs"
                title="Notifications"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white"></span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 p-3.5 z-50 animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        In-App Alerts
                      </span>
                      {unreadCount > 0 && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {notifications.length > 0 && (
                      <button
                        onClick={onClearNotifications}
                        className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer font-medium"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 my-1">
                    {notifications.length === 0 ? (
                      <p className="text-center py-6 text-sm text-slate-400">
                        No pending alerts. All renewals up to date!
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => onMarkNotificationRead(n.id)}
                          className={`p-3 text-left rounded-xl transition-colors cursor-pointer ${
                            !n.read ? 'bg-amber-50 hover:bg-amber-100/70 border border-amber-200/80' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            {n.type === 'expiry' && (
                              <AlertTriangle className="w-4.5 h-4.5 text-rose-600 shrink-0 mt-0.5" />
                            )}
                            {n.type === 'escalation' && (
                              <Clock className="w-4.5 h-4.5 text-orange-600 shrink-0 mt-0.5" />
                            )}
                            {n.type === 'renewal' && (
                              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                            )}
                            {n.type === 'reminder' && (
                              <Bell className="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-slate-900">{n.title}</h4>
                                <span className="text-xs text-slate-400">{n.timestamp}</span>
                              </div>
                              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                                {n.message}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="pt-2 mt-1 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <button
                      onClick={() => {
                        setShowNotifications(false);
                        setCurrentTab('reminders');
                      }}
                      className="hover:text-[#2563EB] hover:underline cursor-pointer"
                    >
                      View Reminders
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          setShowNotifications(false);
                          setCurrentTab('settings');
                        }}
                        className="hover:text-[#2563EB] hover:underline cursor-pointer"
                      >
                        Alert Settings
                      </button>
                      <button
                        onClick={() => {
                          setShowNotifications(false);
                          setCurrentTab('about');
                        }}
                        className="text-[#2563EB] hover:underline cursor-pointer font-medium flex items-center gap-1"
                      >
                        About Us →
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Role Switcher */}
            <div className="relative">
              <button
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Current Session Role"
              >
                <span className="font-semibold text-xs sm:text-sm">{userRole}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showRoleMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50">
                  <div className="px-2.5 py-1 text-xs uppercase tracking-wider text-slate-400 font-bold">
                    Simulate Role
                  </div>
                  {roles.map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        setUserRole(r);
                        setShowRoleMenu(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                        userRole === r
                          ? 'bg-[#0B1528]/8 text-[#0B1528] font-bold border border-[#0B1528]/20'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* User Account Profile (when authenticated) or Login button */}
            {isAuthenticated && currentUser ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  id="navbar-profile-btn"
                  onClick={onOpenProfile}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-800 text-xs transition-all cursor-pointer group hover:shadow-2xs active:scale-95 whitespace-nowrap shrink-0"
                  title="View & Edit Profile"
                  aria-label="User Profile"
                >
                  <div className="w-6 h-6 rounded-lg bg-[#0B1528] text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                    {currentUser.name
                      ? currentUser.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()
                      : 'U'}
                  </div>
                  <span className="font-semibold max-w-[85px] sm:max-w-[120px] truncate text-slate-800">
                    {currentUser.name}
                  </span>
                </button>
              </div>
            ) : (
              onOpenAuth && (
                <button
                  id="navbar-login-btn"
                  onClick={() => onOpenAuth('login')}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-all duration-200 active:scale-95 cursor-pointer shadow-2xs whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Login</span>
                </button>
              )
            )}

            {/* Ask AI Assistant Button */}
            <button
              id="navbar-ask-ai-btn"
              onClick={onOpenAiAssistant}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-[#0B1528]/8 hover:bg-[#0B1528]/14 text-[#0B1528] border border-[#0B1528]/15 transition-all duration-200 active:scale-95 shadow-2xs cursor-pointer whitespace-nowrap shrink-0"
              title="AI Contract Assistant"
            >
              <Sparkles className="w-4 h-4 text-[#C84B31]" />
              <span>Ask AI</span>
            </button>

            {/* Quick Add Contract CTA */}
            {userRole !== 'Viewer' && (
              <button
                id="navbar-add-contract-btn"
                onClick={onOpenAddContract}
                className="hidden sm:flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl bg-[#C84B31] hover:bg-[#b03e26] text-white transition-all duration-200 active:scale-95 cursor-pointer shadow-xs whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{t.addContract}</span>
              </button>
            )}

            {/* About Us Icon-Only Button */}
            <button
              id="navbar-about-us-btn"
              onClick={() => setCurrentTab('about')}
              aria-label="About Us"
              title="About Us - Company Mission, Architecture & Features"
              className={`p-2 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer flex items-center justify-center border shrink-0 shadow-2xs ${
                currentTab === 'about'
                  ? 'bg-[#0B1528] text-white border-[#0B1528]'
                  : 'text-slate-600 hover:text-[#0B1528] hover:bg-slate-100 border-slate-200 bg-white'
              }`}
            >
              <Info className={`w-4.5 h-4.5 ${currentTab === 'about' ? 'text-[#E8836B]' : ''}`} />
            </button>

            {/* Settings Icon-Only Button */}
            <button
              id="navbar-settings-btn"
              onClick={() => setCurrentTab('settings')}
              aria-label="Settings"
              title="Settings - Organization, Languages, Notifications & Escalations"
              className={`p-2 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer flex items-center justify-center border shrink-0 shadow-2xs ${
                currentTab === 'settings'
                  ? 'bg-[#0B1528] text-white border-[#0B1528]'
                  : 'text-slate-600 hover:text-[#0B1528] hover:bg-slate-100 border-slate-200 bg-white'
              }`}
            >
              <SettingsIcon className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
