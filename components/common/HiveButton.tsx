'use client';

import { motion, HTMLMotionProps } from 'framer-motion';
import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface HiveButtonProps extends Omit<HTMLMotionProps<'button'>, 'ref'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

/**
 * The one button. Primary is honey with ink text (the brand), secondary is ink,
 * outline is a hairline. No scale bounces, no gradients, no glow.
 */
const HiveButton = forwardRef<HTMLButtonElement, HiveButtonProps>(
  ({ className, variant = 'primary', size = 'md', children, disabled, loading, ...props }, ref) => {
    const base =
      'relative inline-flex items-center justify-center gap-2 font-semibold rounded-full whitespace-nowrap select-none ' +
      'transition-[background-color,color,border-color,transform,box-shadow] duration-200 ease-out ' +
      'focus:outline-none focus-visible:ring-2 focus-visible:ring-honey-deep focus-visible:ring-offset-2 focus-visible:ring-offset-paper ' +
      'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none';

    const variants = {
      primary: 'bg-honey text-ink hover:bg-honey-deep shadow-[inset_0_-1px_0_rgba(0,0,0,0.08)]',
      secondary: 'bg-ink text-paper hover:bg-ink-soft',
      outline: 'bg-transparent text-ink border border-line-strong hover:border-ink hover:bg-white',
      ghost: 'bg-transparent text-ink-soft hover:text-ink hover:bg-paper-2',
      danger: 'bg-white text-red-700 border border-red-200 hover:bg-red-50 hover:border-red-300',
    };

    const sizes = {
      sm: 'h-9 px-4 text-sm',
      md: 'h-11 px-5 text-sm',
      lg: 'h-13 px-7 text-base',
    };

    const isDisabled = disabled || loading;

    return (
      <motion.button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], className)}
        whileTap={!isDisabled ? { scale: 0.98 } : undefined}
        disabled={isDisabled}
        {...props}
      >
        {loading && (
          <span
            className={cn(
              'spinner !w-4 !h-4',
              variant === 'secondary' && '!border-paper/30 !border-t-paper'
            )}
            aria-hidden
          />
        )}
        <span className="relative z-10 inline-flex items-center gap-2">
          {children as React.ReactNode}
        </span>
      </motion.button>
    );
  }
);

HiveButton.displayName = 'HiveButton';

export default HiveButton;
