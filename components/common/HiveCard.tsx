'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface HiveCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
  delay?: number;
  /** Render without entrance animation (for dense lists). */
  static?: boolean;
}

export default function HiveCard({
  children,
  className,
  onClick,
  hoverable = false,
  delay = 0,
  static: isStatic = false,
}: HiveCardProps) {
  const interactive = hoverable || !!onClick;

  return (
    <motion.div
      className={cn(
        'surface p-6 shadow-hive-card',
        interactive &&
          'cursor-pointer transition-[border-color,transform,box-shadow] duration-200 ease-out hover:border-ink/30 hover:shadow-hive-lift hover:-translate-y-0.5',
        className
      )}
      initial={isStatic ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1], delay }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {children}
    </motion.div>
  );
}
