'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Check,
  X,
  Download,
  Columns,
  AlignLeft,
  FileCode,
  AlertTriangle,
  RefreshCw,
  TrendingDown,
  GitPullRequest,
  FlaskConical,
} from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { useRefactorStore } from '@/stores/refactorStore';
import { useHistoryStore } from '@/stores/historyStore';
import { Button } from '@/components/ui/Button';
import { downloadPatchFile } from '@/lib/api';
import { RefactorAuditLog } from '@/types/refactor';
import { PRGeneratorModal } from './PRGeneratorModal';
import {
  PageHeader,
  SectionCard,
  SeverityBadge,
  SearchInput,
} from '@/components/ui/Primitives';

const DiffEditor = dynamic(
  async () => {
    const { loader, DiffEditor } = await import('@monaco-editor/react');
    loader.config({ paths: { vs: '/monaco/vs' } });
    return DiffEditor;
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full bg-[#F8FAFC] text-xs font-mono text-[#475569]">
        <RefreshCw className="w-4 h-4 animate-spin mr-2 text-[#4F46E5]" />
        Loading Monaco Diff Editor...
      </div>
    ),
  }
);

export function RefactoringStudio() {
  const router = useRouter();
  const {
    getActiveRepo,
    activeRepoId,
    selectedFilePath,
    setSelectedFilePath,
    updateActiveRepoFile,
    analysisResult,
    testResult,
  } = useRepoStore();

  const {
    proposal,
    isGenerating,
    generateProposal,
    selectedIssue,
    setSelectedIssue,
    clearProposal,
  } = useRefactorStore();
  const { addLog } = useHistoryStore();

  const [viewMode, setViewMode] = useState<'split' | 'unified'>('split');
  const [customPrompt, setCustomPrompt] = useState('');
  const [fileSearchTerm, setFileSearchTerm] = useState('');
  const [isPRModalOpen, setIsPRModalOpen] = useState(false);

  const activeRepo = getActiveRepo();
  const repoFiles = activeRepo?.files || {};
  const currentFile = selectedFilePath || Object.keys(repoFiles)[0] || '';
  const originalCode = repoFiles[currentFile] || '';

  const refactoredCode = proposal?.refactoredCode || originalCode;
  const metricsDelta = proposal?.metricsDelta;

  const promptPresets = [
    'Eliminate deeply nested conditionals using guard clauses',
    'Extract validator and helper routines into modular functions',
    'Remove unsafe eval and replace with safe parser',
    'Batch sequential loop queries with Promise.all',
    'Decouple dependencies and add strict type assertions',
  ];

  const handleTriggerRefactor = (promptToUse?: string) => {
    generateProposal({
      filePath: currentFile,
      originalCode,
      issue: selectedIssue,
      customPrompt: promptToUse || customPrompt,
    });
  };

  const handleAcceptRefactor = () => {
    if (!proposal || !proposal.refactoredCode) return;
    updateActiveRepoFile(currentFile, proposal.refactoredCode);

    const log: RefactorAuditLog = {
      id: `RF-${Date.now().toString().slice(-4)}`,
      file: currentFile,
      problem: proposal.summary || 'Applied clean architecture refactoring',
      originalCode,
      refactoredCode: proposal.refactoredCode,
      complexityBefore: metricsDelta?.complexityBefore || 1,
      complexityAfter: metricsDelta?.complexityAfter || 1,
      linesBefore: metricsDelta?.linesBefore || originalCode.split('\n').length,
      linesAfter: metricsDelta?.linesAfter || proposal.refactoredCode.split('\n').length,
      status: 'Applied',
      model: 'Groq',
      timestamp: new Date().toISOString(),
    };

    addLog(log);
    router.push(`/tests/${activeRepoId}`);
  };

  const handleRejectRefactor = () => {
    clearProposal();
  };

  const handleDownloadPatch = async () => {
    if (!proposal || !proposal.refactoredCode) return;
    try {
      await downloadPatchFile({
        filePath: currentFile,
        originalCode,
        refactoredCode: proposal.refactoredCode,
      });
    } catch (err) {
      console.error('Patch download error:', err);
    }
  };

  const allIssues = analysisResult?.issues || [];
  const fileIssues = allIssues.filter((i) => i.filePath === currentFile);
  const filteredFileList = Object.keys(repoFiles).filter((path) =>
    path.toLowerCase().includes(fileSearchTerm.toLowerCase())
  );

  // Proposal visual state
  const stateBadge = isGenerating
    ? { label: 'Generating...', cls: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]' }
    : proposal?.error
      ? { label: 'Failed', cls: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]' }
      : proposal
        ? { label: 'Proposal Ready', cls: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]' }
        : { label: 'Idle', cls: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]' };

  return (
    <div className="space-y-5 animate-fadeIn">
      <PageHeader
        title="Refactoring Studio"
        description="AI-powered code transformation with Monaco DiffEditor and automated regression verification."
        badge={
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${stateBadge.cls}`}>
            {stateBadge.label}
          </span>
        }
        actions={
          <>
            <div className="flex items-center rounded-lg bg-white border border-[#E2E8F0] p-0.5 text-xs">
              <button
                onClick={() => setViewMode('split')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
                  viewMode === 'split'
                    ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Split</span>
              </button>
              <button
                onClick={() => setViewMode('unified')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
                  viewMode === 'unified'
                    ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <AlignLeft className="w-3.5 h-3.5" />
                <span>Unified</span>
              </button>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => router.push(`/tests/${activeRepoId}`)}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Run Tests</span>
            </Button>

            {proposal && !proposal.error && (
              <>
                <Button variant="secondary" size="sm" onClick={handleDownloadPatch}>
                  <Download className="w-3.5 h-3.5" />
                  <span>.patch</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setIsPRModalOpen(true)}>
                  <GitPullRequest className="w-3.5 h-3.5" />
                  <span>PR Draft</span>
                </Button>
                <Button variant="danger" size="sm" onClick={handleRejectRefactor}>
                  <X className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </Button>
                <Button variant="primary" size="sm" onClick={handleAcceptRefactor}>
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply Refactoring</span>
                </Button>
              </>
            )}
          </>
        }
      />

      {/* Prompt Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Describe refactoring goal (e.g., Extract helper functions, reduce nesting, fix security flaw)..."
            className="flex-1 bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
          />
          <Button
            variant="primary"
            size="md"
            onClick={() => handleTriggerRefactor()}
            isLoading={isGenerating}
            disabled={!currentFile}
          >
            <Sparkles className="w-4 h-4" />
            <span>{isGenerating ? 'Generating Proposal...' : 'Generate Proposal'}</span>
          </Button>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-medium text-[#94A3B8] mr-1">Presets:</span>
          {promptPresets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setCustomPrompt(preset);
                handleTriggerRefactor(preset);
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] hover:text-[#4F46E5] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Panel Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Panel: Files & Issues */}
        <div className="lg:col-span-3 space-y-4">
          <SectionCard title="Repository Files" contentClassName="p-3 space-y-2.5">
            <SearchInput
              placeholder="Filter files..."
              value={fileSearchTerm}
              onChange={(e) => setFileSearchTerm(e.target.value)}
            />
            <div className="max-h-56 overflow-y-auto space-y-1">
              {filteredFileList.map((file) => {
                const isSelected = file === currentFile;
                const issueCount = allIssues.filter((i) => i.filePath === file).length;
                return (
                  <button
                    key={file}
                    onClick={() => {
                      setSelectedFilePath(file);
                      setSelectedIssue(null);
                      clearProposal();
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate font-mono">
                      <FileCode className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{file}</span>
                    </span>
                    {issueCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEF2F2] text-[#DC2626] shrink-0">
                        {issueCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard
            title={`Issues in File (${fileIssues.length})`}
            contentClassName="p-3 space-y-2 max-h-72 overflow-y-auto"
          >
            {fileIssues.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-4 text-center">
                No static issues detected in this file.
              </p>
            ) : (
              fileIssues.map((issue) => {
                const active = selectedIssue?.id === issue.id;
                return (
                  <button
                    key={issue.id}
                    onClick={() => setSelectedIssue(issue)}
                    className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer space-y-1.5 ${
                      active
                        ? 'border-[#4F46E5] bg-[#EEF2FF]/50'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <SeverityBadge severity={issue.severity} />
                      <span className="text-[11px] font-mono text-[#94A3B8]">L{issue.line}</span>
                    </div>
                    <p className="text-xs font-semibold text-[#0F172A] leading-snug">
                      {issue.title}
                    </p>
                    <p className="text-[11px] text-[#475569] line-clamp-2">{issue.why}</p>
                  </button>
                );
              })
            )}
          </SectionCard>
        </div>

        {/* Main Panel: Monaco DiffEditor */}
        <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl shadow-2xs overflow-hidden flex flex-col h-[560px]">
          <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
            <span className="text-xs font-mono font-semibold text-[#0F172A] truncate">
              {currentFile || 'No file selected'}
            </span>
            <span className="text-[11px] text-[#475569]">
              Original vs. Proposed
            </span>
          </div>

          {proposal?.error && (
            <div className="m-3 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{proposal.error}</span>
            </div>
          )}

          <div className="flex-1 min-h-0">
            <DiffEditor
              height="100%"
              language={currentFile.endsWith('.ts') || currentFile.endsWith('.tsx') ? 'typescript' : 'javascript'}
              original={originalCode}
              modified={refactoredCode}
              theme="vs"
              options={{
                readOnly: true,
                renderSideBySide: viewMode === 'split',
                minimap: { enabled: false },
                fontSize: 12,
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>
        </div>

        {/* Right Panel: Summary, Metrics & Risk */}
        <div className="lg:col-span-3 space-y-4">
          <SectionCard title="Proposal Summary" contentClassName="p-4 space-y-4">
            {!proposal ? (
              <div className="text-xs text-[#475569] py-6 text-center space-y-2">
                <Sparkles className="w-6 h-6 text-[#4F46E5] mx-auto opacity-80" />
                <p>Select an issue or enter a prompt to generate an AI refactoring proposal.</p>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase text-[#94A3B8]">
                    AI Explanation
                  </span>
                  <p className="text-[13px] text-[#0F172A] leading-relaxed">
                    {proposal.summary}
                  </p>
                </div>

                {metricsDelta && (
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E2E8F0]">
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#475569] block">Complexity</span>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                        <span>{metricsDelta.complexityBefore}</span>
                        <TrendingDown className="w-3.5 h-3.5 text-[#16A34A]" />
                        <span className="text-[#16A34A]">{metricsDelta.complexityAfter}</span>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#475569] block">Lines</span>
                      <div className="text-xs font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                        {metricsDelta.linesBefore} → {metricsDelta.linesAfter}
                      </div>
                    </div>
                  </div>
                )}

                {proposal.riskAssessment && proposal.riskAssessment.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0]">
                    <span className="text-[11px] font-semibold uppercase text-[#94A3B8]">
                      Risk Assessment
                    </span>
                    <ul className="space-y-1.5">
                      {proposal.riskAssessment.map((risk, idx) => (
                        <li
                          key={idx}
                          className="text-xs text-[#475569] flex items-start gap-1.5"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
                          <span>{risk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5">
              <span className="text-[11px] font-semibold uppercase text-[#94A3B8]">
                Verification Status
              </span>
              {testResult ? (
                <div
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
                    testResult.hasRegression
                      ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                      : 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]'
                  }`}
                >
                  {testResult.hasRegression
                    ? `Tests Failed (${testResult.summary.failed} failed)`
                    : `Tests Passed (${testResult.summary.passed}/${testResult.summary.total})`}
                </div>
              ) : (
                <p className="text-xs text-[#94A3B8]">Run Test Lab to verify changes.</p>
              )}
            </div>
          </SectionCard>
        </div>
      </div>

      <PRGeneratorModal
        isOpen={isPRModalOpen}
        onClose={() => setIsPRModalOpen(false)}
        targetFile={currentFile}
        problemSummary={proposal?.summary}
        repoName={activeRepo?.name || 'repository'}
        complexityBefore={metricsDelta?.complexityBefore}
        complexityAfter={metricsDelta?.complexityAfter}
        linesBefore={metricsDelta?.linesBefore}
        linesAfter={metricsDelta?.linesAfter}
      />
    </div>
  );
}
