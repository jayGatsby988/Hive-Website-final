'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { CheckSquare, ArrowUpRight } from 'lucide-react';
import { useOrganization } from '@/contexts/OrganizationContext';

/**
 * HIVE does not store tasks yet: there is no tasks table or service. Rather than
 * show sample tasks, this page says so and points to the tools that do exist.
 */
export default function TasksPageClient() {
  const { selectedOrg, isAdmin } = useOrganization();

  const next = selectedOrg
    ? [
        {
          label: 'Plan work as events',
          note: 'Each event has a date, a place, a capacity and sign-ups.',
          href: `/organizations/${selectedOrg.id}/events${isAdmin ? '/create' : ''}`,
        },
        {
          label: 'Divide people with roles',
          note: 'Create roles like “Driver” or “Set-up crew”, then limit events to them.',
          href: isAdmin ? `/organizations/${selectedOrg.id}/settings` : `/organizations/${selectedOrg.id}/my-roles`,
        },
        {
          label: 'Track the hours',
          note: 'Check-ins at live events record volunteer hours automatically.',
          href: `/organizations/${selectedOrg.id}/hours`,
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <p className="label-mono">{selectedOrg?.name} · Tasks</p>
        <h2 className="display text-3xl sm:text-4xl mt-2">Tasks</h2>
        <p className="mt-2 text-ink-soft">A place for to-do lists is coming. Nothing is stored here yet.</p>
      </motion.div>

      <div className="surface p-8 sm:p-12 text-center">
        <span className="w-12 h-12 rounded-full bg-paper-2 inline-flex items-center justify-center mb-5">
          <CheckSquare className="w-5 h-5 text-ink-soft" />
        </span>
        <h3 className="display text-2xl">No task list yet</h3>
        <p className="mt-2 text-ink-soft max-w-md mx-auto">
          HIVE does not keep tasks for {selectedOrg?.name || 'your organization'} yet, so there is nothing to show or assign here. In the meantime, the tools below cover
          most of what a task list would.
        </p>
      </div>

      {next.length > 0 && (
        <ul className="grid sm:grid-cols-3 gap-4">
          {next.map((item, i) => (
            <motion.li key={item.href} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.05 * i }}>
              <Link href={item.href} className="group surface p-5 h-full flex flex-col hover:border-ink/30 transition-colors">
                <span className="display text-xl">{item.label}</span>
                <span className="mt-2 text-sm text-ink-soft flex-1">{item.note}</span>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
                  Open <ArrowUpRight className="w-4 h-4 text-ink-mute group-hover:text-ink transition-colors" />
                </span>
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}
