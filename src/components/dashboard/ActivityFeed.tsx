'use client';

import React from 'react';
import Link from 'next/link';
import { History, ArrowRight, CheckCircle2, RotateCcw, Clock } from 'lucide-react';
import { useHistoryStore } from '@/stores/historyStore';
import { Button } from '@/components/ui/Button';

export function ActivityFeed() {
  const logs = useHistoryStore((state) => state.logs);
  const recent = logs.slice(0, 5);

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-2xs overflow-hidden flex flex-col h-full">
      <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#EEF2FF] flex items-center justify-center text-[#4F46E5]">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F172A]">Refactoring Activity</h3>
            <p className="text-xs text-[#475569]">Recent automated changes</p>
          </div>
        </div>
        <Link href="/history">
          <Button variant="ghost" size="xs">
            <span>History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="p-8 flex flex-col items-center justify-center text-center gap-2 flex-1">
          <div className="w-10 h-10 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#94A3B8] flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <p className="text-[13px] font-semibold text-[#0F172A]">No refactoring activity yet</p>
          <p className="text-xs text-[#475569] max-w-[220px]">
            Applied AI refactorings and rollbacks will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0]">
          {recent.map((log) => (
            <div key={log.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-[13px] font-medium text-[#0F172A] truncate font-mono">
                  {log.file}
                </p>
                <p className="text-xs text-[#475569] truncate">{log.problem}</p>
                <p className="text-[11px] text-[#94A3B8]">
                  {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                  log.status === 'Applied'
                    ? 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]'
                    : 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]'
                }`}
              >
                {log.status === 'Applied' ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <RotateCcw className="w-3 h-3" />
                )}
                <span>{log.status}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
