'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileCode2,
  Bug,
  Gauge,
  Sparkles,
  RefreshCcw,
  Layers,
  GitBranch,
  AlertTriangle,
  Copy,
  CheckCircle2,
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
  HealthScoreIndicator,
  SearchInput,
  FilterDropdown,
  LoadingState,
} from '@/components/ui/Primitives';

export function AnalysisWorkspace() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  React.useEffect(() => setMounted(true), []);
  const { analysisResult, getActiveRepo, activeRepoId, isAnalyzing, runAnalysis } = useRepoStore();
  const { generateProposal } = useRefactorStore();
  const activeRepo = getActiveRepo();

  // File Metrics Table state
  const [fileSearch, setFileSearch] = useState('');
  const [layerFilter, setLayerFilter] = useState('All');
  const [fileSort, setFileSort] = useState<'complexity' | 'loc' | 'maintainability' | 'name'>('complexity');

  // Findings & Smells state
  const [issueSearch, setIssueSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('All');
  const [selectedIssueForReview, setSelectedIssueForReview] = useState<CodeIssue | null>(null);

  if (!analysisResult) {
    return <LoadingState message="Analyzing repository AST and metrics..." />;
  }

  const {
    healthScore,
    healthGrade,
    subScores,
    counts,
    issues,
    fileMetrics,
    couplingMap,
    circularDependencies,
    duplicates,
    totalFiles,
    totalLines,
    averageComplexity,
    timestamp,
  } = analysisResult;

  // File Metrics rows
  const fileRows = Object.entries(fileMetrics || {})
    .map(([path, m]) => ({ path, ...m }))
    .filter((f) => {
      const matchesSearch =
        !fileSearch || f.path.toLowerCase().includes(fileSearch.toLowerCase());
      const matchesLayer = layerFilter === 'All' || f.layer === layerFilter;
      return matchesSearch && matchesLayer;
    })
    .sort((a, b) => {
      if (fileSort === 'complexity') return b.complexity - a.complexity;
      if (fileSort === 'loc') return b.lineCount - a.lineCount;
      if (fileSort === 'maintainability') return a.maintainabilityIndex - b.maintainabilityIndex;
      return a.path.localeCompare(b.path);
    });

  const layers = ['All', ...Array.from(new Set(Object.values(fileMetrics || {}).map((m) => m.layer)))];

  // Findings rows
  const severityRank: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  const filteredIssues = issues
    .filter((issue) => {
      const matchesSearch =
        !issueSearch ||
        issue.title.toLowerCase().includes(issueSearch.toLowerCase()) ||
        issue.filePath.toLowerCase().includes(issueSearch.toLowerCase());
      const matchesCat = selectedCategory === 'All' || issue.category === selectedCategory;
      const matchesSev = selectedSeverity === 'All' || issue.severity === selectedSeverity;
      return matchesSearch && matchesCat && matchesSev;
    })
    .sort((a, b) => (severityRank[a.severity] ?? 4) - (severityRank[b.severity] ?? 4));

  const handleRefactor = (issue: CodeIssue) => {
    const originalCode = activeRepo?.files[issue.filePath] || '';
    generateProposal({
      filePath: issue.filePath,
      originalCode,
      issue,
    });
    router.push(`/refactor/${activeRepoId}`);
  };

  const qualityDimensions = [
    { label: 'Maintainability', score: subScores.maintainability },
    { label: 'Complexity', score: subScores.complexity },
    { label: 'Security', score: subScores.security },
    { label: 'Duplication', score: subScores.duplication },
    { label: 'Architecture', score: subScores.architecture },
    { label: 'Testing', score: subScores.testing },
  ];

  const hotspotEntries = Object.entries(couplingMap || {})
    .filter(([, m]) => m.afferent > 0 || m.efferent > 0)
    .sort((a, b) => b[1].instability - a[1].instability)
    .slice(0, 6);

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title={activeRepo?.owner ? `${activeRepo.owner}/${activeRepo.name}` : activeRepo?.name || 'Code Analysis'}
        description={mounted ? `Static AST analysis completed ${new Date(timestamp).toLocaleString()}` : "Static AST analysis completed"}
        badge={<HealthScoreIndicator score={healthScore} grade={healthGrade} />}
        actions={
          <Button variant="primary" size="sm" onClick={() => runAnalysis()} isLoading={isAnalyzing}>
            <RefreshCcw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            <span>{isAnalyzing ? 'Re-analyzing...' : 'Re-analyze'}</span>
          </Button>
        }
      />

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Files" value={totalFiles} sublabel="Parsed source modules" icon={FileCode2} tone="indigo" />
        <StatCard label="Lines of Code" value={totalLines.toLocaleString()} sublabel="Across analyzed files" icon={Layers} tone="info" />
        <StatCard
          label="Total Issues"
          value={counts.totalIssues}
          sublabel={`${counts.critical} Critical • ${counts.high} High`}
          icon={Bug}
          tone={counts.critical > 0 ? 'danger' : 'warning'}
        />
        <StatCard
          label="Average Complexity"
          value={averageComplexity}
          sublabel="Cyclomatic complexity per file"
          icon={Gauge}
          tone={averageComplexity > 10 ? 'warning' : 'success'}
        />
      </div>

      {/* Code Quality Overview & Issue Severity Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <SectionCard
            title="Code Quality Overview"
            subtitle="Sub-scores across maintainability, complexity, security, and architecture"
            className="h-full"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {qualityDimensions.map((dim) => {
                const barColor =
                  dim.score >= 85 ? 'bg-[#16A34A]' : dim.score >= 65 ? 'bg-[#D97706]' : 'bg-[#DC2626]';
                return (
                  <div key={dim.label} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-[#0F172A]">{dim.label}</span>
                      <span className="font-semibold text-[#0F172A] tabular-nums">{dim.score}/100</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${Math.min(100, Math.max(0, dim.score))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </div>

        <div className="lg:col-span-5">
          <SectionCard
            title="Issue Severity Distribution"
            subtitle={`${counts.totalIssues} findings grouped by impact`}
            className="h-full"
          >
            <div className="space-y-3.5">
              {[
                { label: 'Critical', count: counts.critical, color: '#DC2626' },
                { label: 'High', count: counts.high, color: '#D97706' },
                { label: 'Medium', count: counts.medium, color: '#0284C7' },
                { label: 'Low', count: counts.low, color: '#64748B' },
              ].map((sev) => {
                const pct = counts.totalIssues > 0 ? Math.round((sev.count / counts.totalIssues) * 100) : 0;
                return (
                  <div key={sev.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <SeverityBadge severity={sev.label} />
                      <span className="font-medium text-[#0F172A] tabular-nums">
                        {sev.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: sev.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* File Metrics Table */}
      <SectionCard
        title="File Metrics Table"
        subtitle="Complexity, nesting depth, maintainability index, and architectural layer per file"
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <SearchInput
              wrapperClassName="w-48"
              placeholder="Search files..."
              value={fileSearch}
              onChange={(e) => setFileSearch(e.target.value)}
            />
            <FilterDropdown
              value={layerFilter}
              onChange={(e) => setLayerFilter(e.target.value)}
              aria-label="Filter by architectural layer"
            >
              {layers.map((l) => (
                <option key={l} value={l}>
                  Layer: {l}
                </option>
              ))}
            </FilterDropdown>
            <FilterDropdown
              value={fileSort}
              onChange={(e) => setFileSort(e.target.value as any)}
              aria-label="Sort files"
            >
              <option value="complexity">Sort: Complexity</option>
              <option value="loc">Sort: LOC</option>
              <option value="maintainability">Sort: Lowest Maintainability</option>
              <option value="name">Sort: File Name</option>
            </FilterDropdown>
          </div>
        }
        contentClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="py-3 px-5">File</th>
                <th className="py-3 px-4">LOC</th>
                <th className="py-3 px-4">Complexity</th>
                <th className="py-3 px-4">Nesting Depth</th>
                <th className="py-3 px-4">Maintainability</th>
                <th className="py-3 px-4">Layer</th>
                <th className="py-3 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {fileRows.map((f) => {
                const status =
                  f.issuesCount === 0 && f.complexity <= 10
                    ? { label: 'Healthy', cls: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]' }
                    : f.complexity > 15 || f.issuesCount > 2
                      ? { label: 'Needs Refactor', cls: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]' }
                      : { label: 'Review', cls: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]' };

                return (
                  <tr key={f.path} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-5 font-mono text-xs font-medium text-[#0F172A]">
                      {f.path}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[#475569]">{f.lineCount}</td>
                    <td className="py-3 px-4 tabular-nums font-semibold text-[#0F172A]">
                      {f.complexity}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[#475569]">{f.maxNesting}</td>
                    <td className="py-3 px-4 tabular-nums">
                      <span
                        className={`font-semibold ${
                          f.maintainabilityIndex >= 75
                            ? 'text-[#16A34A]'
                            : f.maintainabilityIndex >= 50
                              ? 'text-[#D97706]'
                              : 'text-[#DC2626]'
                        }`}
                      >
                        {Math.round(f.maintainabilityIndex)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]">
                        {f.layer}
                      </span>
                    </td>
                    <td className="py-3 px-5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${status.cls}`}>
                        {status.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Code Smells & Findings */}
      <SectionCard
        title="Code Smells & Static Findings"
        subtitle="Filterable AST security, complexity, performance, and architecture findings"
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <SearchInput
              wrapperClassName="w-48"
              placeholder="Search findings..."
              value={issueSearch}
              onChange={(e) => setIssueSearch(e.target.value)}
            />
            <FilterDropdown
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              aria-label="Filter by severity"
            >
              <option value="All">Severity: All</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </FilterDropdown>
            <FilterDropdown
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">Category: All</option>
              <option value="Security">Security</option>
              <option value="Complexity">Complexity</option>
              <option value="Performance">Performance</option>
              <option value="Architecture">Architecture</option>
              <option value="Duplication">Duplication</option>
            </FilterDropdown>
          </div>
        }
        contentClassName="p-0"
      >
        {filteredIssues.length === 0 ? (
          <div className="p-10 text-center text-[13px] text-[#475569] flex flex-col items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
            <span>No findings match your current filters.</span>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filteredIssues.map((issue) => (
              <div
                key={issue.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <SeverityBadge severity={issue.severity} />
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F1F5F9] text-[#475569]">
                      {issue.category}
                    </span>
                    <span className="text-sm font-semibold text-[#0F172A]">{issue.title}</span>
                  </div>
                  <p className="text-xs font-mono text-[#475569]">
                    {issue.filePath}:{issue.line}
                  </p>
                  <p className="text-[13px] text-[#475569]">{issue.why}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => setSelectedIssueForReview(issue)}
                  >
                    Inspect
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
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Dependency & Coupling Metrics + Duplication */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard
          title={
            <span className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-[#4F46E5]" />
              <span>Dependency & Coupling Metrics</span>
            </span>
          }
          subtitle="Afferent/efferent coupling and circular dependency detection"
        >
          <div className="space-y-3">
            {circularDependencies.length > 0 && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{circularDependencies.length} circular dependency cycle(s) detected.</span>
              </div>
            )}

            {hotspotEntries.length === 0 ? (
              <p className="text-[13px] text-[#475569]">No cross-module coupling edges detected.</p>
            ) : (
              <div className="space-y-2">
                {hotspotEntries.map(([file, m]) => (
                  <div
                    key={file}
                    className="flex items-center justify-between p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
                  >
                    <span className="font-mono text-[#0F172A] truncate pr-3">{file}</span>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums text-[#475569]">
                      <span>In: <strong className="text-[#0F172A]">{m.afferent}</strong></span>
                      <span>Out: <strong className="text-[#0F172A]">{m.efferent}</strong></span>
                      <span>Instability: <strong className="text-[#4F46E5]">{m.instability}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title={
            <span className="flex items-center gap-2">
              <Copy className="w-4 h-4 text-[#4F46E5]" />
              <span>Duplicated Code Blocks</span>
            </span>
          }
          subtitle="Repeated logic segments identified across files"
        >
          {duplicates.length === 0 ? (
            <p className="text-[13px] text-[#475569]">No significant code duplication detected.</p>
          ) : (
            <div className="space-y-2.5">
              {duplicates.slice(0, 5).map((dup, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                  <div className="text-xs font-semibold text-[#0F172A]">
                    {dup.lines} duplicated lines across {dup.files.length} file(s)
                  </div>
                  <div className="text-[11px] font-mono text-[#475569] truncate">
                    {dup.files.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <FindingInspectorModal
        issue={selectedIssueForReview}
        onClose={() => setSelectedIssueForReview(null)}
      />
    </div>
  );
}
