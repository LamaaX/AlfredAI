import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      // Base
      'flex h-10 w-full rounded-lg border border-border bg-input px-3 py-2',
      'text-sm text-foreground placeholder:text-muted-foreground',
      // Focus
      'transition-colors duration-150',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-purple-500/60',
      // Hover
      'hover:border-purple-500/30',
      // Disabled
      'disabled:cursor-not-allowed disabled:opacity-50',
      // File input reset
      'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export { Input };
