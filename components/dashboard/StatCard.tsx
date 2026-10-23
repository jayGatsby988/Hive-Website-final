'use client';

import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  /** Short factual note under the number, e.g. "3 this month". Never a made-up trend. */
  note?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  delay?: number;
}

export default function StatCard({ title, value, icon: Icon, note, trend, delay = 0 }: StatCardProps) {
  return (
    <motion.div
      className="surface p-5 sm:p-6 shadow-hive-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1], delay }}
    >
      <div className="flex items-center justify-between mb-5">
        <span className="label-mono">{title}</span>
        <span className="w-8 h-8 rounded-full bg-paper-2 inline-flex items-center justify-center text-ink-soft">
          <Icon className="w-4 h-4" />
        </span>
      </div>
      <p className="display text-4xl sm:text-5xl text-ink tnum">{value}</p>
      {(note || trend) && (
        <p className="mt-2 text-xs text-ink-mute">
          {trend && (
            <span className={trend.isPositive ? 'text-emerald-700' : 'text-red-700'}>
              {trend.isPositive ? '+' : ''}
              {trend.value}%{' '}
            </span>
          )}
          {note}
        </p>
      )}
    </motion.div>
  );
}
