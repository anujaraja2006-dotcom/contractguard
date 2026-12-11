import React, { useState } from 'react';
import { Download, BarChart3, ShieldCheck, Building2, AlertTriangle } from 'lucide-react';
import { Contract, Company, Department } from '../types';
import { TranslationDictionary } from '../i18n/translations';
import { formatCurrency } from '../utils/contractUtils';

interface AnalyticsViewProps {
  contracts: Contract[];
  companies: Company[];
  departments: Department[];
  t: TranslationDictionary;
  onExportReport: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  contracts,
  companies: _companies,
  departments,
  t: _t,
  onExportReport,
}) => {
  const [timeRange, setTimeRange] = useState<'Quarter' | 'Year' | 'All'>('Year');
  const [selectedDept, setSelectedDept] = useState<string>('all');

  const filteredContracts = contracts.filter((c) => {
    if (selectedDept !== 'all' && c.departmentId !== selectedDept) return false;
    return true;
  });

  const totalContracts = filteredContracts.length;
  const activeContracts = filteredContracts.filter((c) => c.status === 'Active').length;
  const renewalRate = Math.round((activeContracts / (totalContracts || 1)) * 100);
  const totalValue = filteredContracts.reduce((sum, c) => sum + c.contractValue, 0);

  // Group by department
  const deptBreakdown = departments.map((d) => {
    const matched = filteredContracts.filter((c) => c.departmentId === d.id);
    const value = matched.reduce((sum, c) => sum + c.contractValue, 0);
    return {
      id: d.id,
      name: d.name,
      count: matched.length,
      value,
    };
  });
  const maxDeptValue = Math.max(...deptBreakdown.map((d) => d.value), 1);

  // Group by risk
  const criticalCount = filteredContracts.filter((c) => c.riskLevel === 'Critical').length;
  const highCount = filteredContracts.filter((c) => c.riskLevel === 'High').length;
  const mediumCount = filteredContracts.filter((c) => c.riskLevel === 'Medium').length;
  const safeCount = filteredContracts.filter((c) => c.riskLevel === 'Safe').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 text-[#0F172A]">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <span className="text-xs uppercase tracking-[0.18em] text-[#C84B31] font-bold">
            Intelligence
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#0F172A] mt-1 tracking-tight">
            Understand Your Contract Portfolio.
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
            Track renewal ratios, capital exposure, and department-level compliance metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            aria-label="Filter by Department"
            className="px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B1528]/15"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as 'Quarter' | 'Year' | 'All')}
            aria-label="Filter by Time Horizon"
            className="px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B1528]/15"
          >
            <option value="Quarter">This Quarter</option>
            <option value="Year">Fiscal Year 2026</option>
            <option value="All">All Time</option>
          </select>

          <button
            onClick={onExportReport}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-xl bg-[#0B1528] hover:bg-[#16243D] text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* 2. Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Renewal Success Rate
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-serif text-4xl font-bold text-[#0F172A] mt-2 tabular-nums">
            {renewalRate}%
          </div>
          <p className="text-xs text-emerald-700 font-medium mt-1">+4.2% vs previous period</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Total Contract Value
            </span>
            <BarChart3 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-serif text-4xl font-bold text-[#0F172A] mt-2 tabular-nums">
            {formatCurrency(totalValue, 'INR')}
          </div>
          <p className="text-xs text-slate-500 mt-1">Across active agreements</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Critical Risk Exposure
            </span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="font-serif text-4xl font-bold text-rose-600 mt-2 tabular-nums">
            {criticalCount} Contracts
          </div>
          <p className="text-xs text-rose-600/90 font-medium mt-1">Expiring within 7 days</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Active Portfolio Size
            </span>
            <Building2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="font-serif text-4xl font-bold text-[#0F172A] mt-2 tabular-nums">
            {totalContracts}
          </div>
          <p className="text-xs text-slate-500 mt-1">{activeContracts} currently active</p>
        </div>
      </div>

      {/* 3. Charts & Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Risk Distribution Breakdown */}
        <div className="lg:col-span-6 bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <h3 className="font-serif text-2xl font-bold text-[#0F172A]">
                Expiry Risk Distribution
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time portfolio expiry risk horizon telemetry
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg tabular-nums">
              Total: {totalContracts}
            </span>
          </div>

          <div className="space-y-5">
            {[
              {
                label: 'Critical Risk (0–7 Days)',
                count: criticalCount,
                textColor: 'text-rose-700',
                barColor: 'bg-rose-500',
              },
              {
                label: 'High Risk (8–30 Days)',
                count: highCount,
                textColor: 'text-orange-700',
                barColor: 'bg-orange-500',
              },
              {
                label: 'Medium Risk (31–90 Days)',
                count: mediumCount,
                textColor: 'text-amber-700',
                barColor: 'bg-amber-400',
              },
              {
                label: 'Safe Horizon (90+ Days)',
                count: safeCount,
                textColor: 'text-emerald-700',
                barColor: 'bg-emerald-500',
              },
            ].map((row) => {
              const pct = Math.round((row.count / (totalContracts || 1)) * 100);
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                    <span className={row.textColor}>{row.label}</span>
                    <span className="text-slate-900 tabular-nums">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-3.5 rounded-full bg-slate-100 border border-slate-200/70 overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full ${row.barColor} rounded-full transition-all duration-500`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Department Capital Allocation */}
        <div className="lg:col-span-6 bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <h3 className="font-serif text-2xl font-bold text-[#0F172A]">
                Department Budget Allocation
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Contract capital distributed across enterprise units
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">By Contract Value</span>
          </div>

          <div className="space-y-3.5">
            {deptBreakdown.map((item) => {
              const barWidth = Math.max(6, Math.round((item.value / maxDeptValue) * 100));
              return (
                <div
                  key={item.name}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {item.count} contracts
                      </div>
                    </div>
                    <div className="font-bold text-[#0B1528] text-sm tabular-nums">
                      {formatCurrency(item.value, 'INR')}
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      style={{ width: `${barWidth}%` }}
                      className="h-full bg-gradient-to-r from-[#0B1528] to-[#2563EB] rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
