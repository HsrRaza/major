import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline' | 'ai';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'secondary', size = 'sm', isLoading, disabled, children, ...props }, ref) => {
    const baseClasses =
      'inline-flex items-center justify-center font-medium transition-all duration-150 rounded-lg select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer gap-2 whitespace-nowrap';

    const sizeClasses = {
      xs: 'px-2.5 py-1 text-xs',
      sm: 'px-3.5 py-1.5 text-[13px]',
      md: 'px-4 py-2 text-[13px] font-semibold',
      lg: 'px-5 py-2.5 text-sm font-semibold',
    };

    const variantClasses = {
      primary:
        'bg-[#4F46E5] text-white hover:bg-[#4338CA] active:bg-[#3730A3] border border-[#4F46E5] shadow-xs',
      secondary:
        'bg-white text-[#0F172A] hover:bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-2xs',
      danger:
        'bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2] border border-[#FECACA] hover:border-[#FCA5A5]',
      ghost:
        'bg-transparent text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]',
      outline:
        'bg-white text-[#0F172A] hover:text-[#4F46E5] border border-[#E2E8F0] hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF]',
      ai:
        'bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#E0E7FF] border border-[#C7D2FE] hover:border-[#A5B4FC] font-semibold',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseClasses, sizeClasses[size], variantClasses[variant], className)}
        {...props}
      >
        {isLoading && (
          <svg className="animate-spin -ml-0.5 h-3.5 w-3.5 text-current" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
