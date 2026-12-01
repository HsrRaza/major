'use client';

import React, { use } from 'react';
import { useRouter } from 'next/navigation';
import { FolderGit2, ArrowLeft, Sparkles, Network, SearchCode } from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { Button } from '@/components/ui/Button';
import { FileExplorerTable } from '@/components/dashboard/FileExplorerTable';
import { PageHeader } from '@/components/ui/Primitives';

export default function RepositoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const resolvedParams = use(params);
  const repoId = resolvedParams.id;

  const { repositories, setActiveRepoId } = useRepoStore();
  const repo = repositories.find((r) => r.id === repoId) || repositories[0];

  const handleActivateAndGo = (path: string) => {
    setActiveRepoId(repo.id);
    router.push(path);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title={repo.owner ? `${repo.owner}/${repo.name}` : repo.name}
        description={repo.description || 'Repository file breakdown and metrics.'}
        badge={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]">
            <FolderGit2 className="w-3.5 h-3.5" />
            <span>{Object.keys(repo.files).length} files</span>
          </span>
        }
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={() => router.push('/repositories')}>
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleActivateAndGo(`/architecture/${repo.id}`)}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Architecture</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleActivateAndGo(`/analysis/${repo.id}`)}
            >
              <SearchCode className="w-3.5 h-3.5" />
              <span>Analysis</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleActivateAndGo('/dashboard')}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Open in Dashboard</span>
            </Button>
          </>
        }
      />

      <FileExplorerTable />
    </div>
  );
}
