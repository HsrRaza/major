'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FolderGit2,
  Upload,
  ArrowRight,
  GitBranch,
  LayoutGrid,
  List,
  Network,
  SearchCode,
} from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { Button } from '@/components/ui/Button';
import { RepoImporterModal } from '@/components/repository/RepoImporterModal';
import { analyzeCodebase } from '@/services/staticAnalyzer';
import {
  PageHeader,
  SearchInput,
  FilterDropdown,
  HealthScoreIndicator,
} from '@/components/ui/Primitives';
import { EmptyState } from '@/components/shared/EmptyState';

export default function RepositoriesPage() {
  const router = useRouter();
  const { repositories, activeRepoId, setActiveRepoId } = useRepoStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'files' | 'health'>('name');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [isImporterOpen, setIsImporterOpen] = useState(false);

  const repoCards = repositories.map((repo) => {
    const fileCount = Object.keys(repo.files).length;
    const totalLines = Object.values(repo.files).reduce(
      (acc, code) => acc + (code?.split('\n').length || 0),
      0
    );
    const analysis = analyzeCodebase(repo.files);

    const sourceType = repo.id.startsWith('gh-')
      ? 'GitHub'
      : repo.id.startsWith('zip-')
        ? 'ZIP'
        : repo.isCustom
          ? 'Custom'
          : 'Sample';

    return {
      ...repo,
      sourceType,
      fileCount,
      totalLines,
      healthScore: analysis.healthScore,
      healthGrade: analysis.healthGrade,
      issuesCount: analysis.counts.totalIssues,
      language: repo.language || 'JavaScript',
      lastAnalyzed: repo.importedAt
        ? new Date(repo.importedAt).toLocaleDateString()
        : 'Ready',
    };
  });

  const filtered = repoCards.filter(
    (r) =>
      r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.owner && r.owner.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.language && r.language.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'files') return b.fileCount - a.fileCount;
    if (sortBy === 'health') return b.healthScore - a.healthScore;
    return a.name.localeCompare(b.name);
  });

  const openRepo = (id: string, target: 'dashboard' | 'analysis' | 'architecture') => {
    setActiveRepoId(id);
    if (target === 'analysis') router.push(`/analysis/${id}`);
    else if (target === 'architecture') router.push(`/architecture/${id}`);
    else router.push('/dashboard');
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title="Repositories"
        description="Manage and analyze your codebases."
        actions={
          <Button variant="primary" size="sm" onClick={() => setIsImporterOpen(true)}>
            <Upload className="w-3.5 h-3.5" />
            <span>Import Repository</span>
          </Button>
        }
      />

      {/* Filter & View Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          wrapperClassName="w-full sm:w-72"
          placeholder="Search repositories by name, owner, or language..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="flex items-center gap-2.5 flex-wrap">
          <FilterDropdown
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'files' | 'health')}
            aria-label="Sort repositories"
          >
            <option value="name">Sort: Name</option>
            <option value="health">Sort: Health Score</option>
            <option value="files">Sort: File Count</option>
          </FilterDropdown>

          <div className="flex items-center rounded-lg bg-white border border-[#E2E8F0] p-0.5">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
              title="Card grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
              title="Table list view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No repositories match your search"
          description="Try adjusting your search filter or import a new GitHub repository or ZIP archive."
          actionLabel="Import Repository"
          onAction={() => setIsImporterOpen(true)}
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sorted.map((repo) => {
            const isActive = repo.id === activeRepoId;

            return (
              <div
                key={repo.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 transition-all duration-150 shadow-2xs ${
                  isActive
                    ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/15'
                    : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                        <FolderGit2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-[#0F172A] truncate">
                          {repo.name}
                        </h3>
                        <p className="text-xs text-[#475569] truncate">
                          {repo.owner || 'workspace'} • {repo.language}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0]">
                        {repo.sourceType}
                      </span>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]">
                          Active
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-[13px] text-[#475569] line-clamp-2 leading-relaxed">
                    {repo.description || 'Source codebase ready for static analysis and AI refactoring.'}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#475569] block">Files</span>
                      <span className="text-sm font-semibold text-[#0F172A] tabular-nums">
                        {repo.fileCount}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#475569] block">Issues</span>
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          repo.issuesCount > 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'
                        }`}
                      >
                        {repo.issuesCount}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#475569] block">Health</span>
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          repo.healthScore >= 85
                            ? 'text-[#16A34A]'
                            : repo.healthScore >= 65
                              ? 'text-[#D97706]'
                              : 'text-[#DC2626]'
                        }`}
                      >
                        {repo.healthScore}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="inline-flex items-center gap-1 text-xs text-[#475569] font-mono">
                      <GitBranch className="w-3.5 h-3.5 text-[#94A3B8]" />
                      {repo.defaultBranch || 'main'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => openRepo(repo.id, 'architecture')}
                        title="View Architecture"
                      >
                        <Network className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => openRepo(repo.id, 'analysis')}
                      >
                        <SearchCode className="w-3.5 h-3.5" />
                        <span>Analyze</span>
                      </Button>
                      <Button
                        variant="primary"
                        size="xs"
                        onClick={() => openRepo(repo.id, 'dashboard')}
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-2xs overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] text-[#475569] uppercase tracking-wider bg-[#F8FAFC] font-semibold">
                <th className="py-3 px-4">Repository</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Files</th>
                <th className="py-3 px-4">Last Analyzed</th>
                <th className="py-3 px-4">Health</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {sorted.map((repo) => {
                const isActive = repo.id === activeRepoId;
                return (
                  <tr key={repo.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <FolderGit2 className="w-4 h-4 text-[#4F46E5] shrink-0" />
                        <div>
                          <div className="font-semibold text-[#0F172A]">{repo.name}</div>
                          <div className="text-xs text-[#475569] truncate max-w-xs">
                            {repo.description || repo.owner || 'workspace'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569]">
                        {repo.sourceType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A] tabular-nums">
                      {repo.fileCount}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569]">{repo.lastAnalyzed}</td>
                    <td className="py-3.5 px-4">
                      <HealthScoreIndicator score={repo.healthScore} grade={repo.healthGrade} />
                    </td>
                    <td className="py-3.5 px-4">
                      {isActive ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]">
                          Active
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0]">
                          Ready
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => openRepo(repo.id, 'architecture')}
                        >
                          Architecture
                        </Button>
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => openRepo(repo.id, 'analysis')}
                        >
                          Analyze
                        </Button>
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => openRepo(repo.id, 'dashboard')}
                        >
                          Open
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

      <RepoImporterModal isOpen={isImporterOpen} onClose={() => setIsImporterOpen(false)} />
    </div>
  );
}
