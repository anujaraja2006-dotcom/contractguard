import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  Plus,
  Upload,
  Check,
  Building2,
  Calendar,
  Clock,
  FolderOpen,
} from 'lucide-react';

interface StepDemoProps {
  beatIndex: number;
  reducedMotion: boolean;
  onSelectBeat: (beat: number) => void;
}

const EXISTING_CONTRACTS = [
  {
    name: 'Cloud Hosting SLA',
    party: 'Nimbus Infrastructure',
    dept: 'Engineering',
    expiry: '18 Oct 2026',
    status: 'Active',
  },
  {
    name: 'Mumbai Office Lease',
    party: 'Crestline Properties',
    dept: 'Operations',
    expiry: '30 Jun 2027',
    status: 'Active',
  },
];

const FORM_FIELDS = [
  { label: 'Contract Name', value: 'ABC Services Agreement', span: 2 },
  { label: 'Counterparty', value: 'ABC Cloud Solutions Ltd.', span: 1 },
  { label: 'Department', value: 'IT & Infrastructure', span: 1 },
  { label: 'Start Date', value: '01 Jan 2026', span: 1 },
  { label: 'Expiration Date', value: '31 Dec 2026', span: 1 },
  { label: 'Notice Period', value: '60 days before expiry', span: 2 },
];

