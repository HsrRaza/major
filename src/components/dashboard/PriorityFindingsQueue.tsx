'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, FileCode, CheckCircle2 } from 'lucide-react';
import { CodeIssue } from '@/types/issue';
import { Button } from '@/components/ui/Button';
import { SeverityBadge } from '@/components/ui/Primitives';

interface PriorityFindingsQueueProps {
  issues: CodeIssue[];
  onSelectIssueForReview: (issue: CodeIssue) => void;
}

export function PriorityFindingsQueue({
  issues,
  onSelectIssueForReview,
}: PriorityFindingsQueueProps) {
  const sorted = [...issues]
    .sort((a, b) => {
      const rank: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
      return (rank[a.severity] ?? 4) - (rank[b.severity] ?? 4);
    })
    .slice(0, 6);

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-2xs overflow-hidden flex flex-col h-full">
      <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#FEF2F2] flex items-center justify-center text-[#DC2626]">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F172A]">Critical Issues</h3>
            <p className="text-xs text-[#475569]">Highest-priority findings detected across the codebase</p>
          </div>
        </div>
        <Link href="/issues">
          <Button variant="ghost" size="xs">
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>

      {sorted.length === 0 ? (
        <div className="p-10 flex flex-col items-center justify-center text-center gap-2 flex-1">
          <div className="w-10 h-10 rounded-full bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-[#0F172A]">No critical issues found</p>
          <p className="text-xs text-[#475569]">Your active repository passed all static checks.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0]">
          {sorted.map((issue) => (
            <div
              key={issue.id}
              className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <SeverityBadge severity={issue.severity} />
                  <span className="text-[13px] font-semibold text-[#0F172A] truncate">
                    {issue.title}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#475569]">
                  <span className="inline-flex items-center gap-1 font-mono truncate">
                    <FileCode className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                    <span className="truncate">{issue.filePath}</span>
                    <span className="text-[#94A3B8]">:{issue.line}</span>
                  </span>
                  <span className="text-[#CBD5E1]">•</span>
                  <span className="text-[#475569]">{issue.category}</span>
                </div>
              </div>

              <Button
                variant="secondary"
                size="xs"
                onClick={() => onSelectIssueForReview(issue)}
                className="shrink-0"
              >
                View details
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
