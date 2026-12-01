'use client';

import React, { useState } from 'react';
import {
  Upload,
  FolderGit2,
  AlertTriangle,
  FileArchive,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { useRepoStore } from '@/stores/repoStore';
import { uploadZipArchive, importGithubRepo } from '@/lib/api';
import { Repository } from '@/types/repository';

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

interface RepoImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RepoImporterModal({ isOpen, onClose }: RepoImporterModalProps) {
  const [activeTab, setActiveTab] = useState<'sample' | 'github' | 'zip' | 'direct'>('sample');
  const [githubUrl, setGithubUrl] = useState('');
  const [githubBranch, setGithubBranch] = useState('main');
  const [directName, setDirectName] = useState('custom-module');
  const [directPath, setDirectPath] = useState('src/index.js');
  const [directCode, setDirectCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { repositories, setActiveRepoId, importCustomRepo } = useRepoStore();

  const handleSelectSample = (id: string) => {
    setActiveRepoId(id);
    onClose();
  };

  const handleGithubImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubUrl.trim()) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await importGithubRepo(githubUrl.trim(), githubBranch.trim() || 'main');
      const newRepo: Repository = {
        id: `gh-${Date.now()}`,
        name: data.repoName.split('/')[1] || data.repoName,
        owner: data.repoName.split('/')[0] || 'github',
        description: `Imported from GitHub repository: ${githubUrl}`,
        language: 'JavaScript / TypeScript',
        defaultBranch: data.branch || 'main',
        files: data.files,
        isCustom: true,
        importedAt: new Date().toISOString(),
      };

      importCustomRepo(newRepo);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to import GitHub repository.');
    } finally {
      setIsLoading(false);
    }
  };

  const processZipFile = async (file: File) => {
    if (!file.name.endsWith('.zip')) {
      setErrorMessage('Please upload a valid .zip archive file.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await uploadZipArchive(file);
      const newRepo: Repository = {
        id: `zip-${Date.now()}`,
        name: data.repoName,
        owner: 'local-upload',
        description: `Imported ZIP archive (${data.fileCount} code files)`,
        language: 'Auto-detected',
        defaultBranch: 'main',
        files: data.files,
        isCustom: true,
        importedAt: new Date().toISOString(),
      };

      importCustomRepo(newRepo);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to extract ZIP archive.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await processZipFile(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await processZipFile(file);
  };

  const handleDirectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!directCode.trim() || !directPath.trim()) return;

    const newRepo: Repository = {
      id: `custom-${Date.now()}`,
      name: directName.trim() || 'custom-codebase',
      owner: 'developer',
      description: 'Custom code snippet workspace',
      language: 'JavaScript',
      defaultBranch: 'main',
      files: {
        'package.json': JSON.stringify({ name: directName.trim(), version: '1.0.0' }, null, 2),
        [directPath.trim()]: directCode,
      },
      isCustom: true,
      importedAt: new Date().toISOString(),
    };

    importCustomRepo(newRepo);
    onClose();
  };

  const tabs: Array<{ id: 'sample' | 'github' | 'zip' | 'direct'; label: string }> = [
    { id: 'sample', label: 'Sample Repositories' },
    { id: 'github', label: 'GitHub Import' },
    { id: 'zip', label: 'Upload ZIP' },
    { id: 'direct', label: 'Paste Code' },
  ];

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
            <FolderGit2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F172A]">Import Repository</h3>
            <p className="text-xs text-[#475569] font-normal">
              Import a public GitHub repository, upload a ZIP archive, or load a sample codebase.
            </p>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-1.5 border-b border-[#E2E8F0] pb-3 flex-wrap">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setActiveTab(t.id);
                setErrorMessage(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#4F46E5] text-white'
                  : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {activeTab === 'sample' && (
          <div className="grid grid-cols-1 gap-2.5">
            {repositories.map((repo) => (
              <div
                key={repo.id}
                onClick={() => handleSelectSample(repo.id)}
                className="p-4 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF]/30 transition-all cursor-pointer flex items-center justify-between gap-4 group"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-[#0F172A] group-hover:text-[#4F46E5] transition-colors">
                      {repo.owner ? `${repo.owner}/${repo.name}` : repo.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569]">
                      {Object.keys(repo.files).length} files
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] line-clamp-1">{repo.description}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#4F46E5] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'github' && (
          <form onSubmit={handleGithubImport} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#0F172A]">
                Public GitHub Repository URL or owner/repo
              </label>
              <input
                type="text"
                required
                placeholder="https://github.com/expressjs/express or expressjs/express"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#0F172A]">Branch</label>
              <input
                type="text"
                value={githubBranch}
                onChange={(e) => setGithubBranch(e.target.value)}
                placeholder="main"
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-[13px] font-mono text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" size="md" isLoading={isLoading}>
                <GithubIcon className="w-4 h-4" />
                <span>{isLoading ? 'Importing Repository...' : 'Import from GitHub'}</span>
              </Button>
            </div>
          </form>
        )}

        {activeTab === 'zip' && (
          <div className="space-y-4">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-10 text-center flex flex-col items-center justify-center gap-3 cursor-pointer transition-all ${
                isDragging
                  ? 'border-[#4F46E5] bg-[#EEF2FF]/50'
                  : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#4F46E5]/60 hover:bg-[#EEF2FF]/20'
              }`}
            >
              <input
                type="file"
                accept=".zip"
                onChange={handleZipUpload}
                className="hidden"
                disabled={isLoading}
              />
              <div className="w-12 h-12 rounded-xl bg-white border border-[#E2E8F0] text-[#4F46E5] flex items-center justify-center shadow-2xs">
                {isLoading ? (
                  <RefreshCw className="w-6 h-6 animate-spin" />
                ) : (
                  <FileArchive className="w-6 h-6" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#0F172A]">
                  {isLoading ? 'Extracting ZIP archive...' : 'Drop your .zip repository here, or click to browse'}
                </p>
                <p className="text-xs text-[#475569]">
                  Max 25 MB. Automatically filters node_modules, .git, and binary assets.
                </p>
              </div>
            </label>
          </div>
        )}

        {activeTab === 'direct' && (
          <form onSubmit={handleDirectSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0F172A]">Workspace Name</label>
                <input
                  type="text"
                  value={directName}
                  onChange={(e) => setDirectName(e.target.value)}
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 text-[13px] text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0F172A]">File Path</label>
                <input
                  type="text"
                  value={directPath}
                  onChange={(e) => setDirectPath(e.target.value)}
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 text-[13px] font-mono text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#0F172A]">Source Code</label>
              <textarea
                rows={7}
                required
                placeholder="Paste JavaScript or TypeScript code to analyze..."
                value={directCode}
                onChange={(e) => setDirectCode(e.target.value)}
                className="w-full bg-white border border-[#E2E8F0] rounded-lg p-3 text-xs font-mono text-[#0F172A] focus:outline-none focus:border-[#4F46E5]"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="md">
                <Upload className="w-4 h-4" />
                <span>Create Workspace</span>
              </Button>
            </div>
          </form>
        )}
      </div>
    </Dialog>
  );
}