export const Step1AddContractDemo: React.FC<StepDemoProps> = ({
  beatIndex,
  reducedMotion,
  onSelectBeat,
}) => {
  const showModal = beatIndex === 1 || beatIndex === 2;
  const isSaved = beatIndex >= 3;
  const dur = reducedMotion ? 0.01 : 0.42;

  return (
    <div className="relative h-full min-h-[380px] sm:min-h-[410px] flex flex-col justify-between p-4 sm:p-6 bg-white select-none overflow-hidden">
      {/* Underlying Contract Guard Dashboard View */}
      <div
        className={`flex-1 flex flex-col transition-opacity duration-300 ${
          showModal ? 'opacity-25 pointer-events-none' : 'opacity-100'
        }`}
      >
        {/* Workspace Action Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#ECEAE3]">
          <div>
            <div className="text-sm font-semibold text-[#0F172A]">Active Agreements</div>
            <div className="text-xs text-[#64748B] tabular-nums mt-0.5">
              {isSaved ? '3 contracts organized' : '2 contracts organized'}
            </div>
          </div>

          <div className="relative">
            <motion.button
              type="button"
              onClick={() => onSelectBeat(1)}
              animate={
                beatIndex === 0 && !reducedMotion
                  ? { scale: [1, 0.96, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 0.45, delay: 1.0, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1528] text-white text-xs font-medium whitespace-nowrap cursor-pointer hover:bg-[#16243D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1528] focus-visible:ring-offset-2"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Contract</span>
            </motion.button>

            {/* Subtle guided cursor clicking Add Contract on Beat 0 */}
            <AnimatePresence>
              {beatIndex === 0 && !reducedMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0, x: -34, y: 26 }}
                  animate={{ opacity: [0, 1, 1, 0], x: [-34, 8, 8, 8], y: [26, 4, 6, 6] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.8, times: [0, 0.45, 0.72, 1], ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute right-2 top-5 z-20"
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

        {/* Saved Confirmation Line (Beat 3) */}
        <AnimatePresence>
          {isSaved && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
              className="mt-3 px-3.5 py-2.5 rounded-lg bg-[#F4F7F4] border border-[#D4E3D6] flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-[#1D4B2C]">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>ABC Services Agreement saved to your workspace.</span>
              </div>
              <span className="text-[11px] text-[#3F6B4C] tabular-nums whitespace-nowrap">
                Just now
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dashboard Table */}
        <div className="mt-4 flex-1">
          <div className="grid grid-cols-12 gap-2 pb-2 text-[11px] font-medium text-[#64748B] border-b border-[#F1EFE9]">
            <div className="col-span-5">Contract</div>
            <div className="col-span-3 hidden sm:block">Department</div>
            <div className="col-span-4 sm:col-span-2">Expires</div>
            <div className="col-span-3 sm:col-span-2 text-right">Status</div>
          </div>

          <div className="divide-y divide-[#F1EFE9]">
            <AnimatePresence initial={false}>
              {isSaved && (
                <motion.div
                  key="abc-contract-row"
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-12 gap-2 py-3 items-center bg-[#F8FAFD] -mx-2 px-2 rounded-lg"
                >
                  <div className="col-span-5 min-w-0">
                    <div className="text-xs font-semibold text-[#0B1528] truncate">
                      ABC Services Agreement
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate">
                      ABC Cloud Solutions Ltd.
                    </div>
                  </div>
                  <div className="col-span-3 hidden sm:block text-xs text-[#475569] truncate">
                    IT &amp; Infrastructure
                  </div>
                  <div className="col-span-4 sm:col-span-2 text-xs text-[#0F172A] tabular-nums">
                    31 Dec 2026
                  </div>
                  <div className="col-span-3 sm:col-span-2 text-right text-xs font-medium text-[#1D4B2C]">
                    Active · New
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {EXISTING_CONTRACTS.map((row) => (
              <div
                key={row.name}
                className="grid grid-cols-12 gap-2 py-3 items-center"
              >
                <div className="col-span-5 min-w-0">
                  <div className="text-xs font-medium text-[#0F172A] truncate">{row.name}</div>
                  <div className="text-[11px] text-[#64748B] truncate">{row.party}</div>
                </div>
                <div className="col-span-3 hidden sm:block text-xs text-[#475569] truncate">
                  {row.dept}
                </div>
                <div className="col-span-4 sm:col-span-2 text-xs text-[#475569] tabular-nums">
                  {row.expiry}
                </div>
                <div className="col-span-3 sm:col-span-2 text-right text-xs text-[#475569]">
                  {row.status}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quiet Footer Hint */}
        <div className="pt-3 mt-auto border-t border-[#F1EFE9] flex items-center justify-between text-[11px] text-[#64748B]">
          <span>Workspace: Enterprise Operations</span>
          <span className="tabular-nums">PDF, DOCX, or manual entry</span>
        </div>
      </div>

      {/* Animated Modal Overlay (Beats 1 & 2) */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            key="add-contract-modal"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: dur, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-3 sm:inset-5 z-10 bg-white rounded-xl border border-[#DEDBD2] shadow-[0_16px_40px_-18px_rgba(11,21,40,0.2)] flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-[#ECEAE3] bg-[#FAF9F6] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-3.5 h-3.5 text-[#0B1528]" />
                <span className="text-xs font-semibold text-[#0F172A]">
                  New Contract Record
                </span>
              </div>
              <span className="text-[11px] text-[#64748B]">
                {beatIndex === 1 ? 'Step 1 · Upload PDF' : 'Step 2 · Contract Details'}
              </span>
            </div>

            {/* Modal Body */}
            <div className="p-4 flex-1 flex flex-col justify-between gap-3 overflow-hidden">
              {beatIndex === 1 ? (
                /* Beat 1: Document flying from computer into upload area */
                <div className="flex-1 flex flex-col justify-center gap-4">
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] px-1">
                    <span>From your computer</span>
                    <span>Contract Guard Upload</span>
                  </div>

                  <div className="relative rounded-xl border border-dashed border-[#B8C2D1] bg-[#FAF9F6] p-5 flex flex-col items-center justify-center text-center min-h-[168px]">
                    <Upload className="w-5 h-5 text-[#0B1528] mb-2" />
                    <div className="text-xs font-medium text-[#0F172A]">
                      Drop agreement PDF here or browse files
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      PDF or DOCX up to 15 MB
                    </div>

                    {/* Animated document moving into upload dropzone */}
                    <motion.div
                      initial={reducedMotion ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: -72, y: -22 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: reducedMotion ? 0.01 : 0.75, ease: [0.16, 1, 0.3, 1] }}
                      className="mt-4 w-full max-w-[290px] bg-white rounded-lg border border-[#DCE2EC] px-3 py-2.5 flex items-center justify-between gap-2.5 shadow-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-md bg-[#0B1528] text-white flex items-center justify-center shrink-0">
                          <FileText className="w-3.5 h-3.5" />
                        </div>
                        <div className="text-left min-w-0">
                          <div className="text-xs font-medium text-[#0F172A] truncate">
                            ABC_Services_Agreement.pdf
                          </div>
                          <div className="text-[10px] text-[#64748B] tabular-nums">
                            1.4 MB · Verified PDF
                          </div>
                        </div>
                      </div>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: reducedMotion ? 0 : 0.65, duration: 0.25 }}
                        className="flex items-center gap-1 text-[11px] font-medium text-[#1D4B2C] shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Uploaded</span>
                      </motion.div>
                    </motion.div>
                  </div>
                </div>
              ) : (
                /* Beat 2: Structured Contract Fields Populating */
                <div className="flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[#0B1528] shrink-0" />
                      <span className="font-medium text-[#0F172A] truncate">
                        ABC_Services_Agreement.pdf
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-[#1D4B2C] whitespace-nowrap">
                      Attached
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {FORM_FIELDS.map((field, idx) => (
                      <motion.div
                        key={field.label}
                        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: reducedMotion ? 0.01 : 0.3,
                          delay: reducedMotion ? 0 : idx * 0.14,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`${
                          field.span === 2 ? 'col-span-2' : 'col-span-1'
                        } rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-1.5`}
                      >
                        <div className="text-[10px] text-[#64748B] flex items-center gap-1">
                          {field.label === 'Department' && <Building2 className="w-2.5 h-2.5" />}
                          {(field.label === 'Start Date' || field.label === 'Expiration Date') && (
                            <Calendar className="w-2.5 h-2.5" />
                          )}
                          {field.label === 'Notice Period' && <Clock className="w-2.5 h-2.5" />}
                          <span>{field.label}</span>
                        </div>
                        <div className="text-xs font-medium text-[#0F172A] tabular-nums truncate mt-0.5">
                          {field.value}
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectBeat(3)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#0B1528] text-white text-xs font-medium whitespace-nowrap cursor-pointer hover:bg-[#16243D] transition-colors"
                    >
                      Save Contract
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
