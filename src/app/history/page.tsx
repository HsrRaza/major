'use client';

import React, { useState } from 'react';
import {
  History,
  RotateCcw,
  Download,
  Trash2,
  FileCode,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useHistoryStore } from '@/stores/historyStore';
import { useRepoStore } from '@/stores/repoStore';
import { Button } from '@/components/ui/Button';
import {
  PageHeader,
  SectionCard,
  SearchInput,
  FilterDropdown,
  ConfirmDialog,
} from '@/components/ui/Primitives';
import { EmptyState } from '@/components/shared/EmptyState';

export default function HistoryPage() {
  const { logs, markRolledBack, clearHistory, exportJson } = useHistoryStore();
  const { updateActiveRepoFile, getActiveRepo } = useRepoStore();
  const activeRepo = getActiveRepo();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Applied' | 'Rolled back'>('All');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleRollback = (logId: string) => {
    const log = logs.find((l) => l.id === logId);
    if (!log || !log.originalCode) return;
    updateActiveRepoFile(log.file, log.originalCode);
    markRolledBack(log.id);
  };

  const filtered = logs.filter((log) => {
    const matchesSearch =
      !searchTerm ||
      log.file.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.problem.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || log.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title="History"
        description="Audit trail of applied AI refactorings, complexity deltas, and one-click rollback snapshots."
        actions={
          logs.length > 0 ? (
            <>
              <Button variant="secondary" size="sm" onClick={exportJson}>
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </Button>
              <Button variant="danger" size="sm" onClick={() => setConfirmClearOpen(true)}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </Button>
            </>
          ) : undefined
        }
      />

      {logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No refactoring history recorded"
          description="When you apply an AI refactoring in the Refactoring Studio, a snapshot and audit entry will be saved here."
        />
      ) : (
        <SectionCard
          title={`Audit Log (${filtered.length})`}
          subtitle={`Active workspace: ${activeRepo?.name || 'repository'}`}
          action={
            <div className="flex items-center gap-2 flex-wrap">
              <SearchInput
                wrapperClassName="w-52"
                placeholder="Search file or summary..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <FilterDropdown
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                aria-label="Filter by status"
              >
                <option value="All">Status: All</option>
                <option value="Applied">Applied</option>
                <option value="Rolled back">Rolled back</option>
              </FilterDropdown>
            </div>
          }
          contentClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                  <th className="py-3 px-5">Changed File</th>
                  <th className="py-3 px-4">Issue Addressed</th>
                  <th className="py-3 px-4">Complexity Delta</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0F172A]">
                      <span className="inline-flex items-center gap-1.5">
                        <FileCode className="w-3.5 h-3.5 text-[#4F46E5]" />
                        <span>{log.file}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] max-w-sm truncate">
                      {log.problem}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-xs font-medium text-[#0F172A]">
                      {log.complexityBefore} → {log.complexityAfter}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span>{log.timestamp}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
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
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {log.status === 'Applied' ? (
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => handleRollback(log.id)}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Rollback</span>
                        </Button>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">Reverted</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      <ConfirmDialog
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={clearHistory}
        title="Clear refactoring history?"
        description="This will permanently remove all saved audit logs and rollback snapshots from local storage."
        confirmLabel="Clear History"
        variant="danger"
      />
    </div>
  );
}
