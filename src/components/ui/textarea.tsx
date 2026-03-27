import * as React from 'react';
import { cn } from '@/lib/utils';

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[80px] w-full rounded-lg border border-border bg-input px-3 py-2',
      'text-sm text-foreground placeholder:text-muted-foreground',
      'resize-none transition-colors duration-150',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-purple-500/60',
      'hover:border-purple-500/30',
      'disabled:cursor-not-allowed disabled:opacity-50',
      // Auto-grow scrollbar style
      'scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export { Textarea };
