import React from 'react';
import {
  ShieldCheck,
  Award,
  Globe2,
  Clock,
  ArrowRight,
  FileCheck2,
  Lock,
  Building2,
  Sparkles,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';

interface AboutViewProps {
  t: TranslationDictionary;
  onGetStarted: () => void;
  onExploreContracts: () => void;
}

export const AboutView: React.FC<AboutViewProps> = ({
  t: _t,
  onGetStarted,
  onExploreContracts,
}) => {
  return (
    <div className="w-full pb-20 text-[#0F172A]">
      {/* Header Banner — Deep Executive Navy */}
      <section className="bg-[#0B1528] text-white py-16 sm:py-20 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden border-b border-slate-800">
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff10_1px,transparent_1px)] [background-size:22px_22px] pointer-events-none" />
        <div className="max-w-3xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-300 mb-4">
            <ShieldCheck className="w-4 h-4 text-[#E8836B]" />
            <span>About Contractly</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4 text-balance">
            Protecting Enterprises From The High Cost of Missed Renewals
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
            Contractly was built to replace brittle spreadsheets with automated expiry tracking,
            structured notice window monitoring, and multi-tier escalations across modern Indian enterprises.
          </p>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 space-y-12">
        {/* The Problem & Our Mission */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#C84B31]">
              Our Mission
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2 mb-4 text-balance">
              Eliminating Unwanted Auto-Renewals &amp; Compliance Drift
            </h2>
            <p className="text-slate-700 text-sm leading-relaxed mb-4">
              Over 65% of mid-to-large enterprises report having at least one critical vendor
              contract unexpectedly auto-renew at higher rates simply because the 30-day or 60-day notice
              deadline was overlooked in a spreadsheet.
            </p>
            <p className="text-slate-600 text-sm leading-relaxed">
              Contractly provides centralized visibility, auditable workflows, and automated alerts that
              progress from responsible project leads to department heads and executive management.
            </p>
          </div>
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Pre-Emptive 90-Day Warning Schedules
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Calculates exact notice cutoff dates rather than just expiry dates.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  3-Tier Escalation Hierarchy
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Ensures no renewal slips through when personnel change or take leave.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
                <Globe2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  English Standard with Multilingual Choice
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Operates in English by default, with instant switching to 22 Indian languages.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Architectural Pillars */}
        <div>
          <div className="text-center max-w-xl mx-auto mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#C84B31]">
              Core Architecture
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1">
              Built on Modern Standards
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Building2,
                title: 'Multi-Company Support',
                desc: 'Partition contracts across parent entities, subsidiaries, and joint ventures securely.',
              },
              {
                icon: Lock,
                title: 'Role-Based Access',
                desc: 'Granular Admin, Manager, Employee, Analyst, and Viewer permissions with audit trails.',
              },
              {
                icon: FileCheck2,
                title: 'OCR Document Vault',
                desc: 'Parse key terms, dates, and liability caps from uploaded PDF agreements automatically.',
              },
              {
                icon: Sparkles,
                title: 'AI Notice Drafting',
                desc: 'Generate formal renegotiation and termination notices in English and regional languages.',
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 text-[#0B1528] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mb-1.5">{pillar.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* CTA Bar */}
        <div className="p-8 rounded-2xl bg-[#0B1528] text-white border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
          <div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-white">
              Ready to streamline your contracts?
            </h3>
            <p className="text-slate-300 text-xs sm:text-sm mt-1">
              Start by viewing active agreements or setting up automated reminders.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onGetStarted}
              className="px-5 py-2.5 rounded-xl bg-[#C84B31] hover:bg-[#b03e26] text-white text-xs font-semibold tracking-wider uppercase transition-all flex items-center gap-2 cursor-pointer shadow-sm whitespace-nowrap"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onExploreContracts}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              View Contracts
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
