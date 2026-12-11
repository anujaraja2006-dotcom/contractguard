import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, FileCheck2, History, ArrowRight } from 'lucide-react';

interface StepDemoProps {
  beatIndex: number;
  reducedMotion: boolean;
  onSelectBeat: (beat: number) => void;
}

const PIPELINE_STAGES = [
  { id: 0, label: 'Review' },
  { id: 1, label: 'Negotiation' },
  { id: 2, label: 'Approval' },
  { id: 3, label: 'Renewal' },
];

export const Step4RenewConfidenceDemo: React.FC<StepDemoProps> = ({
  beatIndex,
  reducedMotion,
  onSelectBeat,
}) => {
  const dur = reducedMotion ? 0.01 : 0.42;
  const activeStage = Math.min(Math.max(beatIndex, 0), 3);
  const progressScale = (activeStage + 1) / PIPELINE_STAGES.length;

  return (
    <div className="relative h-full min-h-[380px] sm:min-h-[410px] flex flex-col justify-between p-4 sm:p-6 bg-white select-none overflow-hidden">
      {/* Header + 4-Stage Renewal Pipeline Track */}
      <div className="pb-4 border-b border-[#ECEAE3]">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="text-sm font-semibold text-[#0F172A]">
            ABC Services Agreement
          </div>
          <span className="text-xs text-[#64748B] tabular-nums">
            Stage {activeStage + 1} of 4 · {PIPELINE_STAGES[activeStage].label}
          </span>
        </div>

        {/* Interactive Stage Indicators: Review -> Negotiation -> Approval -> Renewal */}
        <div className="grid grid-cols-4 gap-1.5 mb-2.5">
          {PIPELINE_STAGES.map((stage, idx) => {
            const isCompleted = idx < activeStage;
            const isCurrent = idx === activeStage;
            return (
              <button
                key={stage.label}
                type="button"
                onClick={() => onSelectBeat(idx)}
                className={`py-1.5 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  isCurrent
                    ? 'bg-[#0B1528] text-white'
                    : isCompleted
                      ? 'bg-[#EAF1EC] text-[#1D4B2C]'
                      : 'bg-[#FAF9F6] text-[#64748B] border border-[#ECEAE3] hover:text-[#0F172A]'
                }`}
              >
                {isCompleted && <Check className="w-3 h-3 shrink-0" />}
                <span className="truncate">{stage.label}</span>
              </button>
            );
          })}
        </div>

        {/* Compositor-only Progress Bar */}
        <div className="h-1 w-full bg-[#ECEAE3] rounded-full overflow-hidden">
          <motion.div
            initial={false}
            animate={{ scaleX: progressScale }}
            transition={{ duration: reducedMotion ? 0.01 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'left center' }}
            className="h-full w-full bg-[#0B1528]"
          />
        </div>
      </div>

      {/* Stage Content Showcase */}
      <div className="flex-1 pt-4 flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {/* Stage 1: Review */}
          {activeStage === 0 && (
            <motion.div
              key="stage-review"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col justify-between gap-3"
            >
              <div className="text-xs font-medium text-[#5C6470]">
                Evaluating key clauses and service performance prior to renewal
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { label: 'Current Annual Value', value: '$48,000 / year' },
                  { label: 'SLA Performance', value: '99.94% uptime met' },
                  { label: 'Renewal Clause', value: 'Opt-out 60 days prior' },
                  { label: 'Price Escalation Cap', value: 'Max 3% annual cap' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-3"
                  >
                    <div className="text-[11px] text-[#64748B]">{item.label}</div>
                    <div className="text-xs font-semibold text-[#0F172A] tabular-nums mt-0.5">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#F1EFE9]">
                <span className="text-[11px] text-[#64748B]">Clause check complete</span>
                <button
                  type="button"
                  onClick={() => onSelectBeat(1)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0B1528] hover:underline cursor-pointer"
                >
                  <span>Proceed to Negotiation</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Stage 2: Negotiation */}
          {activeStage === 1 && (
            <motion.div
              key="stage-negotiation"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col justify-between gap-3"
            >
              <div className="text-xs font-medium text-[#5C6470]">
                Comparing current agreement against proposed renewal terms
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-3.5">
                  <div className="text-[11px] text-[#64748B]">Current Term (2026)</div>
                  <div className="font-serif text-2xl font-semibold text-[#475569] tabular-nums mt-1">
                    $48,000
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-1">
                    12 months · Net 30
                  </div>
                </div>

                <div className="rounded-xl border border-[#0B1528]/30 bg-[#F8FAFD] p-3.5">
                  <div className="text-[11px] font-medium text-[#0B1528]">
                    Proposed Renewal (2027–2028)
                  </div>
                  <div className="font-serif text-2xl font-semibold text-[#0B1528] tabular-nums mt-1">
                    $46,500
                  </div>
                  <div className="text-[11px] text-[#1D4B2C] font-medium mt-1 tabular-nums">
                    24 months · $1,500/yr saved
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#ECEAE3] bg-white px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-[#475569] truncate">
                  Vendor accepted 0% price lock and 60-day flexible exit clause.
                </span>
                <button
                  type="button"
                  onClick={() => onSelectBeat(2)}
                  className="font-medium text-[#0B1528] whitespace-nowrap hover:underline cursor-pointer"
                >
                  Submit for Approval
                </button>
              </div>
            </motion.div>
          )}

          {/* Stage 3: Approval */}
          {activeStage === 2 && (
            <motion.div
              key="stage-approval"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col justify-between gap-3"
            >
              <div className="text-xs font-medium text-[#5C6470]">
                Structured stakeholder sign-off before execution
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    approver: 'Legal Counsel',
                    person: 'R. Deshmukh',
                    note: 'Indemnity & notice terms cleared',
                  },
                  {
                    approver: 'Finance Director',
                    person: 'Priya Nair',
                    note: '24-month rate ($46,500/yr) approved',
                  },
                ].map((row, idx) => (
                  <motion.div
                    key={row.approver}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: dur,
                      delay: reducedMotion ? 0 : idx * 0.2,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="rounded-xl border border-[#DCE5DE] bg-[#F7FAF7] px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F172A]">
                        {row.approver} · {row.person}
                      </div>
                      <div className="text-[11px] text-[#475569] truncate">{row.note}</div>
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4B2C] shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      <span>Approved</span>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#F1EFE9]">
                <span className="text-xs font-medium text-[#1D4B2C]">
                  All required approvals confirmed
                </span>
                <button
                  type="button"
                  onClick={() => onSelectBeat(3)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0B1528] text-white text-xs font-medium whitespace-nowrap cursor-pointer hover:bg-[#16243D] transition-colors"
                >
                  Record Renewal
                </button>
              </div>
            </motion.div>
          )}

          {/* Stage 4: Renewed Contract in Dashboard + Historical Audit Timeline */}
          {activeStage === 3 && (
            <motion.div
              key="stage-renewal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col justify-between gap-3"
            >
              {/* Renewed Record Card */}
              <div className="rounded-xl border border-[#CFE0D3] bg-[#F4F8F5] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#1D4B2C] text-white flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F172A] truncate">
                      ABC Services Agreement · Renewed
                    </div>
                    <div className="text-[11px] text-[#3F6B4C] tabular-nums">
                      Active through 31 Dec 2028 · $46,500/yr
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#1D4B2C] whitespace-nowrap">
                  Active
                </span>
              </div>

              {/* Historical Audit Timeline */}
              <div className="rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-3.5 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0F172A] mb-2.5">
                  <History className="w-3.5 h-3.5 text-[#0B1528]" />
                  <span>Contract History Timeline</span>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      date: '05 Dec 2026',
                      event: 'Renewed for 24 months — Approved by Legal & Finance',
                      isLatest: true,
                    },
                    {
                      date: '01 Dec 2026',
                      event: '30-day renewal reminder triggered and reviewed',
                      isLatest: false,
                    },
                    {
                      date: '01 Jan 2026',
                      event: 'Initial ABC Services Agreement uploaded and activated',
                      isLatest: false,
                    },
                  ].map((entry, idx) => (
                    <motion.div
                      key={entry.date + entry.event}
                      initial={
                        entry.isLatest && !reducedMotion
                          ? { opacity: 0, y: -8 }
                          : { opacity: 1, y: 0 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: dur,
                        delay: reducedMotion ? 0 : idx * 0.08,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={`flex items-baseline justify-between gap-3 text-xs ${
                        entry.isLatest
                          ? 'text-[#0B1528] font-medium'
                          : 'text-[#5C6470]'
                      }`}
                    >
                      <span className="truncate">{entry.event}</span>
                      <span className="text-[11px] text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
                        {entry.date}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
