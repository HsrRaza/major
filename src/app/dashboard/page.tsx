'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Bug,
  FileCode2,
  Gauge,
  Upload,
  RefreshCcw,
  Network,
  Bot,
  FolderGit2,
  BarChart3,
  ArrowUpRight,
} from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { HealthRadialGauge } from '@/components/dashboard/HealthRadialGauge';
import { IssueDistribution } from '@/components/dashboard/IssueDistribution';
import { PriorityFindingsQueue } from '@/components/dashboard/PriorityFindingsQueue';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import { FindingInspectorModal } from '@/components/dashboard/FindingInspectorModal';
import { RepoImporterModal } from '@/components/repository/RepoImporterModal';
import { Button } from '@/components/ui/Button';
import { PageHeader, StatCard, SectionCard, LoadingState, HealthScoreIndicator } from '@/components/ui/Primitives';
import { CodeIssue } from '@/types/issue';

export default function DashboardPage() {
  const router = useRouter();
  const {
    repositories,
    activeRepoId,
    setActiveRepoId,
    getActiveRepo,
    analysisResult,
    isAnalyzing,
    runAnalysis,
  } = useRepoStore();

  const [selectedIssueForReview, setSelectedIssueForReview] = useState<CodeIssue | null>(null);
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const activeRepo = getActiveRepo();

  if (!analysisResult) {
    return <LoadingState message="Parsing AST and calculating repository health metrics..." />;
  }

  const {
    healthScore,
    healthGrade,
    scoreExplanation,
    subScores,
    counts,
    issues,
    fileMetrics,
    averageComplexity,
    maxComplexity,
    totalLines,
    totalFiles,
    timestamp,
  } = analysisResult;

  // Compute real Complexity Distribution buckets from fileMetrics
  const metricEntries = Object.values(fileMetrics || {});
  const complexityBuckets = [
    {
      label: 'Low (1–5)',
      count: metricEntries.filter((m) => m.complexity <= 5).length,
      color: '#16A34A',
    },
    {
      label: 'Moderate (6–10)',
      count: metricEntries.filter((m) => m.complexity >= 6 && m.complexity <= 10).length,
      color: '#0284C7',
    },
    {
      label: 'High (11–20)',
      count: metricEntries.filter((m) => m.complexity >= 11 && m.complexity <= 20).length,
      color: '#D97706',
    },
    {
      label: 'Critical (21+)',
      count: metricEntries.filter((m) => m.complexity >= 21).length,
      color: '#DC2626',
    },
  ];
  const maxBucketCount = Math.max(1, ...complexityBuckets.map((b) => b.count));

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <PageHeader
        title="Dashboard"
        description="Monitor code quality, architecture health, and refactoring progress."
        badge={
          <span className="text-xs text-[#475569] bg-white border border-[#E2E8F0] px-2.5 py-1 rounded-full">
            Last analyzed: {mounted ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
          </span>
        }
        actions={
          <>
            <select
              value={activeRepoId}
              onChange={(e) => setActiveRepoId(e.target.value)}
              aria-label="Repository selector"
              className="px-3 py-1.5 bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-lg text-[13px] font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5] cursor-pointer"
            >
              {repositories.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.owner ? `${r.owner}/${r.name}` : r.name}
                </option>
              ))}
            </select>
            <Button variant="secondary" size="sm" onClick={() => setIsImporterOpen(true)}>
              <Upload className="w-3.5 h-3.5" />
              <span>Import Repository</span>
            </Button>
            <Button variant="primary" size="sm" onClick={() => runAnalysis()} isLoading={isAnalyzing}>
              <RefreshCcw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
              <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Codebase'}</span>
            </Button>
          </>
        }
      />

      {/* Top 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Code Health Score"
          value={`${healthScore}/100`}
          sublabel={`Grade ${healthGrade} • Overall index`}
          icon={Activity}
          tone={healthScore >= 85 ? 'success' : healthScore >= 65 ? 'warning' : 'danger'}
        />
        <StatCard
          label="Total Issues"
          value={counts.totalIssues}
          sublabel={`${counts.critical} critical, ${counts.high} high`}
          icon={Bug}
          tone={counts.critical > 0 ? 'danger' : counts.high > 0 ? 'warning' : 'info'}
        />
        <StatCard
          label="Files Analyzed"
          value={totalFiles}
          sublabel={`${totalLines.toLocaleString()} lines of code`}
          icon={FileCode2}
          tone="indigo"
        />
        <StatCard
          label="Average Complexity"
          value={averageComplexity}
          sublabel={`Max cyclomatic complexity: ${maxComplexity}`}
          icon={Gauge}
          tone={averageComplexity > 10 ? 'warning' : 'info'}
        />
      </div>

      {/* Code Health Overview & Issue Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <HealthRadialGauge
            score={healthScore}
            grade={healthGrade}
            explanation={scoreExplanation}
            timestamp={timestamp}
            subScores={subScores}
          />
        </div>
        <div className="lg:col-span-5">
          <IssueDistribution counts={counts} />
        </div>
      </div>

      {/* Complexity Overview + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <SectionCard
            title={
              <span className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#4F46E5]" />
                <span>Complexity Overview</span>
              </span>
            }
            subtitle="Distribution of cyclomatic complexity across analyzed files"
            className="h-full"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-4 items-end h-40 pt-4 px-2 border-b border-[#E2E8F0]">
                {complexityBuckets.map((bucket) => {
                  const heightPct = Math.max(8, Math.round((bucket.count / maxBucketCount) * 100));
                  return (
                    <div key={bucket.label} className="flex flex-col items-center justify-end h-full gap-2 group">
                      <span className="text-xs font-semibold text-[#0F172A] tabular-nums">
                        {bucket.count}
                      </span>
                      <div
                        className="w-full max-w-[56px] rounded-t-lg transition-all duration-300 group-hover:opacity-85"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: bucket.color,
                        }}
                        title={`${bucket.label}: ${bucket.count} files`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-4 gap-4 text-center">
                {complexityBuckets.map((bucket) => (
                  <div key={bucket.label} className="space-y-0.5">
                    <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#0F172A]">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: bucket.color }}
                      />
                      <span className="truncate">{bucket.label.split(' ')[0]}</span>
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {bucket.label.match(/\((.*?)\)/)?.[1]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Quick Actions & Recent Analysis */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <SectionCard
            title="Quick Actions"
            subtitle="Jump directly to core engineering workflows"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => setIsImporterOpen(true)}
                className="flex items-center justify-between p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#EEF2FF] hover:border-[#C7D2FE] text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Upload className="w-4 h-4 text-[#4F46E5] shrink-0" />
                  <span className="text-[13px] font-medium text-[#0F172A] truncate">Import Repo</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#4F46E5]" />
              </button>

              <button
                onClick={() => runAnalysis()}
                className="flex items-center justify-between p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#EEF2FF] hover:border-[#C7D2FE] text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <RefreshCcw className="w-4 h-4 text-[#4F46E5] shrink-0" />
                  <span className="text-[13px] font-medium text-[#0F172A] truncate">Analyze Code</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#4F46E5]" />
              </button>

              <button
                onClick={() => router.push(`/architecture/${activeRepoId}`)}
                className="flex items-center justify-between p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#EEF2FF] hover:border-[#C7D2FE] text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Network className="w-4 h-4 text-[#4F46E5] shrink-0" />
                  <span className="text-[13px] font-medium text-[#0F172A] truncate">Architecture</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#4F46E5]" />
              </button>

              <button
                onClick={() => router.push('/assistant')}
                className="flex items-center justify-between p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#EEF2FF] hover:border-[#C7D2FE] text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Bot className="w-4 h-4 text-[#4F46E5] shrink-0" />
                  <span className="text-[13px] font-medium text-[#0F172A] truncate">AI Assistant</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#4F46E5]" />
              </button>
            </div>
          </SectionCard>

          <SectionCard title="Recent Analysis" subtitle="Active repository snapshot">
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                  <FolderGit2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#0F172A] truncate">
                    {activeRepo?.owner ? `${activeRepo.owner}/${activeRepo.name}` : activeRepo?.name}
                  </div>
                  <div className="text-xs text-[#475569]">
                    {mounted ? new Date(timestamp).toLocaleDateString() : '—'} • {totalFiles} files
                  </div>
                </div>
              </div>
              <HealthScoreIndicator score={healthScore} grade={healthGrade} />
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Critical Issues & Refactoring Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <PriorityFindingsQueue
            issues={issues}
            onSelectIssueForReview={(issue) => setSelectedIssueForReview(issue)}
          />
        </div>
        <div className="lg:col-span-4">
          <ActivityFeed />
        </div>
      </div>

      <FindingInspectorModal
        issue={selectedIssueForReview}
        onClose={() => setSelectedIssueForReview(null)}
      />

      <RepoImporterModal
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
      />
    </div>
  );
}
