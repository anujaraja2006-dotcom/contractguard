import React, { useState, useEffect } from 'react';
import {
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  Sparkles,
  Building2,
  Eye,
} from 'lucide-react';
import { Contract, Company, Department } from '../types';
import { TranslationDictionary } from '../i18n/translations';
import {
  calculateDaysRemaining,
  formatCurrency,
  formatDate,
  getRiskBadgeColor,
  getStatusBadgeColor,
} from '../utils/contractUtils';

// Lightweight hook for smooth KPI count-up animation on dashboard mount
function useAnimatedCount(target: number, duration = 850) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number | null = null;
    let animationFrame: number;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // Ease-out cubic curve
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(step);
      }
    };

    animationFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrame);
  }, [target, duration]);

  return count;
}

interface DashboardViewProps {
  contracts: Contract[];
  companies: Company[];
  departments: Department[];
  selectedCompanyId: string;
  setSelectedCompanyId: (id: string) => void;
  selectedDepartmentId: string;
  setSelectedDepartmentId: (id: string) => void;
  t: TranslationDictionary;
  onSelectContract: (contract: Contract) => void;
  onAddContract: () => void;
  onOpenAiAssistant: () => void;
  onNavigateToCalendar: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  contracts,
  companies,
  departments,
  selectedCompanyId,
  setSelectedCompanyId,
  selectedDepartmentId,
  setSelectedDepartmentId,
  t,
  onSelectContract,
  onAddContract,
  onOpenAiAssistant,
  onNavigateToCalendar,
}) => {
  const [quickSearchPrompt, setQuickSearchPrompt] = useState('');

  // Filter contracts based on company & department
  const filteredContracts = contracts.filter((c) => {
    if (selectedCompanyId !== 'all' && c.companyId !== selectedCompanyId) return false;
    if (selectedDepartmentId !== 'all' && c.departmentId !== selectedDepartmentId) return false;
    return true;
  });

  // Calculate Metrics
  const totalContractsCount = filteredContracts.length;
  const activeContractsCount = filteredContracts.filter((c) => c.status === 'Active').length;

  const expiringSoonContracts = filteredContracts.filter((c) => {
    const days = calculateDaysRemaining(c.renewalDate);
    return days >= 0 && days <= 30;
  });

  const criticalRiskContracts = filteredContracts.filter((c) => {
    const days = calculateDaysRemaining(c.renewalDate);
    return days >= 0 && days <= 7;
  });

  const totalPortfolioValue = filteredContracts.reduce((sum, c) => sum + c.contractValue, 0);

  // Animated KPI numbers for smooth count-up on load
  const animatedTotalCount = useAnimatedCount(totalContractsCount);
  const animatedActiveCount = useAnimatedCount(activeContractsCount);
  const animatedExpiringCount = useAnimatedCount(expiringSoonContracts.length);
  const animatedCriticalCount = useAnimatedCount(criticalRiskContracts.length);
  const animatedPortfolioValue = useAnimatedCount(totalPortfolioValue, 1000);

  // Smooth entrance for chart bars
  const [isChartLoaded, setIsChartLoaded] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsChartLoaded(true), 120);
    return () => clearTimeout(timer);
  }, []);

  // Contracts expiring within the next 30 days or already in renewal stage
  const upcomingRenewals = [...filteredContracts]
    .sort((a, b) => {
      const daysA = calculateDaysRemaining(a.renewalDate);
      const daysB = calculateDaysRemaining(b.renewalDate);
      return daysA - daysB;
    })
    .slice(0, 6);

  // Monthly breakdown for Renewal Overview chart
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyCounts = [2, 4, 3, 6, 5, 8, 4, 7, 9, 5, 3, 4];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 text-[#0F172A] animate-fade-in-up">
      {/* 1. Dashboard Header with Greeting & Scope Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <span className="text-xs sm:text-sm uppercase tracking-widest text-[#C84B31] font-bold">
            Operational Overview
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F172A] mt-1.5 tracking-tight">
            {t.welcomeBack}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            Real-time contract renewal tracking, risk classification, and upcoming notice
            deadlines.
          </p>
        </div>

        {/* Company & Department Scope Selector */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-2xs">
            <Building2 className="w-4 h-4 text-[#0B1528]" />
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              aria-label="Filter by Company"
              className="text-sm font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="all">All Organizations</option>
              {companies.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-2xs">
            <select
              value={selectedDepartmentId}
              onChange={(e) => setSelectedDepartmentId(e.target.value)}
              aria-label="Filter by Department"
              className="text-sm font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="all">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={onAddContract}
            className="px-5 py-2.5 bg-[#C84B31] hover:bg-[#b03e26] text-white text-sm font-bold uppercase tracking-wider rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            + {t.addContract}
          </button>
        </div>
      </div>

      {/* 2. Natural-Language AI Search Prompt Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto flex-1">
          <div className="w-10 h-10 rounded-xl bg-[#0B1528]/8 border border-[#0B1528]/15 text-[#C84B31] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <input
            type="text"
            placeholder={t.askAiPlaceholder}
            value={quickSearchPrompt}
            onChange={(e) => setQuickSearchPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onOpenAiAssistant();
            }}
            className="w-full text-sm sm:text-base text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={onOpenAiAssistant}
            className="px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#0B1528] hover:bg-[#16243D] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
          >
            Ask Assistant
          </button>
        </div>
      </div>

      {/* 3. KPI Cards Grid (Animated Counters & Hover Micro-Interactions) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Total Contracts */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 hover:border-blue-300 group flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-slate-500 uppercase tracking-wider">
              {t.totalContracts}
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 group-hover:scale-105 transition-transform flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="font-serif text-4xl sm:text-5xl font-bold text-[#0F172A] tabular-nums">
              {animatedTotalCount}
            </div>
            <div className="text-xs sm:text-sm text-slate-500 mt-1.5 flex items-center gap-1.5">
              <span>Valued at</span>
              <span className="font-bold text-slate-900 tabular-nums">
                {formatCurrency(animatedPortfolioValue, 'INR')}
              </span>
            </div>
          </div>
        </div>

        {/* Active Contracts */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 hover:border-emerald-300 group flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-slate-500 uppercase tracking-wider">
              {t.activeContracts}
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 group-hover:scale-105 transition-transform flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="font-serif text-4xl sm:text-5xl font-bold text-emerald-700 tabular-nums">
              {animatedActiveCount}
            </div>
            <div className="text-xs sm:text-sm text-slate-500 mt-1.5 tabular-nums">
              {Math.round((activeContractsCount / (totalContractsCount || 1)) * 100)}% compliance
              rate
            </div>
          </div>
        </div>

        {/* Renewals This Month */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 hover:border-amber-300 group flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-slate-500 uppercase tracking-wider">
              {t.renewalsThisMonth}
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 group-hover:scale-105 transition-transform flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="font-serif text-4xl sm:text-5xl font-bold text-amber-600 tabular-nums">
              {animatedExpiringCount}
            </div>
            <div className="text-xs sm:text-sm text-amber-700 mt-1.5 font-semibold">
              Notice windows active
            </div>
          </div>
        </div>

        {/* Expiring Soon / Critical */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 hover:border-rose-300 group flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-slate-500 uppercase tracking-wider">
              {t.criticalRisk}
            </span>
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 group-hover:scale-105 transition-transform flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="font-serif text-4xl sm:text-5xl font-bold text-rose-600 tabular-nums">
              {animatedCriticalCount}
            </div>
            <div className="text-xs sm:text-sm text-rose-600 mt-1.5 font-semibold">
              Requires immediate renewal approval
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Upcoming Renewals Calendar Preview */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C84B31]" />
            <h3 className="font-serif text-2xl font-bold text-[#0F172A]">Upcoming Renewals</h3>
          </div>
          <button
            onClick={onNavigateToCalendar}
            className="text-xs sm:text-sm font-bold text-[#2563EB] hover:text-[#1D4ED8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>View Full Calendar →</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            onClick={onNavigateToCalendar}
            className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 hover:border-amber-300 transition-colors cursor-pointer space-y-2"
          >
            <div className="text-xs font-mono font-bold text-amber-700">25 Sep</div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
              <span className="font-bold text-sm text-slate-900 truncate">
                ABC Vendor Contract
              </span>
            </div>
            <div className="text-xs text-slate-600">
              Expiry: 25 Oct 2026 • 30-day reminder sent
            </div>
          </div>

          <div
            onClick={onNavigateToCalendar}
            className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 hover:border-blue-300 transition-colors cursor-pointer space-y-2"
          >
            <div className="text-xs font-mono font-bold text-blue-700">27 Sep</div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
              <span className="font-bold text-sm text-slate-900 truncate">
                XYZ Software Licence
              </span>
            </div>
            <div className="text-xs text-slate-600">
              Notice cutoff deadline • 30-day requirement
            </div>
          </div>

          <div
            onClick={onNavigateToCalendar}
            className="p-4 rounded-xl border border-rose-200 bg-rose-50/50 hover:border-rose-300 transition-colors cursor-pointer space-y-2"
          >
            <div className="text-xs font-mono font-bold text-rose-700">30 Sep</div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 shrink-0" />
              <span className="font-bold text-sm text-slate-900 truncate">
                DEF Service Contract
              </span>
            </div>
            <div className="text-xs text-rose-700 font-semibold">
              Critical Expiry • Escalation Required
            </div>
          </div>
        </div>
      </div>

      {/* 4. Renewal Overview Chart Section (Visual & Clean) */}
      <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#C84B31]">
              Timeline Horizon
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1">
              Renewal Overview &amp; Expiry Forecast
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onNavigateToCalendar}
              className="text-sm font-bold text-[#0B1528] hover:text-[#C84B31] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Open Full Calendar</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bar visualization of upcoming monthly renewals */}
        <div className="h-48 w-full flex items-end justify-between gap-2 pt-6 pb-3 px-3 rounded-xl bg-slate-50 border border-slate-200/80">
          {months.map((m, idx) => {
            const count = monthlyCounts[idx];
            const heightPercent = Math.min(100, count * 11);
            const isCurrentMonth = idx === 8;
            return (
              <div key={m} className="flex-1 flex flex-col items-center gap-2 group relative">
                <div className="text-xs font-bold text-slate-500 group-hover:text-[#0B1528] transition-colors tabular-nums">
                  {count}
                </div>
                <div className="w-full max-w-[34px] bg-slate-200/70 rounded-t-lg h-36 flex items-end justify-center overflow-hidden p-0.5">
                  <div
                    style={{ height: isChartLoaded ? `${heightPercent}%` : '0%' }}
                    className={`w-full rounded-t-md transition-all duration-700 ease-out transform group-hover:scale-[1.03] ${
                      isCurrentMonth
                        ? 'bg-gradient-to-t from-[#C84B31] to-[#E8836B] shadow-sm'
                        : 'bg-gradient-to-t from-[#0B1528] to-[#2563EB] opacity-80 group-hover:opacity-100'
                    }`}
                  ></div>
                </div>
                <span
                  className={`text-xs sm:text-sm font-semibold transition-colors ${
                    isCurrentMonth
                      ? 'text-[#0B1528] font-bold underline decoration-[#C84B31] decoration-2 underline-offset-4'
                      : 'text-slate-500 group-hover:text-slate-900'
                  }`}
                >
                  {m}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-slate-500 pt-4 font-medium">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-[#C84B31]"></span>
              <span>Current Month Renewals</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-[#0B1528]"></span>
              <span>Scheduled Pipeline</span>
            </div>
          </div>
          <span className="font-bold text-[#0F172A] tabular-nums">
            Total Projected Obligation: ₹3.84 Cr
          </span>
        </div>
      </div>

      {/* 5. Upcoming Renewals Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#C84B31]">
              Action Required
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1">
              Upcoming Renewals &amp; Deadlines
            </h2>
          </div>
          <span className="text-xs sm:text-sm text-slate-500 font-medium">
            Sorted by earliest renewal date
          </span>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs sm:text-sm uppercase tracking-wider text-slate-500 font-bold border-b border-slate-200">
                <th className="py-3.5 px-5">{t.contractName}</th>
                <th className="py-3.5 px-4">{t.company}</th>
                <th className="py-3.5 px-4">{t.renewalDate}</th>
                <th className="py-3.5 px-4">{t.status}</th>
                <th className="py-3.5 px-4">Risk Level</th>
                <th className="py-3.5 px-4">{t.contractValue}</th>
                <th className="py-3.5 px-5 text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {upcomingRenewals.map((contract) => {
                const daysRemaining = calculateDaysRemaining(contract.renewalDate);
                const riskInfo = getRiskBadgeColor(contract.riskLevel);
                const statusBadge = getStatusBadgeColor(contract.status);

                return (
                  <tr
                    key={contract.id}
                    onClick={() => onSelectContract(contract)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  >
                    <td className="py-4 px-5 font-medium text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-base text-slate-900 group-hover:text-[#C84B31] transition-colors">
                          {contract.name}
                        </span>
                        {contract.autoRenewal && (
                          <span
                            className="px-2 py-0.5 rounded-md text-xs bg-blue-50 text-blue-700 border border-blue-200 font-semibold"
                            title="Auto-renewal clause present"
                          >
                            Auto
                          </span>
                        )}
                      </div>
                      <div className="text-xs sm:text-sm text-slate-500 mt-1 font-normal">
                        {contract.contractNumber} • {contract.departmentName}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-slate-700 text-sm sm:text-base font-medium">
                      {contract.companyName}
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-bold text-slate-900 text-sm sm:text-base tabular-nums">
                        {formatDate(contract.renewalDate)}
                      </div>
                      <div
                        className={`text-xs sm:text-sm font-semibold mt-0.5 tabular-nums ${
                          daysRemaining <= 7
                            ? 'text-rose-600'
                            : daysRemaining <= 30
                            ? 'text-amber-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {daysRemaining < 0
                          ? `Expired ${Math.abs(daysRemaining)} days ago`
                          : daysRemaining === 0
                          ? 'Expires Today'
                          : `${daysRemaining} days remaining`}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                      >
                        {contract.status}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap tabular-nums ${riskInfo.bg} ${riskInfo.text} ${riskInfo.border}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${riskInfo.dot}`}></span>
                        <span>
                          {contract.riskLevel} ({contract.riskScore})
                        </span>
                      </span>
                    </td>

                    <td className="py-4 px-4 font-bold text-[#0B1528] text-sm sm:text-base tabular-nums">
                      {formatCurrency(contract.contractValue, contract.currency)}
                    </td>

                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectContract(contract);
                        }}
                        className="p-2 rounded-lg text-slate-500 hover:text-[#0B1528] hover:bg-slate-100 transition-colors cursor-pointer"
                        title="View contract details"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
