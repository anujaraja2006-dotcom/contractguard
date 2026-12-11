import React from 'react';
import { ArrowRight, History, Clock, CheckCircle2 } from 'lucide-react';
import { Contract, RenewalStage, RenewalRecord } from '../types';
import { TranslationDictionary } from '../i18n/translations';
import { calculateDaysRemaining, formatCurrency, formatDate } from '../utils/contractUtils';

interface RenewalWorkflowViewProps {
  contracts: Contract[];
  renewalHistory: RenewalRecord[];
  t: TranslationDictionary;
  onSelectContract: (contract: Contract) => void;
  onAdvanceWorkflow: (contractId: string, nextStage: RenewalStage) => void;
}

export const RenewalWorkflowView: React.FC<RenewalWorkflowViewProps> = ({
  contracts,
  renewalHistory,
  t: _t,
  onSelectContract,
  onAdvanceWorkflow,
}) => {
  const stages: RenewalStage[] = ['Review', 'Negotiation', 'Approval', 'Renewal', 'Completed'];

  const activePipelineCount = contracts.filter((c) => c.renewalStage !== 'Completed').length;
  const completedCount = contracts.filter((c) => c.renewalStage === 'Completed').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 text-[#0F172A]">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <span className="text-xs uppercase tracking-[0.18em] text-[#C84B31] font-bold">
            Pipeline Engine
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#0F172A] mt-1 tracking-tight">
            Renewal Workflow &amp; Approval Pipeline
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-2xl">
            Systematic progression from internal review and commercial negotiation to formal renewal
            and audit logging.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Clock className="w-4 h-4 text-amber-500" />
            <span className="tabular-nums">{activePipelineCount} In Progress</span>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center gap-2 text-xs font-semibold text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="tabular-nums">{completedCount} Completed</span>
          </div>
        </div>
      </div>

      {/* 2. Kanban Board of Renewal Stages */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {stages.map((stage, idx) => {
          const stageContracts = contracts.filter(
            (c) => (c.renewalStage || 'Review') === stage
          );

          return (
            <div
              key={stage}
              className="bg-slate-100/80 rounded-2xl border border-slate-200 p-4 flex flex-col justify-between min-w-[220px]"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-[#C84B31]">
                      0{idx + 1}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-[#0F172A]">{stage}</h3>
                  </div>
                  <span className="text-xs px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 font-bold text-slate-700 tabular-nums">
                    {stageContracts.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {stageContracts.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 bg-white/70 rounded-xl border border-dashed border-slate-200">
                      No contracts in this stage
                    </div>
                  ) : (
                    stageContracts.map((c) => {
                      const daysRemaining = calculateDaysRemaining(c.renewalDate);
                      return (
                        <div
                          key={c.id}
                          onClick={() => onSelectContract(c)}
                          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:shadow-md hover:border-slate-300 transition-all cursor-pointer group"
                        >
                          <div className="text-[10px] font-mono text-slate-400 tracking-wide">
                            {c.contractNumber}
                          </div>
                          <h4 className="font-semibold text-slate-900 text-xs mt-1 leading-snug group-hover:text-[#C84B31]">
                            {c.name}
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {c.companyName}
                          </p>

                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <span
                              className={`font-semibold tabular-nums ${
                                daysRemaining <= 7 ? 'text-rose-600' : 'text-slate-500'
                              }`}
                            >
                              {daysRemaining}d left
                            </span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {formatCurrency(c.contractValue, c.currency)}
                            </span>
                          </div>

                          {idx < stages.length - 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onAdvanceWorkflow(c.id, stages[idx + 1]);
                              }}
                              className="mt-3 w-full py-2 rounded-lg bg-[#0B1528] hover:bg-[#16243D] text-white text-[10px] font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                            >
                              <span>Move to {stages[idx + 1]}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Immutable Renewal History Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-[#0B1528] flex items-center justify-center shadow-2xs">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-[#0F172A]">
                Immutable Renewal History
              </h3>
              <p className="text-xs text-slate-500">
                Past renewal events, cost adjustments, and executive sign-offs are permanently preserved.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-200">
                <th className="py-3.5 px-5">Contract</th>
                <th className="py-3.5 px-4">Previous Renewal</th>
                <th className="py-3.5 px-4">New Renewal</th>
                <th className="py-3.5 px-4">Decision</th>
                <th className="py-3.5 px-4">Approved By</th>
                <th className="py-3.5 px-4">Cost Shift</th>
                <th className="py-3.5 px-5">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {renewalHistory.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5 font-semibold text-slate-900">{rec.contractName}</td>
                  <td className="py-3.5 px-4 text-slate-500 tabular-nums">
                    {formatDate(rec.previousRenewalDate)}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-emerald-700 tabular-nums">
                    {formatDate(rec.newRenewalDate)}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                      {rec.decision}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700">{rec.approvedBy}</td>
                  <td className="py-3.5 px-4 tabular-nums">
                    <div className="font-bold text-slate-900">
                      {formatCurrency(rec.costAfterRenewal, rec.currency)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Was {formatCurrency(rec.costBeforeRenewal, rec.currency)}
                    </div>
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 max-w-xs">{rec.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
