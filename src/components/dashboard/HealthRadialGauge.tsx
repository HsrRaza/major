'use client';

import React from 'react';
import { Activity } from 'lucide-react';
import { SubScores } from '@/types/analysis';

interface HealthRadialGaugeProps {
  score: number;
  grade: string;
  explanation: string;
  timestamp?: string;
  subScores?: SubScores;
}

export function HealthRadialGauge({
  score,
  grade,
  explanation,
  timestamp,
  subScores,
}: HealthRadialGaugeProps) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const scoreColor =
    score >= 85 ? '#16A34A' : score >= 65 ? '#D97706' : '#DC2626';

  const healthLabel =
    score >= 85 ? 'Healthy' : score >= 65 ? 'Moderate Debt' : 'Needs Attention';

  const badgeClass =
    score >= 85
      ? 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]'
      : score >= 65
        ? 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]'
        : 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';

  const subMetrics = subScores
    ? [
        { label: 'Maintainability', value: subScores.maintainability },
        { label: 'Complexity', value: subScores.complexity },
        { label: 'Security', value: subScores.security },
        { label: 'Architecture', value: subScores.architecture },
      ]
    : [];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-2xs flex flex-col justify-between h-full">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#EEF2FF] flex items-center justify-center text-[#4F46E5]">
            <Activity className="w-4 h-4" />
          </div>
          <h3 className="text-[15px] font-semibold text-[#0F172A]">
            Code Health Overview
          </h3>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeClass}`}>
          {healthLabel} • Grade {grade}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6 py-4">
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="transparent"
              stroke="#F1F5F9"
              strokeWidth="10"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="transparent"
              stroke={scoreColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-[#0F172A] tabular-nums tracking-tight">
              {score}
            </span>
            <span className="text-[11px] font-medium text-[#94A3B8]">of 100</span>
          </div>
        </div>

        <div className="flex-1 space-y-3 text-center sm:text-left min-w-0">
          <p className="text-[13px] text-[#475569] leading-relaxed">
            {explanation}
          </p>

          {subMetrics.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {subMetrics.map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#475569]">{m.label}</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">{m.value}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4F46E5] transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, m.value))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {timestamp && (
        <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#94A3B8]">
          <span>AST Static Scan</span>
          <span className="tabular-nums">
            {mounted ? new Date(timestamp).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
          </span>
        </div>
      )}
    </div>
  );
}
