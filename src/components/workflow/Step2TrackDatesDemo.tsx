import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, FileSearch, Clock, ArrowRight } from 'lucide-react';

interface StepDemoProps {
  beatIndex: number;
  reducedMotion: boolean;
  onSelectBeat: (beat: number) => void;
}

const DEC_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

const PORTFOLIO_STATUS_ITEMS = [
  {
    name: 'ABC Services Agreement',
    expiry: '31 Dec 2026',
    daysLeft: '30 days',
    tier: 'Attention',
    tierColor: 'text-[#9A5B13]',
  },
  {
    name: 'Annual Security Audit',
    expiry: '14 Dec 2026',
    daysLeft: '14 days',
    tier: 'Urgent',
    tierColor: 'text-[#9F2D20]',
  },
  {
    name: 'Mumbai Office Lease',
    expiry: '30 Jun 2027',
    daysLeft: '211 days',
    tier: 'Safe',
    tierColor: 'text-[#1D4B2C]',
  },
];

export const Step2TrackDatesDemo: React.FC<StepDemoProps> = ({
  beatIndex,
  reducedMotion,
  onSelectBeat,
}) => {
  const [countdownDays, setCountdownDays] = useState<90 | 60 | 30>(90);
  const dur = reducedMotion ? 0.01 : 0.4;

  useEffect(() => {
    if (beatIndex !== 2) {
      setCountdownDays(beatIndex >= 3 ? 30 : 90);
      return;
    }
    if (reducedMotion) {
      setCountdownDays(30);
      return;
    }
    setCountdownDays(90);
    const t1 = window.setTimeout(() => setCountdownDays(60), 950);
    const t2 = window.setTimeout(() => setCountdownDays(30), 1950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [beatIndex, reducedMotion]);

  return (
    <div className="relative h-full min-h-[380px] sm:min-h-[410px] flex flex-col justify-between p-4 sm:p-6 bg-white select-none overflow-hidden">
      <AnimatePresence mode="wait">
        {/* Beats 0 & 1: Scanning Document & Highlighting Extracted Dates */}
        {beatIndex <= 1 && (
          <motion.div
            key="scan-extract"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#ECEAE3]">
              <div className="flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-[#0B1528]" />
                <span className="text-sm font-semibold text-[#0F172A]">
                  ABC_Services_Agreement.pdf
                </span>
              </div>
              <span className="text-xs text-[#64748B]">
                {beatIndex === 0 ? 'Reading agreement dates' : '3 key dates identified'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 flex-1 items-stretch">
              {/* Document Preview with Subtle Scan Line */}
              <div className="sm:col-span-7 relative rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-4 overflow-hidden flex flex-col justify-between">
                <div className="space-y-2.5 text-xs leading-relaxed text-[#475569]">
                  <div className="text-[11px] font-semibold text-[#0F172A]">
                    Section 4 · Term &amp; Renewal Schedule
                  </div>
                  <p>
                    This Master Services Agreement takes effect on{' '}
                    <span
                      className={`px-1 py-0.5 rounded transition-colors duration-300 font-medium tabular-nums ${
                        beatIndex === 1
                          ? 'bg-[#E2E8F4] text-[#0B1528]'
                          : 'text-[#0F172A]'
                      }`}
                    >
                      01 Jan 2026
                    </span>{' '}
                    and governs enterprise cloud support services between both parties.
                  </p>
                  <p>
                    Unless renewed in writing, this agreement expires on{' '}
                    <span
                      className={`px-1 py-0.5 rounded transition-colors duration-300 font-semibold tabular-nums ${
                        beatIndex === 1
                          ? 'bg-[#FCEAD9] text-[#8C4510]'
                          : 'text-[#0F172A]'
                      }`}
                    >
                      31 Dec 2026
                    </span>
                    .
                  </p>
                  <p>
                    Written renewal or non-renewal notice is required at least{' '}
                    <span
                      className={`px-1 py-0.5 rounded transition-colors duration-300 font-medium tabular-nums ${
                        beatIndex === 1
                          ? 'bg-[#E2E8F4] text-[#0B1528]'
                          : 'text-[#0F172A]'
                      }`}
                    >
                      60 days prior
                    </span>{' '}
                    (cutoff: 01 Nov 2026).
                  </p>
                </div>

                {/* Compositor-only scan line during Beat 0 */}
                {beatIndex === 0 && !reducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ y: 0, opacity: 0.9 }}
                    animate={{ y: [0, 148, 0] }}
                    transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute left-0 right-0 top-4 h-0.5 bg-[#0B1528]/55 shadow-[0_0_12px_rgba(11,21,40,0.28)]"
                  />
                )}

                <div className="pt-3 mt-3 border-t border-[#ECEAE3] text-[11px] text-[#64748B] flex items-center justify-between">
                  <span>Page 2 of 14</span>
                  <span>Clause 4.1 – 4.3</span>
                </div>
              </div>

              {/* Extracted Structured Dates Panel */}
              <div className="sm:col-span-5 flex flex-col justify-between gap-2.5">
                {[
                  { label: 'Start Date', value: '01 Jan 2026', note: 'Active term' },
                  { label: 'Expiration Date', value: '31 Dec 2026', note: 'Tracked on calendar' },
                  { label: 'Notice Cutoff', value: '01 Nov 2026', note: '60-day window' },
                ].map((item, idx) => (
                  <motion.button
                    key={item.label}
                    type="button"
                    onClick={() => onSelectBeat(2)}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 10 }}
                    animate={{
                      opacity: beatIndex === 1 ? 1 : 0.45,
                      x: 0,
                    }}
                    transition={{
                      duration: dur,
                      delay: beatIndex === 1 && !reducedMotion ? idx * 0.15 : 0,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="w-full text-left rounded-xl border border-[#E5E3DC] bg-white p-3 hover:border-[#0B1528]/35 transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] text-[#64748B]">{item.label}</div>
                    <div className="text-sm font-semibold text-[#0F172A] tabular-nums mt-0.5">
                      {item.value}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-0.5">{item.note}</div>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Beat 2: Visual Calendar Placement + Live 90 -> 60 -> 30 Day Countdown */}
        {beatIndex === 2 && (
          <motion.div
            key="calendar-countdown"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#ECEAE3]">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0B1528]" />
                <span className="text-sm font-semibold text-[#0F172A]">
                  December 2026 · Renewal Calendar
                </span>
              </div>
              <span className="text-xs text-[#64748B] tabular-nums">Dec 31 pinned</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 flex-1 items-center">
              {/* Mini Month Grid */}
              <div className="sm:col-span-7 rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5">
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[#64748B] mb-2">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {/* Dec 2026 starts on Tuesday (2 leading blanks) */}
                  <div />
                  <div />
                  {DEC_DAYS.map((day) => {
                    const isExpiry = day === 31;
                    const isMidMilestone = day === 15;
                    return (
                      <motion.div
                        key={day}
                        animate={
                          isExpiry && !reducedMotion
                            ? { scale: [0.85, 1.08, 1] }
                            : { scale: 1 }
                        }
                        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                        className={`h-7 rounded-md flex items-center justify-center text-[11px] tabular-nums ${
                          isExpiry
                            ? 'bg-[#0B1528] text-white font-semibold'
                            : isMidMilestone
                              ? 'bg-[#EDEAE2] text-[#0F172A] font-medium'
                              : 'text-[#475569]'
                        }`}
                      >
                        {day}
                      </motion.div>
                    );
                  })}
                </div>
                <div className="mt-2.5 pt-2 border-t border-[#E8E5DD] flex items-center justify-between text-[11px] text-[#475569]">
                  <span>31 Dec · ABC Services Expiry</span>
                  <ArrowRight className="w-3 h-3 text-[#64748B]" />
                </div>
              </div>

              {/* Dynamic Countdown Panel: 90 -> 60 -> 30 */}
              <div className="sm:col-span-5 flex flex-col justify-between gap-3 h-full">
                <div className="rounded-xl border border-[#E5E3DC] bg-white p-4 flex-1 flex flex-col justify-center">
                  <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                    <Clock className="w-3.5 h-3.5 text-[#0B1528]" />
                    <span>Time Remaining</span>
                  </div>

                  <div className="mt-2 flex items-baseline gap-2">
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={countdownDays}
                        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: reducedMotion ? 0.01 : 0.28 }}
                        className="font-serif text-5xl font-semibold text-[#0B1528] tabular-nums leading-none"
                      >
                        {countdownDays}
                      </motion.span>
                    </AnimatePresence>
                    <span className="text-sm text-[#475569]">days left</span>
                  </div>

                  {/* Milestone Progression 90 -> 60 -> 30 */}
                  <div className="mt-4 flex items-center gap-2 text-xs tabular-nums">
                    {([90, 60, 30] as const).map((stepVal, idx) => (
                      <React.Fragment key={stepVal}>
                        <span
                          className={
                            countdownDays === stepVal
                              ? 'font-semibold text-[#0B1528]'
                              : 'text-[#94A3B8]'
                          }
                        >
                          {stepVal}d
                        </span>
                        {idx < 2 && <span className="text-[#CBD5E1]">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectBeat(3)}
                  className="w-full py-2 px-3 rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] hover:bg-[#F2F0EA] text-xs font-medium text-[#0F172A] transition-colors cursor-pointer text-center"
                >
                  View Categorized Deadlines
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Beat 3: Categorized Upcoming Expiration Dashboard */}
        {beatIndex >= 3 && (
          <motion.div
            key="categorized-dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#ECEAE3]">
              <div>
                <div className="text-sm font-semibold text-[#0F172A]">
                  Upcoming Expirations by Status
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  Automatically categorized by days remaining
                </div>
              </div>
              <span className="text-xs font-medium text-[#0B1528] tabular-nums">
                Q4 2026
              </span>
            </div>

            {/* 3 Clean Summary Counters (No Pill Clutter) */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Urgent (< 15d)', count: '1', tone: 'text-[#9F2D20]' },
                { label: 'Attention (30d)', count: '1', tone: 'text-[#9A5B13]' },
                { label: 'Safe (> 60d)', count: '1', tone: 'text-[#1D4B2C]' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] px-3 py-2.5"
                >
                  <div className={`font-serif text-2xl font-semibold tabular-nums ${stat.tone}`}>
                    {stat.count}
                  </div>
                  <div className="text-[11px] text-[#5C6470] mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Upcoming List */}
            <div className="divide-y divide-[#F1EFE9] flex-1">
              {PORTFOLIO_STATUS_ITEMS.map((item, idx) => (
                <motion.div
                  key={item.name}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: dur,
                    delay: reducedMotion ? 0 : idx * 0.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`py-2.5 flex items-center justify-between gap-3 ${
                    item.name === 'ABC Services Agreement'
                      ? 'bg-[#F8FAFD] -mx-2 px-2 rounded-lg'
                      : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F172A] truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-[#64748B] tabular-nums">
                      Expires {item.expiry}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`text-xs font-semibold tabular-nums ${item.tierColor}`}>
                      {item.daysLeft} · {item.tier}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
