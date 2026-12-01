'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FlaskConical,
  Play,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  FileCode,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Clock,
} from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { useHistoryStore } from '@/stores/historyStore';
import { useRefactorStore } from '@/stores/refactorStore';
import { Button } from '@/components/ui/Button';
import {
  PageHeader,
  StatCard,
  SectionCard,
  LoadingState,
} from '@/components/ui/Primitives';

export function TestRunnerConsole() {
  const router = useRouter();
  const {
    getActiveRepo,
    activeRepoId,
    testResult,
    runTests,
    isRunningTests,
    updateActiveRepoFile,
  } = useRepoStore();

  const historyLogs = useHistoryStore((state) => state.logs);
  const markRolledBack = useHistoryStore((state) => state.markRolledBack);
  const { generateProposal } = useRefactorStore();

  const [filterMode, setFilterMode] = useState<'All' | 'Failed' | 'Passed'>('All');
  const [expandedSuites, setExpandedSuites] = useState<Record<string, boolean>>({});

  React.useEffect(() => {
    if (!testResult && !isRunningTests) {
      runTests();
    }
  }, []);

  const activeRepo = getActiveRepo();
  const summary = testResult?.summary || { total: 0, passed: 0, failed: 0, durationMs: 0 };
  const skippedCount = Math.max(0, summary.total - summary.passed - summary.failed);
  const hasRegression = testResult?.hasRegression || summary.failed > 0;
  const testSuites = testResult?.testSuites || [];
  const hasTests = testResult?.hasTests !== false && testSuites.length > 0;

  const toggleSuite = (filePath: string) => {
    setExpandedSuites((prev) => ({
      ...prev,
      [filePath]: !(prev[filePath] ?? true),
    }));
  };

  const handleRollback = () => {
    const lastLog = historyLogs[0];
    if (!lastLog || !lastLog.originalCode) return;
    updateActiveRepoFile(lastLog.file, lastLog.originalCode);
    markRolledBack(lastLog.id);
  };

  const handleAutoPatch = () => {
    if (!testResult?.failedDetails) return;
    const targetSuite = testResult.failedDetails.suite;
    const errorMsg = testResult.failedDetails.error;
    const testName = testResult.failedDetails.testName;

    const cleanTarget = targetSuite.replace(/^tests\//, 'src/services/').replace(/\.test\.js$/, '.js');
    const targetFile = activeRepo?.files[cleanTarget]
      ? cleanTarget
      : Object.keys(activeRepo?.files || {})[0] || '';
    const originalCode = activeRepo?.files[targetFile] || '';

    generateProposal({
      filePath: targetFile,
      originalCode,
      customPrompt: `Fix regression in test "${testName}": ${errorMsg}`,
    });
    router.push(`/refactor/${activeRepoId}`);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title="Test Lab"
        description="In-memory sandboxed Node VM test runner for verifying refactoring changes."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => runTests()}
            isLoading={isRunningTests}
            disabled={isRunningTests}
          >
            <Play className="w-3.5 h-3.5" />
            <span>{isRunningTests ? 'Running Tests...' : 'Run Tests'}</span>
          </Button>
        }
      />

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Tests"
          value={summary.total}
          sublabel={`${summary.durationMs}ms execution time`}
          icon={FlaskConical}
          tone="indigo"
        />
        <StatCard
          label="Passed"
          value={summary.passed}
          sublabel="Assertions succeeded"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Failed"
          value={summary.failed}
          sublabel={hasRegression ? 'Regression detected' : 'Zero failures'}
          icon={XCircle}
          tone={summary.failed > 0 ? 'danger' : 'neutral'}
        />
        <StatCard
          label="Skipped"
          value={skippedCount}
          sublabel="Pending or skipped cases"
          icon={Clock}
          tone={skippedCount > 0 ? 'warning' : 'neutral'}
        />
      </div>

      {/* Regression Banner */}
      {hasRegression && testResult?.failedDetails && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Regression Detected in {testResult.failedDetails.suite}
              </h3>
              <p className="text-xs font-mono text-[#DC2626]">
                {testResult.failedDetails.testName}: {testResult.failedDetails.error}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {historyLogs.length > 0 && (
              <Button variant="secondary" size="sm" onClick={handleRollback}>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Rollback Last Change</span>
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={handleAutoPatch}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto-Fix in Studio</span>
            </Button>
          </div>
        </div>
      )}

      {isRunningTests && !testResult ? (
        <LoadingState message="Executing repository test suites inside Node VM sandbox..." />
      ) : !hasTests ? (
        <SectionCard title="Test Execution Summary">
          <p className="text-[13px] text-[#475569]">
            {testResult?.message || 'No unit test files (.test.js / .spec.js) found in this repository.'}
          </p>
        </SectionCard>
      ) : (
        <SectionCard
          title="Test Suites & Results"
          subtitle="Click a suite to inspect individual assertions and error traces"
          action={
            <div className="flex items-center rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-0.5 text-xs">
              {(['All', 'Passed', 'Failed'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setFilterMode(mode)}
                  className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                    filterMode === mode
                      ? 'bg-white text-[#4F46E5] font-semibold shadow-2xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          }
          contentClassName="p-0 divide-y divide-[#E2E8F0]"
        >
          {testSuites.map((suite) => {
            const isExpanded = expandedSuites[suite.file] ?? true;
            const visibleTests = suite.tests.filter((t) => {
              if (filterMode === 'Passed') return t.passed;
              if (filterMode === 'Failed') return !t.passed;
              return true;
            });

            if (visibleTests.length === 0) return null;

            return (
              <div key={suite.file} className="bg-white">
                <button
                  onClick={() => toggleSuite(suite.file)}
                  className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-[#94A3B8]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
                    )}
                    <FileCode className="w-4 h-4 text-[#4F46E5]" />
                    <span className="text-xs font-mono font-semibold text-[#0F172A]">
                      {suite.file}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="px-2 py-0.5 rounded-full bg-[#F0FDF4] text-[#16A34A] font-semibold">
                      {suite.passed} passed
                    </span>
                    {suite.failed > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#DC2626] font-semibold">
                        {suite.failed} failed
                      </span>
                    )}
                    <span className="text-[#94A3B8] font-mono">{suite.durationMs}ms</span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-4 space-y-2">
                    {visibleTests.map((t, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-lg border font-mono text-xs flex flex-col gap-1.5 ${
                          t.passed
                            ? 'bg-[#F0FDF4]/50 border-[#BBF7D0] text-[#0F172A]'
                            : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2">
                            {t.passed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                            )}
                            <span>{t.name}</span>
                          </span>
                          <span className="text-[11px] text-[#475569]">{t.durationMs}ms</span>
                        </div>
                        {t.error && (
                          <pre className="text-[11px] text-[#DC2626] bg-white/80 p-2 rounded border border-[#FECACA] overflow-x-auto">
                            {t.error}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </SectionCard>
      )}
    </div>
  );
}
