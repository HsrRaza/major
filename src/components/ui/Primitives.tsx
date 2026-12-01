'use client';

import React, { useState } from 'react';
import { LucideIcon, Search, Copy, Check, AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { IssueSeverity } from '@/types/issue';

/* -------------------------------------------------------------------------- */
/* PageHeader                                                                 */
/* -------------------------------------------------------------------------- */
interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, badge, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]', className)}>
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0F172A] leading-tight">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="text-[13px] text-[#475569] leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SectionCard & ChartCard                                                    */
/* -------------------------------------------------------------------------- */
interface SectionCardProps {
  title?: React.ReactNode;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
  contentClassName,
}: SectionCardProps) {
  return (
    <section
      className={cn(
        'bg-white border border-[#E2E8F0] rounded-xl shadow-2xs overflow-hidden flex flex-col',
        className
      )}
    >
      {(title || action) && (
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-white">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[15px] font-semibold text-[#0F172A] truncate">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-[#475569] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={cn('p-5 flex-1', contentClassName)}>{children}</div>
    </section>
  );
}

export const ChartCard = SectionCard;

/* -------------------------------------------------------------------------- */
/* StatCard / MetricCard                                                      */
/* -------------------------------------------------------------------------- */
interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: 'indigo' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  trend?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'indigo',
  trend,
  className,
}: StatCardProps) {
  const toneStyles = {
    indigo: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]/60',
    success: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]',
    warning: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    info: 'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]',
    neutral: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
  };

  return (
    <div
      className={cn(
        'bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-2xs hover:border-[#CBD5E1] transition-all duration-150 flex flex-col justify-between h-full',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-[#475569]">{label}</span>
        <div className={cn('w-9 h-9 rounded-lg border flex items-center justify-center shrink-0', toneStyles[tone])}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
          {value}
        </span>
        {trend && (
          <span className="text-[11px] font-medium text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded-full">
            {trend}
          </span>
        )}
      </div>
      {sublabel && (
        <p className="mt-1.5 text-xs text-[#94A3B8] truncate">{sublabel}</p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SeverityBadge                                                              */
/* -------------------------------------------------------------------------- */
export function SeverityBadge({ severity }: { severity: IssueSeverity | string }) {
  const normalized = severity.toLowerCase();
  const styles: Record<string, string> = {
    critical: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    high: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
    medium: 'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]',
    low: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap',
        styles[normalized] || styles.low
      )}
    >
      {severity}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* HealthScoreIndicator                                                       */
/* -------------------------------------------------------------------------- */
export function HealthScoreIndicator({ score, grade }: { score: number; grade?: string }) {
  const color =
    score >= 85
      ? 'text-[#16A34A] bg-[#F0FDF4] border-[#BBF7D0]'
      : score >= 65
        ? 'text-[#D97706] bg-[#FFFBEB] border-[#FDE68A]'
        : 'text-[#DC2626] bg-[#FEF2F2] border-[#FECACA]';

  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border tabular-nums', color)}>
      <span>{score}/100</span>
      {grade && <span className="opacity-80">({grade})</span>}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* LoadingState & ErrorState                                                  */
/* -------------------------------------------------------------------------- */
export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 flex flex-col items-center justify-center gap-3 text-center">
      <RefreshCw className="w-5 h-5 animate-spin text-[#4F46E5]" />
      <p className="text-[13px] font-medium text-[#475569]">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
          <p className="text-[13px] text-[#475569] mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SearchInput & FilterDropdown                                               */
/* -------------------------------------------------------------------------- */
interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  wrapperClassName?: string;
}

export function SearchInput({ wrapperClassName, className, ...props }: SearchInputProps) {
  return (
    <div className={cn('relative', wrapperClassName)}>
      <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        className={cn(
          'w-full pl-9 pr-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all',
          className
        )}
        {...props}
      />
    </div>
  );
}

interface FilterDropdownProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export function FilterDropdown({ label, className, children, ...props }: FilterDropdownProps) {
  return (
    <div className="inline-flex items-center gap-2">
      {label && <span className="text-xs font-medium text-[#475569]">{label}</span>}
      <select
        className={cn(
          'px-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-[13px] font-medium text-[#0F172A] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all cursor-pointer',
          className
        )}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CodeBlock                                                                  */
/* -------------------------------------------------------------------------- */
export function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#E2E8F0] bg-white">
        <span className="text-[11px] font-mono font-medium text-[#475569] uppercase">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475569] hover:text-[#0F172A] px-2 py-0.5 rounded-md hover:bg-[#F1F5F9] transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3.5 text-xs font-mono text-[#0F172A] overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ConfirmDialog                                                              */
/* -------------------------------------------------------------------------- */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  variant = 'danger',
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'primary' | 'danger';
}) {
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={title} maxWidth="sm">
      <div className="space-y-4">
        <p className="text-[13px] text-[#475569] leading-relaxed">{description}</p>
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={variant}
            size="sm"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
