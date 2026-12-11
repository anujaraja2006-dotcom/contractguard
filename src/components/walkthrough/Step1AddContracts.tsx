import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  Plus,
  Upload,
  CheckCircle2,
  MousePointer2,
  Building2,
  Calendar,
  Clock,
  FolderOpen,
} from 'lucide-react';

interface StepProps {
  phase: number; // 0 | 1 | 2 | 3
  reducedMotion: boolean;
}

const EXISTING_ROWS = [
  {
    name: 'Northstar Cloud Hosting',
    party: 'Northstar Infrastructure',
    dept: 'Engineering',
    expiry: '2026-09-30',
    status: 'Active',
  },
  {
    name: 'Meridian Security Audit',
    party: 'Meridian Cyber Ltd.',
    dept: 'Compliance',
    expiry: '2026-11-12',
    status: 'Active',
  },
];

const FORM_FIELDS = [
  { label: 'Contract Name', value: 'ABC Services Agreement', icon: FileText },
  { label: 'Parties Involved', value: 'ABC Cloud Systems Inc.', icon: Building2 },
  { label: 'Department', value: 'IT & Operations', icon: FolderOpen },
  { label: 'Start Date', value: '2026-01-15', icon: Calendar },
  { label: 'Expiration Date', value: '2027-01-14', icon: Calendar },
  { label: 'Notice Period', value: '60 days prior', icon: Clock },
];

