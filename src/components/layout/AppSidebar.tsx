'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FolderGit2,
  SearchCode,
  Bug,
  Network,
  Sparkles,
  FlaskConical,
  Bot,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
  Layers,
  X,
  User,
} from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { useHistoryStore } from '@/stores/historyStore';
import { cn } from '@/lib/utils';

interface AppSidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  onCloseMobile?: () => void;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | null;
  badgeTone?: string;
}

export function AppSidebar({ isCollapsed, setIsCollapsed, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname();
  const { activeRepoId, analysisResult, testResult } = useRepoStore();
  const historyLogs = useHistoryStore((state) => state.logs);

  const issuesCount = analysisResult?.counts?.totalIssues || 0;
  const circularDepsCount = analysisResult?.circularDependencies?.length || 0;
  const testSummary = testResult?.summary;
  const hasRegression = testResult?.hasRegression;

  const navGroups: Array<{ group: string; items: NavItem[] }> = [
    {
      group: 'WORKSPACE',
      items: [
        {
          label: 'Dashboard',
          href: '/dashboard',
          icon: LayoutDashboard,
        },
        {
          label: 'Repositories',
          href: '/repositories',
          icon: FolderGit2,
        },
        {
          label: 'Analysis',
          href: `/analysis/${activeRepoId}`,
          icon: SearchCode,
          badge: issuesCount > 0 ? `${issuesCount}` : null,
          badgeTone: 'bg-[#F1F5F9] text-[#475569]',
        },
        {
          label: 'Architecture',
          href: `/architecture/${activeRepoId}`,
          icon: Network,
          badge: circularDepsCount > 0 ? `${circularDepsCount}` : null,
          badgeTone: 'bg-[#FEF2F2] text-[#DC2626]',
        },
        {
          label: 'Refactoring',
          href: `/refactor/${activeRepoId}`,
          icon: Sparkles,
          badge: 'AI',
          badgeTone: 'bg-[#EEF2FF] text-[#4F46E5]',
        },
        {
          label: 'Test Lab',
          href: `/tests/${activeRepoId}`,
          icon: FlaskConical,
          badge: testSummary && testSummary.total > 0 ? `${testSummary.passed}/${testSummary.total}` : null,
          badgeTone: hasRegression ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#F0FDF4] text-[#16A34A]',
        },
      ],
    },
    {
      group: 'INSIGHTS',
      items: [
        {
          label: 'Issues',
          href: '/issues',
          icon: Bug,
          badge: issuesCount > 0 ? `${issuesCount}` : null,
          badgeTone: 'bg-[#FEF2F2] text-[#DC2626]',
        },
        {
          label: 'AI Assistant',
          href: '/assistant',
          icon: Bot,
        },
        {
          label: 'History',
          href: '/history',
          icon: History,
          badge: historyLogs.length > 0 ? `${historyLogs.length}` : null,
          badgeTone: 'bg-[#F1F5F9] text-[#475569]',
        },
      ],
    },
    {
      group: 'PREFERENCES',
      items: [
        {
          label: 'Settings',
          href: '/settings',
          icon: Settings,
        },
      ],
    },
  ];

  const handleLinkClick = () => {
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <aside
      className={cn(
        'border-r border-[#E2E8F0] bg-white flex flex-col justify-between transition-all duration-200 shrink-0 select-none z-20 h-full',
        isCollapsed ? 'w-[68px]' : 'w-64'
      )}
    >
      <div className="flex flex-col min-h-0 flex-1">
        {/* Brand Header */}
        <div className="h-14 border-b border-[#E2E8F0] px-4 flex items-center justify-between bg-white shrink-0">
          <Link
            href="/dashboard"
            onClick={handleLinkClick}
            className="flex items-center gap-2.5 overflow-hidden group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center shrink-0 shadow-2xs group-hover:bg-[#4338CA] transition-colors">
              <Layers className="w-4 h-4 text-white" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-[15px] text-[#0F172A] tracking-tight leading-tight">
                  PatchPilot
                </span>
                <span className="text-[11px] text-[#475569] leading-tight truncate">
                  AI Code Intelligence
                </span>
              </div>
            )}
          </Link>

          {!isCollapsed && (
            <div className="flex items-center gap-1">
              {onCloseMobile && (
                <button
                  onClick={onCloseMobile}
                  className="p-1.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors lg:hidden cursor-pointer"
                  title="Close navigation"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsCollapsed(true)}
                className="hidden lg:flex p-1.5 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                title="Collapse sidebar"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {isCollapsed && (
          <div className="p-2 border-b border-[#E2E8F0] flex justify-center bg-white shrink-0">
            <button
              onClick={() => setIsCollapsed(false)}
              className="p-1.5 rounded-lg text-[#475569] hover:text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
              title="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="p-3 space-y-5 overflow-y-auto flex-1">
          {navGroups.map((group) => (
            <div key={group.group} className="space-y-1">
              {!isCollapsed && (
                <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  {group.group}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const baseSection = item.href.split('/')[1];
                  const isActive =
                    pathname === item.href ||
                    (baseSection && pathname.startsWith(`/${baseSection}`));

                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={handleLinkClick}
                      title={isCollapsed ? item.label : undefined}
                      className={cn(
                        'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 group',
                        isActive
                          ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                          : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                      )}
                    >
                      <div className={cn('flex items-center gap-2.5 truncate', isCollapsed && 'mx-auto')}>
                        <Icon
                          className={cn(
                            'w-4 h-4 shrink-0 transition-colors',
                            isActive ? 'text-[#4F46E5]' : 'text-[#94A3B8] group-hover:text-[#475569]'
                          )}
                        />
                        {!isCollapsed && <span className="truncate">{item.label}</span>}
                      </div>

                      {!isCollapsed && item.badge && (
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums',
                            isActive ? 'bg-white text-[#4F46E5]' : item.badgeTone
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Sidebar Bottom: Workspace Profile & Version */}
      <div className="p-3 border-t border-[#E2E8F0] bg-white shrink-0">
        {isCollapsed ? (
          <div
            className="w-9 h-9 mx-auto rounded-full bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center text-[#4F46E5]"
            title="Developer Workspace • v3.2"
          >
            <User className="w-4 h-4" />
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center text-[#4F46E5] shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#0F172A] truncate">
                  Developer Workspace
                </div>
                <div className="text-[11px] text-[#94A3B8] truncate">
                  Light Edition • v3.2
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
