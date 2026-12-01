'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FolderGit2,
  ChevronDown,
  RefreshCcw,
  Upload,
  Search,
  ChevronRight,
  Menu,
  Bot,
} from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { Button } from '@/components/ui/Button';

interface AppHeaderProps {
  onOpenCommandPalette: () => void;
  onOpenImporter: () => void;
  onOpenMobileMenu?: () => void;
  onToggleAssistant?: () => void;
}

const SECTION_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  repositories: 'Repositories',
  analysis: 'Analysis',
  architecture: 'Architecture',
  refactor: 'Refactoring Studio',
  tests: 'Test Lab',
  issues: 'Issues',
  assistant: 'AI Assistant',
  history: 'History',
  settings: 'Settings',
};

export function AppHeader({
  onOpenCommandPalette,
  onOpenImporter,
  onOpenMobileMenu,
  onToggleAssistant,
}: AppHeaderProps) {
  const pathname = usePathname();
  const {
    repositories,
    activeRepoId,
    setActiveRepoId,
    isAnalyzing,
    runAnalysis,
  } = useRepoStore();

  const pathParts = pathname.split('/').filter(Boolean);
  const sectionKey = pathParts[0] || 'dashboard';
  const breadcrumbSection = SECTION_LABELS[sectionKey] || sectionKey;

  return (
    <header className="h-14 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0 select-none">
      {/* Left: Mobile Menu + Breadcrumbs + Repo Selector */}
      <div className="flex items-center gap-3 min-w-0">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="p-1.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] border border-[#E2E8F0] lg:hidden transition-colors cursor-pointer"
            title="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#475569] shrink-0">
          <Link href="/dashboard" className="text-[#475569] hover:text-[#0F172A] transition-colors">
            PatchPilot
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1]" />
          <span className="text-[#0F172A] font-semibold">{breadcrumbSection}</span>
        </div>

        <div className="h-4 w-px bg-[#E2E8F0] hidden sm:block shrink-0" />

        {/* Repository Selector */}
        <div className="relative hidden sm:block">
          <div className="flex items-center gap-2 bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-xs text-[#0F172A] transition-all">
            <FolderGit2 className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
            <select
              value={activeRepoId}
              onChange={(e) => setActiveRepoId(e.target.value)}
              aria-label="Select active repository"
              className="bg-transparent text-xs text-[#0F172A] font-medium focus:outline-none appearance-none pr-5 cursor-pointer max-w-[190px] truncate"
            >
              {repositories.map((repo) => (
                <option key={repo.id} value={repo.id} className="bg-white text-[#0F172A]">
                  {repo.owner ? `${repo.owner}/${repo.name}` : repo.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Center: Command Palette Trigger */}
      <div className="hidden lg:flex items-center flex-1 max-w-sm justify-center">
        <button
          onClick={onOpenCommandPalette}
          className="w-full flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] text-xs text-[#475569] hover:text-[#0F172A] transition-all cursor-pointer group"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#4F46E5] transition-colors shrink-0" />
            <span className="truncate">Search commands, pages, or files...</span>
          </span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-[#475569] bg-white border border-[#E2E8F0] rounded shrink-0">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: AI Assistant Shortcut + Import + Scan */}
      <div className="flex items-center gap-2 shrink-0">
        {onToggleAssistant && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleAssistant}
            className="hidden md:inline-flex"
            title="Toggle AI Assistant Drawer"
          >
            <Bot className="w-4 h-4 text-[#4F46E5]" />
            <span>Assistant</span>
          </Button>
        )}

        <Button
          variant="secondary"
          size="sm"
          onClick={onOpenImporter}
          className="hidden sm:inline-flex"
        >
          <Upload className="w-3.5 h-3.5 text-[#475569]" />
          <span>Import</span>
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={() => runAnalysis()}
          isLoading={isAnalyzing}
        >
          <RefreshCcw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{isAnalyzing ? 'Analyzing...' : 'Analyze'}</span>
        </Button>
      </div>
    </header>
  );
}
