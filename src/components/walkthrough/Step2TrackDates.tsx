import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { FileSearch, Calendar, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface StepProps {
  phase: number; // 0 | 1 | 2 | 3
  reducedMotion: boolean;
}

const CALENDAR_DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

const TRACKED_CONTRACTS = [
  {
    name: 'ABC Services Agreement',
    date: 'Jan 14, 2027',
    days: 30,
    category: 'Expiring Soon',
    tone: 'text-amber-800',
  },
  {
    name: 'Northstar Cloud Hosting',
    date: 'Mar 04, 2027',
    days: 79,
    category: 'Notice Upcoming',
    tone: 'text-[#0F172A]',
  },
  {
    name: 'Meridian Security Audit',
    date: 'Jun 18, 2027',
    days: 185,
    category: 'Healthy',
    tone: 'text-emerald-700',
  },
];

export const Step2TrackDates: React.FC<StepProps> = ({ phase, reducedMotion }) => {
  const [countdownDays, setCountdownDays] = useState<number>(90);

  useEffect(() => {
    if (phase < 3) {
      setCountdownDays(90);
      return;
    }
    if (reducedMotion) {
      setCountdownDays(30);
      return;
    }
    setCountdownDays(90);
    const t1 = window.setTimeout(() => setCountdownDays(60), 650);
    const t2 = window.setTimeout(() => setCountdownDays(30), 1350);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [phase, reducedMotion]);

  const highlightDates = phase >= 1;
  const calendarSynced = phase >= 2;
  const showDashboard = phase >= 3;

  return (
    <div className="h-full min-h-[380px] sm:min-h-[420px] flex flex-col justify-between gap-4 select-none">
      {/* Upper Split: Document Scanner (Left) + Visual Calendar & Countdown (Right) */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
        {/* Document Scanning Panel */}
        <div className="sm:col-span-6 relative rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-3.5 overflow-hidden">
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-200/80">
            <div className="flex items-center gap-1.5 min-w-0">
              <FileSearch className="w-3.5 h-3.5 text-[#0F172A] shrink-0" />
              <span className="text-xs font-semibold text-[#0F172A] truncate">
                ABC_Services_Agreement.pdf
              </span>
            </div>
            <span className="text-[11px] text-slate-500 shrink-0">
              {phase === 0 ? 'Scanning' : 'Dates read'}
            </span>
          </div>

          {/* Optical Scan Beam (Phase 0) */}
          {phase === 0 && !reducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ y: 0, opacity: 0.85 }}
              animate={{ y: [0, 148, 0] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute left-2 right-2 top-11 h-0.5 bg-[#0F172A] shadow-[0_0_12px_2px_rgba(15,23,42,0.28)] z-10"
            />
          )}

          {/* Realistic Contract Excerpt with Highlighted Dates */}
          <div className="space-y-2 text-[11px] leading-relaxed text-slate-600 font-normal">
            <p className="text-slate-800 font-medium">Section 2. Term &amp; Renewal</p>
            <p>
              This Agreement commences on{' '}
              <motion.span
                animate={{
                  backgroundColor: highlightDates ? 'rgba(226, 232, 240, 0.95)' : 'rgba(226, 232, 240, 0)',
                }}
                transition={{ duration: reducedMotion ? 0.01 : 0.35 }}
                className="px-1 py-0.5 rounded font-semibold text-[#0F172A] tabular-nums"
              >
                Jan 15, 2026
              </motion.span>{' '}
              and continues in effect until the Expiration Date of{' '}
              <motion.span
                animate={{
                  backgroundColor: highlightDates ? 'rgba(254, 243, 199, 1)' : 'rgba(254, 243, 199, 0)',
                }}
                transition={{ duration: reducedMotion ? 0.01 : 0.35, delay: reducedMotion ? 0 : 0.18 }}
                className="px-1 py-0.5 rounded font-semibold text-[#0F172A] tabular-nums"
              >
                Jan 14, 2027
              </motion.span>
              .
            </p>
            <p>
              Either party may deliver written non-renewal notice at least{' '}
              <motion.span
                animate={{
                  backgroundColor: highlightDates ? 'rgba(224, 242, 254, 1)' : 'rgba(224, 242, 254, 0)',
                }}
                transition={{ duration: reducedMotion ? 0.01 : 0.35, delay: reducedMotion ? 0 : 0.35 }}
                className="px-1 py-0.5 rounded font-semibold text-[#0F172A] tabular-nums"
              >
                60 days
              </motion.span>{' '}
              prior to expiration.
            </p>
          </div>

          {/* Extracted Metadata Footer */}
          <motion.div
            initial={false}
            animate={{ opacity: highlightDates ? 1 : 0.35 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.3 }}
            className="mt-3 pt-2.5 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-600 tabular-nums"
          >
            <span>Notice cutoff: Nov 15</span>
            <span className="font-medium text-[#0F172A]">3 dates extracted</span>
          </motion.div>
        </div>

        {/* Visual Calendar & Countdown Panel */}
        <div className="sm:col-span-6 rounded-xl border border-slate-200/90 bg-white p-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                <Calendar className="w-3.5 h-3.5 text-[#0F172A]" />
                <span>January 2027</span>
              </div>
              <span className="text-[11px] text-slate-500">
                {calendarSynced ? 'Deadline plotted' : 'Awaiting dates'}
              </span>
            </div>

            {/* Compact Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-slate-400 mb-1">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={`${d}-${i}`}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] tabular-nums">
              {CALENDAR_DAYS.map((day) => {
                const isExpiry = day === 14 && calendarSynced;
                const isNotice = day === 7 && calendarSynced;
                return (
                  <motion.div
                    key={day}
                    animate={
                      isExpiry
                        ? {
                            scale: reducedMotion ? 1 : [0.85, 1.12, 1],
                            backgroundColor: '#0F172A',
                            color: '#FFFFFF',
                          }
                        : {
                            scale: 1,
                            backgroundColor: isNotice ? '#FEF3C7' : 'transparent',
                            color: isNotice ? '#92400E' : '#475569',
                          }
                    }
                    transition={{ duration: reducedMotion ? 0.01 : 0.4 }}
                    className="h-6 rounded-md flex items-center justify-center font-medium"
                  >
                    {day}
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Live Countdown Step-down: 90 → 60 → 30 days */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <Clock className="w-3.5 h-3.5 text-[#0F172A]" />
              <span>Countdown</span>
            </div>
            <div className="flex items-center gap-2 text-xs tabular-nums">
              {[90, 60, 30].map((val) => {
                const isCurrent = showDashboard && countdownDays === val;
                return (
                  <span
                    key={val}
                    className={`transition-colors duration-200 ${
                      isCurrent
                        ? 'font-bold text-[#0F172A] underline decoration-[#C84B31] decoration-2 underline-offset-4'
                        : 'text-slate-400'
                    }`}
                  >
                    {val}d
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Expiration Status Board */}
      <motion.div
        initial={false}
        animate={{ opacity: showDashboard ? 1 : 0.55 }}
        transition={{ duration: reducedMotion ? 0.01 : 0.35 }}
        className="rounded-xl border border-slate-200/90 bg-white overflow-hidden"
      >
        <div className="px-3.5 py-2 bg-[#F8FAFC] border-b border-slate-200/80 flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#0F172A]">Upcoming Expiration Schedule</span>
          <span className="text-slate-500 tabular-nums">
            ABC Services · {showDashboard ? `${countdownDays} days left` : 'Calculating'}
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {TRACKED_CONTRACTS.map((item, idx) => (
            <div
              key={item.name}
              className={`px-3.5 py-2 flex items-center justify-between gap-3 text-xs ${
                idx === 0 && showDashboard ? 'bg-amber-50/50' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {idx === 0 ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <span className="font-medium text-slate-800 truncate">{item.name}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 tabular-nums text-[11px]">
                <span className="hidden sm:inline text-slate-500">{item.date}</span>
                <span className={`font-semibold ${item.tone}`}>
                  {idx === 0 && showDashboard ? `${countdownDays}d · ${item.category}` : `${item.days}d · ${item.category}`}
                </span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};
