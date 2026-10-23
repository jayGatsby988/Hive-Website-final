'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { HiveMark } from '@/components/layout/Sidebar';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Statement on the dark panel. */
  statement?: ReactNode;
}

/**
 * Split layout for sign in / sign up / reset: an ink panel with one statement,
 * a paper panel with one form. Stacks on small screens.
 */
export default function AuthShell({ title, subtitle, children, footer, statement }: AuthShellProps) {
  const reduce = useReducedMotion();
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-paper">
      <aside className="lg:col-span-5 bg-ink text-paper relative flex flex-col justify-between p-6 sm:p-10 lg:p-14 min-h-[220px] lg:min-h-screen">
        <Link href="/" className="flex items-center gap-2.5 w-fit" aria-label="HIVE home">
          <HiveMark className="w-6 h-6" />
          <span className="display text-xl tracking-tight">HIVE</span>
        </Link>
        <motion.div
          className="hidden lg:block"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1], delay: 0.1 }}
        >
          <p className="label-mono !text-paper/50 mb-6">Volunteer management</p>
          <p className="display text-5xl xl:text-6xl text-balance">
            {statement || (
              <>
                Every hour of good, <span className="display-italic text-honey">counted.</span>
              </>
            )}
          </p>
        </motion.div>
        <p className="hidden lg:block label-mono !text-paper/40">Partner of Key Club · 400+ volunteers</p>
      </aside>

      <main className="lg:col-span-7 flex items-center justify-center px-5 sm:px-10 py-12 lg:py-20">
        <motion.div
          className="w-full max-w-md"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <h1 className="display text-4xl sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-3 text-ink-soft">{subtitle}</p>}
          <div className="mt-10">{children}</div>
          {footer && <div className="mt-8 text-sm text-ink-soft">{footer}</div>}
        </motion.div>
      </main>
    </div>
  );
}
