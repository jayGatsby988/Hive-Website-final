'use client';

import { InputHTMLAttributes, forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';

interface HiveInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

const HiveInput = forwardRef<HTMLInputElement, HiveInputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const autoId = useId();
    const inputId = id || autoId;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="label-mono block mb-2">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error}
          className={cn(
            'w-full h-11 px-4 rounded-xl bg-white text-ink text-sm',
            'border border-line-strong transition-[border-color,box-shadow] duration-200',
            'placeholder:text-ink-mute',
            'focus:outline-none focus:border-ink focus:shadow-hive-glow',
            'disabled:opacity-60 disabled:bg-paper-2',
            error && 'border-red-400 focus:border-red-500 focus:shadow-[0_0_0_4px_rgba(220,38,38,0.15)]',
            className
          )}
          {...props}
        />
        {error ? (
          <p className="mt-2 text-xs text-red-700">{error}</p>
        ) : hint ? (
          <p className="mt-2 text-xs text-ink-mute">{hint}</p>
        ) : null}
      </div>
    );
  }
);

HiveInput.displayName = 'HiveInput';

export default HiveInput;
