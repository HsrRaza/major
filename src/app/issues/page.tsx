'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertOctagon,
  AlertTriangle,
  Info,
  CheckCircle2,
  Sparkles,
  Eye,
  FileCode,
} from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { useRefactorStore } from '@/stores/refactorStore';
import { CodeIssue } from '@/types/issue';
import { FindingInspectorModal } from '@/components/dashboard/FindingInspectorModal';
import { Button } from '@/components/ui/Button';
import {
  PageHeader,
  StatCard,
  SectionCard,
  SeverityBadge,
  SearchInput,
  FilterDropdown,
} from '@/components/ui/Primitives';
import { EmptyState } from '@/components/shared/EmptyState';

export default function IssuesPage() {
  const router = useRouter();
  const { analysisResult, getActiveRepo, activeRepoId } = useRepoStore();
  const { generateProposal } = useRefactorStore();
  const activeRepo = getActiveRepo();

  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'severity' | 'file' | 'complexity'>('severity');
  const [selectedIssue, setSelectedIssue] = useState<CodeIssue | null>(null);

  const issues = analysisResult?.issues || [];
  const counts = analysisResult?.counts || { totalIssues: 0, critical: 0, high: 0, medium: 0, low: 0 };
  const fileMetrics = analysisResult?.fileMetrics || {};

  const severityWeight: Record<string, number> = {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1,
  };

  const filtered = issues
    .filter((issue) => {
      const matchesSearch =
        !searchTerm ||
        issue.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.filePath.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.why.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSev = severityFilter === 'All' || issue.severity === severityFilter;
      const matchesCat = categoryFilter === 'All' || issue.category === categoryFilter;
      return matchesSearch && matchesSev && matchesCat;
    })
    .sort((a, b) => {
      if (sortBy === 'severity') return (severityWeight[b.severity] || 0) - (severityWeight[a.severity] || 0);
      if (sortBy === 'file') return a.filePath.localeCompare(b.filePath);
      const compA = fileMetrics[a.filePath]?.complexity || 0;
      const compB = fileMetrics[b.filePath]?.complexity || 0;
      return compB - compA;
    });

  const handleRefactor = (issue: CodeIssue) => {
    const originalCode = activeRepo?.files[issue.filePath] || '';
    generateProposal({
      filePath: issue.filePath,
      originalCode,
      issue,
    });
    router.push(`/refactor/${activeRepoId}`);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title="Issues"
        description="Identify and prioritize code quality, security, and architectural problems."
      />

      {/* Severity Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Critical" value={counts.critical} sublabel="Immediate risk" icon={AlertOctagon} tone="danger" />
        <StatCard label="High" value={counts.high} sublabel="Priority fixes" icon={AlertTriangle} tone="warning" />
        <StatCard label="Medium" value={counts.medium} sublabel="Code smells" icon={Info} tone="info" />
        <StatCard label="Low" value={counts.low} sublabel="Minor improvements" icon={CheckCircle2} tone="neutral" />
      </div>

      <SectionCard
        title={`All Findings (${filtered.length})`}
        subtitle="Click Inspect for AI root-cause analysis or Refactor to open in Studio"
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <SearchInput
              wrapperClassName="w-52"
              placeholder="Search issues or files..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <FilterDropdown
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              aria-label="Filter by severity"
            >
              <option value="All">Severity: All</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </FilterDropdown>
            <FilterDropdown
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">Category: All</option>
              <option value="Security">Security</option>
              <option value="Complexity">Complexity</option>
              <option value="Performance">Performance</option>
              <option value="Architecture">Architecture</option>
              <option value="Duplication">Duplication</option>
            </FilterDropdown>
            <FilterDropdown
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort issues"
            >
              <option value="severity">Sort: Severity</option>
              <option value="complexity">Sort: File Complexity</option>
              <option value="file">Sort: File Path</option>
            </FilterDropdown>
          </div>
        }
        contentClassName="p-0"
      >
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CheckCircle2}
              title="No issues match your filters"
              description="Try clearing your search or filter criteria, or run a fresh analysis."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                  <th className="py-3 px-5">Issue</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">File</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Complexity</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filtered.map((issue) => {
                  const fileComp = fileMetrics[issue.filePath]?.complexity ?? '—';
                  return (
                    <tr key={issue.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-5 max-w-md">
                        <div className="font-semibold text-[#0F172A]">{issue.title}</div>
                        <div className="text-xs text-[#475569] line-clamp-1 mt-0.5">{issue.why}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <SeverityBadge severity={issue.severity} />
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#475569]">
                          <FileCode className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                          <span>{issue.filePath}:{issue.line}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F1F5F9] text-[#475569]">
                          {issue.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#0F172A] tabular-nums">
                        {fileComp}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => setSelectedIssue(issue)}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </Button>
                          <Button
                            variant="primary"
                            size="xs"
                            onClick={() => handleRefactor(issue)}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Refactor</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <FindingInspectorModal issue={selectedIssue} onClose={() => setSelectedIssue(null)} />
    </div>
  );
}
