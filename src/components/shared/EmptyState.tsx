import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'bg-white border border-[#E2E8F0] rounded-xl p-10 text-center flex flex-col items-center justify-center space-y-3 shadow-2xs',
        className
      )}
    >
      <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE]/60 flex items-center justify-center text-[#4F46E5]">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-[15px] font-semibold text-[#0F172A] tracking-tight">{title}</h3>
      <p className="text-[13px] text-[#475569] max-w-sm leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <div className="pt-2">
          <Button variant="primary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export function SkeletonLoader({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-lg bg-[#F1F5F9] border border-[#E2E8F0]', className)} />
  );
}
