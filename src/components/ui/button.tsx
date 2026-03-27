import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  // ── Base ──────────────────────────────────────────────────────────────────
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium ring-offset-background transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40 select-none',
  {
    variants: {
      variant: {
        // Electric purple CTA
        default:
          'bg-purple-500 text-white shadow-glow-sm hover:bg-purple-400 hover:shadow-glow-purple active:scale-[0.97]',
        // Teal secondary
        secondary:
          'bg-teal-600 text-white shadow hover:bg-teal-500 active:scale-[0.97]',
        // Outlined purple
        outline:
          'border border-purple-500/50 bg-transparent text-purple-300 hover:bg-purple-500/10 hover:border-purple-400 active:scale-[0.97]',
        // Ghost
        ghost:
          'bg-transparent text-muted-foreground hover:bg-white/5 hover:text-foreground active:scale-[0.97]',
        // Destructive
        destructive:
          'bg-destructive text-destructive-foreground shadow hover:bg-destructive/90 active:scale-[0.97]',
        // Glass surface
        glass:
          'glass text-foreground border-glass hover:bg-white/10 active:scale-[0.97]',
        // Link-style
        link: 'text-purple-300 underline-offset-4 hover:underline hover:text-purple-200 p-0 h-auto',
      },
      size: {
        default: 'h-10 px-5 py-2',
        sm:      'h-8  px-3 py-1.5 text-xs rounded-md',
        lg:      'h-12 px-8 py-3 text-base rounded-xl',
        xl:      'h-14 px-10 py-4 text-lg rounded-xl',
        icon:    'h-10 w-10 p-0',
        'icon-sm':'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size:    'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