export const Step1AddContracts: React.FC<StepProps> = ({ phase, reducedMotion }) => {
  const showModal = phase === 1 || phase === 2;
  const showNewRow = phase === 3;
  const dur = reducedMotion ? 0.01 : 0.4;

  return (
    <div className="relative h-full min-h-[380px] sm:min-h-[420px] flex flex-col justify-between select-none">
      {/* Simulated Contract Guard Dashboard Workspace */}
      <div className="space-y-4">
        {/* Top Toolbar */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
          <div>
            <p className="text-xs text-slate-500">Workspace · Agreements</p>
            <h4 className="text-sm sm:text-base font-semibold text-[#0F172A]">
              Contract Management Dashboard
            </h4>
          </div>
          <motion.div
            animate={
              phase === 0 && !reducedMotion
                ? { scale: [1, 0.96, 1], boxShadow: ['0 0 0 0 rgba(15,23,42,0)', '0 0 0 6px rgba(15,23,42,0.12)', '0 0 0 0 rgba(15,23,42,0)'] }
                : { scale: 1 }
            }
            transition={{ duration: 1.1, delay: 0.45 }}
            className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Contract</span>

            {/* Animated pointer clicking Add Contract in Phase 0 */}
            {phase === 0 && !reducedMotion && (
              <motion.span
                initial={{ opacity: 0, x: 26, y: 24 }}
                animate={{ opacity: [0, 1, 1, 0], x: [26, 2, 2, 2], y: [24, 6, 8, 8] }}
                transition={{ duration: 1.6, times: [0, 0.4, 0.75, 1] }}
                className="pointer-events-none absolute -bottom-3 -right-2 text-[#0F172A] drop-shadow-xs"
                aria-hidden="true"
              >
                <MousePointer2 className="w-5 h-5 fill-white stroke-[#0F172A] stroke-[1.75]" />
              </motion.span>
            )}
          </motion.div>
        </div>

        {/* Portfolio Summary Strip */}
        <div className="grid grid-cols-3 gap-3 text-left">
          <div className="rounded-lg bg-[#F8FAFC] border border-slate-200/70 px-3 py-2">
            <div className="text-[11px] text-slate-500">Total Contracts</div>
            <div className="text-base sm:text-lg font-semibold text-[#0F172A] tabular-nums">
              {showNewRow ? '25' : '24'}
            </div>
          </div>
          <div className="rounded-lg bg-[#F8FAFC] border border-slate-200/70 px-3 py-2">
            <div className="text-[11px] text-slate-500">Active</div>
            <div className="text-base sm:text-lg font-semibold text-[#0F172A] tabular-nums">
              {showNewRow ? '21' : '20'}
            </div>
          </div>
          <div className="rounded-lg bg-[#F8FAFC] border border-slate-200/70 px-3 py-2">
            <div className="text-[11px] text-slate-500">Departments</div>
            <div className="text-base sm:text-lg font-semibold text-[#0F172A] tabular-nums">6</div>
          </div>
        </div>

        {/* Contract List Table */}
        <div className="rounded-xl border border-slate-200/80 overflow-hidden bg-white">
          <div className="grid grid-cols-12 gap-2 px-3.5 py-2 bg-[#F8FAFC] border-b border-slate-200/80 text-[11px] font-medium text-slate-500">
            <span className="col-span-5">Agreement</span>
            <span className="col-span-3 hidden sm:block">Department</span>
            <span className="col-span-4 sm:col-span-2">Expires</span>
            <span className="col-span-3 sm:col-span-2 text-right">Status</span>
          </div>

          <div className="divide-y divide-slate-100">
            <AnimatePresence initial={false}>
              {showNewRow && (
                <motion.div
                  key="new-contract-row"
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-12 gap-2 px-3.5 py-2.5 items-center bg-sky-50/60"
                >
                  <div className="col-span-5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span className="text-xs font-semibold text-[#0F172A] truncate">
                        ABC Services Agreement
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate pl-5">
                      ABC Cloud Systems Inc.
                    </div>
                  </div>
                  <span className="col-span-3 hidden sm:block text-xs text-slate-600 truncate">
                    IT & Operations
                  </span>
                  <span className="col-span-4 sm:col-span-2 text-xs text-slate-700 tabular-nums">
                    2027-01-14
                  </span>
                  <span className="col-span-3 sm:col-span-2 text-right text-xs font-medium text-emerald-700">
                    Added
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {EXISTING_ROWS.map((row) => (
              <div
                key={row.name}
                className="grid grid-cols-12 gap-2 px-3.5 py-2.5 items-center text-xs"
              >
                <div className="col-span-5 min-w-0">
                  <div className="font-medium text-slate-800 truncate">{row.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{row.party}</div>
                </div>
                <span className="col-span-3 hidden sm:block text-slate-600 truncate">
                  {row.dept}
                </span>
                <span className="col-span-4 sm:col-span-2 text-slate-600 tabular-nums">
                  {row.expiry}
                </span>
                <span className="col-span-3 sm:col-span-2 text-right text-slate-600">
                  {row.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Phase 3 confirmation bar */}
      <AnimatePresence>
        {showNewRow && (
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: dur }}
            className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-[#0F172A] text-white px-3.5 py-2.5 text-xs"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>ABC Services Agreement saved to your dashboard</span>
            </span>
            <span className="text-slate-300 tabular-nums shrink-0">60d notice set</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contract Upload & Details Modal Overlay (Phases 1 & 2) */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            key="upload-modal-backdrop"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.25 }}
            className="absolute inset-0 rounded-xl bg-[#0F172A]/25 backdrop-blur-[1px] flex items-center justify-center p-2.5 sm:p-4"
          >
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-4 py-3 border-b border-slate-200/80 flex items-center justify-between">
                <div>
                  <h5 className="text-xs sm:text-sm font-semibold text-[#0F172A]">
                    {phase === 1 ? 'Upload Contract Document' : 'Verify Contract Information'}
                  </h5>
                  <p className="text-[11px] text-slate-500">
                    {phase === 1
                      ? 'Drop a PDF or enter agreement details manually'
                      : 'Review fields before saving to your workspace'}
                  </p>
                </div>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {phase === 1 ? '1 / 2' : '2 / 2'}
                </span>
              </div>

              {/* Phase 1: Document Dragging from Computer into Dropzone */}
              {phase === 1 && (
                <div className="p-4 space-y-3">
                  <div className="relative rounded-xl border-2 border-dashed border-slate-300 bg-[#F8FAFC] p-5 text-center overflow-hidden">
                    <Upload className="w-5 h-5 text-[#0F172A] mx-auto mb-1.5" />
                    <p className="text-xs font-medium text-[#0F172A]">
                      Drop PDF contract here or browse files
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      PDF, DOCX supported · Up to 25 MB
                    </p>

                    {/* Flying Document Card from computer into dropzone */}
                    <motion.div
                      initial={reducedMotion ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: -90, y: -28, rotate: -4 }}
                      animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                      transition={{ duration: reducedMotion ? 0.01 : 0.75, ease: [0.16, 1, 0.3, 1] }}
                      className="mt-3.5 mx-auto max-w-[270px] flex items-center gap-2.5 bg-white border border-slate-200 rounded-lg px-3 py-2 text-left shadow-xs"
                    >
                      <div className="w-8 h-8 rounded-md bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#0F172A] truncate">
                          ABC_Services_Agreement.pdf
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">1.4 MB · PDF</div>
                      </div>
                      <motion.div
                        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: reducedMotion ? 0 : 1.05, duration: 0.25 }}
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      </motion.div>
                    </motion.div>
                  </div>

                  {/* Upload progress bar (compositor scaleX) */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>Uploading agreement securely</span>
                      <span className="tabular-nums font-medium text-emerald-700">Uploaded</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <motion.div
                        initial={{ scaleX: reducedMotion ? 1 : 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: reducedMotion ? 0.01 : 1.0, ease: [0.16, 1, 0.3, 1] }}
                        style={{ transformOrigin: 'left' }}
                        className="h-full bg-[#0F172A] rounded-full"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Phase 2: Auto-populating Contract Form Fields & Clicking Save */}
              {phase === 2 && (
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    {FORM_FIELDS.map((field, idx) => {
                      const FieldIcon = field.icon;
                      return (
                        <motion.div
                          key={field.label}
                          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: reducedMotion ? 0.01 : 0.28,
                            delay: reducedMotion ? 0 : idx * 0.14,
                          }}
                          className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-1 text-[10px] text-slate-500">
                            <FieldIcon className="w-3 h-3 shrink-0" />
                            <span className="truncate">{field.label}</span>
                          </div>
                          <div className="text-xs font-medium text-[#0F172A] truncate mt-0.5 tabular-nums">
                            {field.value}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-[11px] text-slate-500">All 6 key fields verified</span>
                    <motion.div
                      animate={
                        reducedMotion
                          ? {}
                          : { scale: [1, 0.95, 1] }
                      }
                      transition={{ delay: 1.15, duration: 0.35 }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium"
                    >
                      <span>Save Contract</span>
                    </motion.div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
