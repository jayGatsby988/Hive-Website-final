'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { FolderOpen, ArrowUpRight, Globe } from 'lucide-react';
import { useOrganization } from '@/contexts/OrganizationContext';

/**
 * HIVE has no file storage yet: there is no resources table, bucket or service.
 * This page says so honestly instead of listing sample files.
 */
export default function ResourcesPageClient() {
  const { selectedOrg, isAdmin } = useOrganization();

  const website = selectedOrg?.website?.trim();
  const websiteHref = website ? (website.startsWith('http') ? website : `https://${website}`) : null;

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <p className="label-mono">{selectedOrg?.name} · Files</p>
        <h2 className="display text-3xl sm:text-4xl mt-2">Files and documents</h2>
        <p className="mt-2 text-ink-soft">Shared files are coming. Nothing can be uploaded or stored here yet.</p>
      </motion.div>

      <div className="surface p-8 sm:p-12 text-center">
        <span className="w-12 h-12 rounded-full bg-paper-2 inline-flex items-center justify-center mb-5">
          <FolderOpen className="w-5 h-5 text-ink-soft" />
        </span>
        <h3 className="display text-2xl">No file storage yet</h3>
        <p className="mt-2 text-ink-soft max-w-md mx-auto">
          HIVE does not store documents for {selectedOrg?.name || 'your organization'} yet. Until it does, put guidelines and links in an event description, where every
          volunteer who signs up will read them.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {selectedOrg && (
            <Link
              href={isAdmin ? `/organizations/${selectedOrg.id}/events/create` : `/organizations/${selectedOrg.id}/events`}
              className="h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold inline-flex items-center gap-2 hover:bg-ink-soft"
            >
              {isAdmin ? 'Create an event' : 'See events'} <ArrowUpRight className="w-4 h-4" />
            </Link>
          )}
          {websiteHref && (
            <a
              href={websiteHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-5 rounded-full border border-line-strong text-sm font-semibold inline-flex items-center gap-2 hover:border-ink"
            >
              <Globe className="w-4 h-4" /> Organization website
            </a>
          )}
        </div>
      </div>

      {isAdmin && selectedOrg && !websiteHref && (
        <p className="text-sm text-ink-mute">
          Tip: add your organization’s website in{' '}
          <Link href={`/organizations/${selectedOrg.id}/settings`} className="text-ink border-b border-ink/30 hover:border-ink">
            settings
          </Link>{' '}
          and members will find a link to it here.
        </p>
      )}
    </div>
  );
}
