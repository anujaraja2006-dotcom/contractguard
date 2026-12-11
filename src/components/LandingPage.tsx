import React from 'react';
import {
  Bell,
  Calendar,
  FileText,
  ShieldCheck,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  Lock,
  Globe2,
  Check,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { IndianLanguage, SUPPORTED_LANGUAGES } from '../i18n/languages';
import { LanguageCode } from '../types';
import { FeaturedModulesCarousel } from './FeaturedModulesCarousel';
import { ThankYouSection } from './ThankYouSection';

interface LandingPageProps {
  t: TranslationDictionary;
  currentLanguage: IndianLanguage;
  onSelectLanguage: (code: LanguageCode) => void;
  onOpenLanguageModal: () => void;
  onGetStarted: () => void;
  onExploreContracts: () => void;
  onNavigateTab?: (tabId: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  t,
  currentLanguage,
  onSelectLanguage,
  onOpenLanguageModal,
  onGetStarted,
  onExploreContracts,
  onNavigateTab,
}) => {
  // Common popular Indian languages for quick single-click choice
  const featuredLanguages: LanguageCode[] = [
    'en',
    'hi',
    'ta',
    'te',
    'bn',
    'mr',
    'gu',
    'kn',
    'ml',
    'pa',
    'ur',
    'as',
  ];

  return (
    <div className="w-full">
      {/* 1. HERO SECTION — Full-Bleed Sunlit Modern Interior with Editorial Contract Guard Foreground */}
      <section className="relative min-h-[88vh] lg:min-h-[90vh] w-full flex items-center overflow-hidden bg-[#F5F0E8] border-b border-[#E6DFD3]">
        {/* Full-Width Luxury Plant-Filled Interior Background Photograph */}
        <div className="absolute inset-0 z-0 pointer-events-none select-none bg-gradient-to-br from-[#F3ECE2] via-[#E8DFD1] to-[#D6CCBC]">
          <img
            src="/src/assets/images/hero_luxury_plant_interior_1795364888499.jpg"
            alt="Sunlit modern interior lounge with lush indoor greenery, beige linen sofa, and natural oak coffee table"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center lg:object-[68%_center]"
          />

          {/* Subtle Warm Transparent Scrim — Keeps Interior Luminous While Ensuring Crisp Foreground Contrast */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#F6F1E9]/92 via-[#F6F1E9]/72 to-[#1C1917]/12" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#F6F1E9]/78 via-[#F6F1E9]/55 to-[#F6F1E9]/82 lg:from-[#F6F1E9]/18 lg:via-transparent lg:to-[#F6F1E9]/32" />
        </div>

        {/* Foreground Editorial Content Container */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-6 sm:px-10 lg:px-12 py-20 sm:py-28">
          <div className="max-w-2xl text-left">
            {/* Small Top Heading — Exact Wording */}
            <p className="font-sans text-xs sm:text-[13px] font-semibold uppercase tracking-[0.2em] text-[#0B1528]/80 mb-5 sm:mb-6 animate-fade-in-up">
              CONTRACT GUARD &nbsp;&middot;&nbsp; SMART RENEWAL &amp; GOVERNANCE
            </p>

            {/* Dominant Editorial Serif Headlines — Exact Wording */}
            <h1 className="font-serif font-semibold tracking-tight text-balance animate-fade-in-up [animation-delay:110ms]">
              <span className="block text-5xl sm:text-6xl lg:text-[4.75rem] leading-[1.03] text-[#0B1528]">
                Contract Guard
              </span>
              <span className="block text-5xl sm:text-6xl lg:text-[4.75rem] leading-[1.05] text-[#D94B32] mt-1 sm:mt-1.5">
                Never Miss a Renewal.
              </span>
            </h1>

            {/* Description — Exact Wording */}
            <p className="font-sans text-[#1E293B] text-base sm:text-lg lg:text-[1.1875rem] font-normal leading-relaxed max-w-xl mt-6 sm:mt-7 animate-fade-in-up [animation-delay:210ms]">
              Manage contracts, track important dates, and receive timely reminders — all in one place.
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mt-8 sm:mt-10 animate-fade-in-up [animation-delay:310ms]">
              <button
                type="button"
                onClick={onGetStarted}
                className="group px-8 py-4 rounded-xl bg-[#D94B32] hover:bg-[#C13E27] text-white font-sans text-sm font-semibold tracking-[0.12em] uppercase transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-sm hover:shadow-md flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>GET STARTED</span>
                <span
                  aria-hidden="true"
                  className="text-base leading-none transition-transform duration-200 group-hover:translate-x-1"
                >
                  &rarr;
                </span>
              </button>

              <button
                type="button"
                onClick={onExploreContracts}
                className="px-7 py-4 rounded-xl bg-white/75 hover:bg-white/95 text-[#0B1528] border border-[#0B1528]/20 hover:border-[#0B1528]/40 backdrop-blur-md font-sans text-sm sm:text-[15px] font-medium tracking-wide transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] text-center cursor-pointer whitespace-nowrap shrink-0"
              >
                Explore Features &amp; Modules
              </button>
            </div>

            {/* Thin Horizontal Divider & Bottom Feature Highlights Row */}
            <div className="mt-12 sm:mt-14 pt-6 sm:pt-7 border-t border-[#0B1528]/15 animate-fade-in-up [animation-delay:410ms]">
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3 font-sans text-xs sm:text-sm font-medium text-[#0B1528]/85">
                <div className="flex items-center gap-2.5 whitespace-nowrap">
                  <Bell className="w-4 h-4 text-[#D94B32] shrink-0" strokeWidth={1.65} />
                  <span>Multi-Tier Escalation Alerts</span>
                </div>
                <div className="flex items-center gap-2.5 whitespace-nowrap">
                  <Globe2 className="w-4 h-4 text-[#0B1528]/75 shrink-0" strokeWidth={1.65} />
                  <span>23 Indian Languages</span>
                </div>
                <div className="flex items-center gap-2.5 whitespace-nowrap">
                  <Lock className="w-4 h-4 text-[#0B1528]/75 shrink-0" strokeWidth={1.65} />
                  <span>256-Bit Encrypted RBAC</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED MODULES CAROUSEL (Corporate Workspace Background & 7 Intelligence Modules) */}
      <FeaturedModulesCarousel
        onNavigateTab={(tabId) => (onNavigateTab ? onNavigateTab(tabId) : onExploreContracts())}
      />

      {/* 2. SECTION — WHY CONTRACTLY (Editorial Asymmetric Layout) */}
      <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Text Column */}
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-[#D94B32]">
              Why Contractly
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F172A] leading-tight tracking-tight text-balance">
              Your contracts deserve more than a spreadsheet.
            </h2>
            <p className="text-slate-600 text-lg sm:text-xl leading-relaxed">
              Spreadsheets fail when renewal dates shift, employees leave, or notice periods are
              buried in 60-page PDF agreements. Contractly proactively calculates notice deadlines,
              detects expiry risks, and triggers automated escalations.
            </p>

            <div className="space-y-5 pt-2">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-emerald-100/80 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Proactive Notice Period Tracking
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 mt-1 leading-relaxed">
                    Never get locked into an unwanted auto-renewal because a 30-day notice window
                    slipped by unnoticed.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-amber-100/80 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Multi-Level Escalation Engine
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 mt-1 leading-relaxed">
                    Level 1 alerts responsible employees. If unacknowledged, alerts automatically
                    escalate to managers and executive administrators.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-teal-100/80 text-teal-800 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Multilingual By Choice
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 mt-1 leading-relaxed">
                    Operates in English by default. Switch easily at any time into any of 22 Indian
                    regional languages (including full RTL support for Urdu and Sindhi).
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Editorial Image with Curved Shape */}
          <div className="lg:col-span-6 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div className="overflow-hidden rounded-[2.5rem] border border-slate-200 shadow-xl bg-gradient-to-br from-[#0B1528] to-[#16243D]">
                <img
                  src="/src/assets/images/hero_contract_governance_bg_1795361675966.jpg"
                  alt="Executive boardroom contract agreement and governance workspace"
                  referrerPolicy="no-referrer"
                  className="w-full h-[440px] sm:h-[500px] object-cover hover:scale-105 transition-transform duration-700"
                />
              </div>
              {/* Floating Stat Badge */}
              <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-2xl shadow-xl border border-slate-200 max-w-[260px] hidden sm:block">
                <div className="flex items-center gap-2 text-[#C84B31] text-xs sm:text-sm font-bold uppercase tracking-wider mb-1">
                  <Sparkles className="w-4 h-4" />
                  <span>Renewal Precision</span>
                </div>
                <div className="font-serif text-4xl font-bold text-[#0F172A] tabular-nums">100%</div>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Zero missed notice windows across all monitored portfolios.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SECTION — HOW IT WORKS (Numbered Process 01 to 04) */}
      <section className="py-20 bg-[#F1F5F9] border-y border-slate-200 overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-widest text-[#C84B31]">
              Seamless Workflow
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#0F172A] mt-2">
              How Contractly Works
            </h2>
            <p className="text-slate-600 text-base sm:text-lg mt-3">
              A structured lifecycle that protects your enterprise from surprise renewals and
              regulatory penalties.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                number: '01',
                title: 'Add Your Contracts',
                desc: 'Upload agreements or enter details with custom fields, departments, notice periods, and counterparties.',
                floatClass: 'workflow-card-float-1',
              },
              {
                number: '02',
                title: 'Track Important Dates',
                desc: 'Automated calculation of days remaining, notice deadlines, and portfolio risk classifications.',
                floatClass: 'workflow-card-float-2',
              },
              {
                number: '03',
                title: 'Get Timely Reminders',
                desc: 'Configurable alerts sent at 90, 60, 30, 15, 7, and 1 day before expiry with multi-tier escalation.',
                floatClass: 'workflow-card-float-3',
              },
              {
                number: '04',
                title: 'Renew With Confidence',
                desc: 'Follow the Review → Negotiation → Approval workflow and preserve complete historical audit logs.',
                floatClass: 'workflow-card-float-4',
              },
            ].map((step) => (
              <div
                key={step.number}
                className={`workflow-card-float ${step.floatClass} h-full`}
              >
                <div className="workflow-card-surface bg-white p-7 rounded-2xl border border-slate-200 shadow-xs h-full flex flex-col justify-between">
                  <div>
                    <div className="font-serif text-5xl font-light text-slate-400 mb-4">
                      {step.number}
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-2">{step.title}</h3>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. ANIMATED SECTION — KEY CAPABILITIES */}
      <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-[#D94B32] mb-2">
            Enterprise Capabilities
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#0F172A] mt-1 text-balance">
            Built for Modern Enterprise Operations
          </h2>
          <p className="text-slate-600 text-base sm:text-lg mt-3">
            Engineered with deep compliance logic, automated escalation matrices, and bank-grade security to safeguard agreements across your entire portfolio.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {[
            {
              icon: FileText,
              title: 'Contract Management',
              badge: 'Full Lifecycle CRUD',
              badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
              iconBg: 'bg-blue-500/10 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
              hoverBorder: 'hover:border-blue-300',
              desc: 'Complete lifecycle contract tracking with flexible classifications, custom PO metadata, auto-renewal evergreen toggles, and payment frequencies.',
            },
            {
              icon: Bell,
              title: 'Renewal Reminders',
              badge: 'Multi-Tier Escalations',
              badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
              iconBg: 'bg-amber-500/10 text-amber-600 group-hover:bg-amber-600 group-hover:text-white',
              hoverBorder: 'hover:border-amber-300',
              desc: 'Automated 6-stage reminder alerts scheduled at 90, 60, 30, 15, 7, and 1 day prior to expiry with multi-tier escalation across Email, In-App, and WhatsApp.',
            },
            {
              icon: TrendingUp,
              title: 'Executive Dashboard',
              badge: 'Real-Time Telemetry',
              badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
              iconBg: 'bg-emerald-500/10 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
              hoverBorder: 'hover:border-emerald-300',
              desc: 'Live animated telemetry tracking portfolio financial exposure, compliance rates, active risk matrices, and interactive monthly renewal charts.',
            },
            {
              icon: Calendar,
              title: 'Renewal Calendar',
              badge: 'Interactive Schedule',
              badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
              iconBg: 'bg-purple-500/10 text-purple-600 group-hover:bg-purple-600 group-hover:text-white',
              hoverBorder: 'hover:border-purple-300',
              desc: 'Full-page interactive Month, Week, and Day views mapping renewals, notice cutoffs, payment milestones, and department category filters.',
            },
            {
              icon: Lock,
              title: 'Secure Access & RBAC',
              badge: '256-Bit Encrypted',
              badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
              iconBg: 'bg-indigo-500/10 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white',
              hoverBorder: 'hover:border-indigo-300',
              desc: 'Role-Based Access Control (Admin, Manager, Employee, Analyst, Viewer) with secure multi-tenant isolation and complete immutable audit trails.',
            },
            {
              icon: ShieldCheck,
              title: 'AI OCR & Document Storage',
              badge: 'Automated Term OCR',
              badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
              iconBg: 'bg-teal-500/10 text-teal-600 group-hover:bg-teal-600 group-hover:text-white',
              hoverBorder: 'hover:border-teal-300',
              desc: 'Live camera scanner and document upload engine with AI term extraction: auto-fills Expiry Date, Renewal Terms, and counterparty records directly into new contracts.',
            },
          ].map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={idx}
                className={`bg-white p-7 sm:p-8 rounded-2xl border border-slate-200 shadow-xs hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 group text-left relative overflow-hidden ${feature.hoverBorder}`}
              >
                {/* Subtle top accent line on hover */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-slate-300 to-transparent group-hover:via-[#D94B32] transition-all duration-500"></div>

                <div className="flex items-center justify-between mb-6">
                  <div
                    className={`w-13 h-13 rounded-2xl flex items-center justify-center transition-all duration-300 transform group-hover:scale-110 group-hover:rotate-3 shadow-xs ${feature.iconBg}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${feature.badgeColor}`}
                  >
                    {feature.badge}
                  </span>
                </div>

                <h3 className="font-serif text-2xl font-bold text-slate-900 mb-2.5 group-hover:text-[#0B1528] transition-colors">
                  {feature.title}
                </h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. INTERACTIVE MULTILINGUAL CHOICE SECTION (Choice to be Chosen) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-100/70 border-t border-slate-200">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 text-emerald-900 text-xs sm:text-sm font-bold uppercase tracking-wider mb-4">
            <Globe2 className="w-4 h-4 text-emerald-700" />
            <span>Multilingual By Choice</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-slate-900">
            English First, Multilingual on Demand
          </h2>
          <p className="text-slate-600 text-base sm:text-lg max-w-2xl mx-auto mt-3 mb-10">
            The platform defaults to standard business English. If you or your team members prefer,
            you can choose to switch into any of India’s 22 official Eighth Schedule regional languages anytime.
          </p>

          {/* Quick Choice Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 max-w-3xl mx-auto mb-8">
            {featuredLanguages.map((code) => {
              const lang = SUPPORTED_LANGUAGES.find((l) => l.code === code);
              if (!lang) return null;
              const isSelected = currentLanguage.code === code;
              return (
                <button
                  key={code}
                  onClick={() => onSelectLanguage(code)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B1528] text-white shadow-sm ring-2 ring-emerald-500/50'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className="font-bold">{lang.nativeName}</span>
                  <span className={`text-xs ${isSelected ? 'text-emerald-300' : 'text-slate-400'}`}>
                    ({lang.englishName})
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-300" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => onSelectLanguage('en')}
              className={`px-5 py-2.5 text-sm font-bold rounded-xl border transition-colors cursor-pointer ${
                currentLanguage.code === 'en'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Reset to English (Default)
            </button>
            <button
              onClick={onOpenLanguageModal}
              className="px-5 py-2.5 text-sm font-bold rounded-xl bg-slate-200/90 hover:bg-slate-300 text-slate-800 transition-colors cursor-pointer flex items-center gap-2"
            >
              <Globe2 className="w-4 h-4 text-slate-600" />
              <span>Browse All 23 Languages</span>
            </button>
          </div>
        </div>
      </section>

      {/* 6. FINAL CTA SECTION */}
      <section className="bg-[#0B1528] text-white py-24 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="max-w-3xl mx-auto relative z-10">
          <div className="w-14 h-14 rounded-full bg-white/10 text-[#E8836B] flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-4xl sm:text-6xl font-bold tracking-tight mb-5 text-white text-balance">
            Never let an important contract date pass unnoticed.
          </h2>
          <p className="text-slate-300 text-base sm:text-lg font-normal max-w-xl mx-auto mb-10 leading-relaxed">
            Gain immediate visibility over notice windows, counterparty terms, and renewal
            commitments with automated peace of mind.
          </p>
          <button
            onClick={onGetStarted}
            className="px-9 py-4 rounded-xl bg-[#D94B32] text-white hover:bg-[#C13E27] text-sm sm:text-base font-bold tracking-wider uppercase transition-all shadow-lg hover:shadow-xl cursor-pointer"
          >
            START MANAGING CONTRACTS
          </button>
        </div>
      </section>

      {/* 7. NEW THANK YOU SECTION (Full-viewport closing presentation slide) */}
      <ThankYouSection
        t={t}
        onBackToTop={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onExploreMore={onGetStarted}
      />
    </div>
  );
};
