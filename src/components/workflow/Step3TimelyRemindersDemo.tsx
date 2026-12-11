import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Calendar, Check, ArrowRight, FileText } from 'lucide-react';

interface StepDemoProps {
  beatIndex: number;
  reducedMotion: boolean;
  onSelectBeat: (beat: number) => void;
}

const REMINDER_MILESTONES = ['90d', '60d', '30d', '15d', '7d', '1d'];

const STAGED_NOTIFICATIONS = [
  {
    window: '90 days before',
    title: 'Early renewal planning open',
    meta: 'ABC Services Agreement · Sent 02 Oct 2026',
  },
  {
    window: '60 days before',
    title: 'Notice window milestone reached',
    meta: 'ABC Services Agreement · Sent 01 Nov 2026',
  },
];

export const Step3TimelyRemindersDemo: React.FC<StepDemoProps> = ({
  beatIndex,
  reducedMotion,
  onSelectBeat,
}) => {
  const dur = reducedMotion ? 0.01 : 0.4;
  const bellShouldRing = (beatIndex === 1 || beatIndex === 2) && !reducedMotion;

  return (
    <div className="relative h-full min-h-[380px] sm:min-h-[410px] flex flex-col justify-between p-4 sm:p-6 bg-white select-none overflow-hidden">
      {/* Top Bar with Approaching Date & Animated Bell */}
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#ECEAE3]">
        <div className="flex items-center gap-2.5">
          <Calendar className="w-4 h-4 text-[#0B1528]" />
          <div>
            <div className="text-sm font-semibold text-[#0F172A]">
              Automated Reminder Schedule
            </div>
            <div className="text-[11px] text-[#64748B] tabular-nums">
              Target expiry: 31 Dec 2026
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <motion.div
            animate={
              bellShouldRing
                ? { rotate: [0, -14, 14, -9, 9, -4, 0] }
                : { rotate: 0 }
            }
            transition={{ duration: 0.75, ease: 'easeInOut' }}
            className="w-8 h-8 rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] flex items-center justify-center text-[#0B1528]"
            aria-label="Notification alerts"
          >
            <Bell className="w-4 h-4" />
          </motion.div>
          <span className="text-xs font-medium text-[#0B1528] tabular-nums hidden sm:inline">
            {beatIndex === 0 ? 'Monitoring' : beatIndex === 3 ? 'Reviewed' : '3 alerts'}
          </span>
        </div>
      </div>

      {/* 6-Stage Reminder Horizon Strip (90, 60, 30, 15, 7, 1 day) */}
      <div className="my-3.5 rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] px-3.5 py-2.5">
        <div className="flex items-center justify-between text-[11px] text-[#64748B] mb-2">
          <span>Alert checkpoints before expiry</span>
          <span className="tabular-nums font-medium text-[#0B1528]">
            {beatIndex === 0 ? 'Approaching Dec 2026' : '30-day trigger active'}
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {REMINDER_MILESTONES.map((label, idx) => {
            const isActive = beatIndex >= 1 && idx <= 2;
            const isCurrent = beatIndex >= 2 && idx === 2;
            return (
              <div
                key={label}
                className={`py-1.5 rounded-md text-center text-xs tabular-nums transition-colors duration-300 ${
                  isCurrent
                    ? 'bg-[#0B1528] text-white font-semibold'
                    : isActive
                      ? 'bg-[#E3E9F4] text-[#0B1528] font-medium'
                      : 'bg-white border border-[#E8E5DD] text-[#64748B]'
                }`}
              >
                {label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Dynamic Notification / Review Stage */}
      <div className="flex-1 flex flex-col justify-between gap-2.5">
        <AnimatePresence mode="wait">
          {beatIndex < 3 ? (
            <motion.div
              key="notification-stream"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col justify-between gap-2.5"
            >
              {/* Prior Scheduled Alerts */}
              <div className="space-y-2">
                {STAGED_NOTIFICATIONS.map((item, idx) => (
                  <motion.div
                    key={item.window}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{
                      opacity: beatIndex === 0 ? 0.5 : 1,
                      y: 0,
                    }}
                    transition={{
                      duration: dur,
                      delay: beatIndex >= 1 && !reducedMotion ? idx * 0.22 : 0,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="rounded-lg border border-[#ECEAE3] bg-[#FAF9F6] px-3.5 py-2 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#0F172A] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[#64748B] truncate">{item.meta}</div>
                    </div>
                    <span className="text-[11px] text-[#64748B] tabular-nums whitespace-nowrap">
                      {item.window}
                    </span>
                  </motion.div>
                ))}
              </div>

              {/* Featured 30-Day Reminder Card */}
              <motion.div
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{
                  opacity: beatIndex >= 1 ? 1 : 0.35,
                  y: 0,
                }}
                transition={{
                  duration: dur,
                  delay: beatIndex === 1 && !reducedMotion ? 0.45 : 0,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`relative rounded-xl border p-4 transition-colors duration-300 ${
                  beatIndex >= 2
                    ? 'border-[#0B1528]/35 bg-[#F8FAFD]'
                    : 'border-[#E5E3DC] bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#9A5B13]">
                      30-Day Renewal Reminder · Email &amp; In-App
                    </div>
                    <p className="text-sm font-semibold text-[#0F172A] mt-1 leading-snug">
                      Reminder: Your ABC Services Agreement expires in 30 days.
                    </p>
                    <div className="text-[11px] text-[#5C6470] mt-1">
                      Owner: IT &amp; Infrastructure · Notice cutoff verified
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-[#E6E9F0] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#64748B] tabular-nums">
                    Due 31 Dec 2026
                  </span>
                  <div className="relative">
                    <motion.button
                      type="button"
                      onClick={() => onSelectBeat(3)}
                      animate={
                        beatIndex === 2 && !reducedMotion
                          ? { scale: [1, 0.96, 1] }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.45, delay: 1.2, ease: [0.16, 1, 0.3, 1] }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B1528] text-white text-xs font-medium whitespace-nowrap cursor-pointer hover:bg-[#16243D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1528] focus-visible:ring-offset-2"
                    >
                      <span>Review Contract</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </motion.button>

                    {/* Subtle guided cursor clicking Review Contract on Beat 2 */}
                    <AnimatePresence>
                      {beatIndex === 2 && !reducedMotion && (
                        <motion.div
                          aria-hidden="true"
                          initial={{ opacity: 0, x: -30, y: 20 }}
                          animate={{ opacity: [0, 1, 1, 0], x: [-30, 8, 8, 8], y: [20, 4, 6, 6] }}
                          exit={{ opacity: 0 }}
                          transition={{
                            duration: 1.9,
                            delay: 0.3,
                            times: [0, 0.45, 0.72, 1],
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="pointer-events-none absolute right-3 top-4 z-20"
                        >
                          <svg width="20" height="22" viewBox="0 0 20 22" fill="none">
                            <path
                              d="M2.5 2L16.5 11.2L10.2 12.6L7.4 18.8L2.5 2Z"
                              fill="#0B1528"
                              stroke="#FFFFFF"
                              strokeWidth="1.5"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          ) : (
            /* Beat 3: Opened Contract Action View after clicking Review Contract */
            <motion.div
              key="contract-action-open"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 rounded-xl border border-[#DCE2EC] bg-[#F8FAFD] p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E3E8F0]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#0B1528] text-white flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A]">
                      ABC Services Agreement
                    </div>
                    <div className="text-[11px] text-[#5C6470] tabular-nums">
                      Expires 31 Dec 2026 · 30 days remaining
                    </div>
                  </div>
                </div>
                <span className="text-xs font-medium text-[#1D4B2C] whitespace-nowrap">
                  Review opened
                </span>
              </div>

              <div className="space-y-2 flex-1 flex flex-col justify-center">
                {[
                  {
                    action: 'Reminder acknowledged by contract owner',
                    detail: 'IT & Infrastructure Lead notified',
                  },
                  {
                    action: 'Renewal terms and notice window verified',
                    detail: 'No surprise auto-renewal lock-in',
                  },
                  {
                    action: 'Ready for structured renewal approval',
                    detail: 'Escalation paused while review is underway',
                  },
                ].map((step, idx) => (
                  <motion.div
                    key={step.action}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: dur,
                      delay: reducedMotion ? 0 : idx * 0.14,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="flex items-start gap-2.5 bg-white rounded-lg border border-[#E5E8F0] px-3 py-2"
                  >
                    <Check className="w-3.5 h-3.5 text-[#1D4B2C] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#0F172A]">{step.action}</div>
                      <div className="text-[11px] text-[#64748B]">{step.detail}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
