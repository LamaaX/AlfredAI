import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-all select-none',
  {
    variants: {
      variant: {
        default:     'border-purple-500/30 bg-purple-500/15 text-purple-300',
        secondary:   'border-teal-500/30   bg-teal-500/15   text-teal-300',
        outline:     'border-border         bg-transparent   text-muted-foreground',
        destructive: 'border-red-500/30    bg-red-500/15    text-red-400',
        success:     'border-emerald-500/30 bg-emerald-500/15 text-emerald-400',
        warning:     'border-amber-500/30  bg-amber-500/15  text-amber-400',
        // Agent status variants
        idle:    'border-gray-500/30   bg-gray-500/10   text-gray-400',
        running: 'border-purple-500/40 bg-purple-500/20 text-purple-300 animate-pulse',
        success_agent: 'border-teal-500/40 bg-teal-500/20 text-teal-300',
        error:   'border-red-500/40   bg-red-500/20   text-red-400',
        waiting: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
