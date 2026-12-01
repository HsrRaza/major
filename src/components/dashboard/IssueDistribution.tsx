'use client';

import React from 'react';
import { AlertOctagon, AlertTriangle, Info, CheckCircle2, Bug } from 'lucide-react';
import { AnalysisCounts } from '@/types/analysis';

interface IssueDistributionProps {
  counts: AnalysisCounts;
}

export function IssueDistribution({ counts }: IssueDistributionProps) {
  const total = counts.totalIssues || 0;
  const safeDenominator = total || 1;

  const distribution = [
    {
      label: 'Critical',
      count: counts.critical,
      color: '#DC2626',
      icon: AlertOctagon,
      pill: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    },
    {
      label: 'High',
      count: counts.high,
      color: '#D97706',
      icon: AlertTriangle,
      pill: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
    },
    {
      label: 'Medium',
      count: counts.medium,
      color: '#0284C7',
      icon: Info,
      pill: 'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]',
    },
    {
      label: 'Low',
      count: counts.low,
      color: '#64748B',
      icon: CheckCircle2,
      pill: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]',
    },
  ];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-2xs h-full flex flex-col justify-between space-y-5">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#FEF2F2] flex items-center justify-center text-[#DC2626]">
            <Bug className="w-4 h-4" />
          </div>
          <h4 className="text-[15px] font-semibold text-[#0F172A]">
            Issue Distribution
          </h4>
        </div>
        <span className="text-xs font-medium text-[#475569] tabular-nums">
          {total} total findings
        </span>
      </div>

      {/* Horizontal Segmented Bar */}
      <div className="space-y-2">
        <div className="w-full h-3 rounded-full bg-[#F1F5F9] flex overflow-hidden">
          {distribution.map((d) => {
            if (d.count === 0) return null;
            const percentage = (d.count / safeDenominator) * 100;
            return (
              <div
                key={d.label}
                style={{ width: `${percentage}%`, backgroundColor: d.color }}
                title={`${d.label}: ${d.count} (${Math.round(percentage)}%)`}
                className="h-full transition-all duration-300"
              />
            );
          })}
        </div>
        <div className="flex justify-between text-[11px] text-[#94A3B8]">
          <span>Severity breakdown</span>
          <span>100% of findings</span>
        </div>
      </div>

      {/* Bar Rows with Percentage */}
      <div className="space-y-3">
        {distribution.map((d) => {
          const Icon = d.icon;
          const pct = total > 0 ? Math.round((d.count / total) * 100) : 0;
          return (
            <div key={d.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5" style={{ color: d.color }} />
                  <span className="font-medium text-[#0F172A]">{d.label}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="font-semibold text-[#0F172A]">{d.count}</span>
                  <span className="text-[#94A3B8] w-9 text-right">{pct}%</span>
                </div>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: d.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
