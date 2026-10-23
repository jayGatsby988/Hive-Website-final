'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { Users, MapPin, Calendar, ArrowUpRight } from 'lucide-react';
import HiveButton from '../common/HiveButton';

interface OrganizationCardProps {
  name: string;
  description?: string;
  location?: string;
  members?: number;
  activeEvents?: number;
  /** A short chip in the corner: the viewer's role, or a category. */
  badge?: string;
  logo?: string;
  delay?: number;
  isJoined?: boolean;
  onJoin?: () => void;
  onViewDetails?: () => void;
}

/**
 * One organization on the paper: a monogram, the name in display type,
 * a line of facts, and a single action.
 */
export default function OrganizationCard({
  name,
  description,
  location,
  members,
  activeEvents,
  badge,
  logo,
  delay = 0,
  isJoined = false,
  onJoin,
  onViewDetails,
}: OrganizationCardProps) {
  const facts = [
    location ? { icon: MapPin, text: location } : null,
    typeof members === 'number' ? { icon: Users, text: `${members} member${members === 1 ? '' : 's'}` } : null,
    typeof activeEvents === 'number' ? { icon: Calendar, text: `${activeEvents} active event${activeEvents === 1 ? '' : 's'}` } : null,
  ].filter(Boolean) as Array<{ icon: typeof MapPin; text: string }>;

  return (
    <motion.article
      className="surface p-6 shadow-hive-card flex flex-col h-full group transition-[border-color,box-shadow] duration-200 hover:border-ink/30 hover:shadow-hive-lift"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1], delay }}
    >
      <div className="flex items-start justify-between gap-4 mb-5">
        {logo ? (
          <Image src={logo} alt="" width={48} height={48} className="w-12 h-12 rounded-xl object-contain bg-paper-2" />
        ) : (
          <span className="w-12 h-12 rounded-xl bg-honey text-ink inline-flex items-center justify-center display text-2xl" aria-hidden>
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        {badge && (
          <span className="shrink-0 px-2.5 py-1 rounded-full bg-paper-2 text-ink-soft text-2xs font-semibold uppercase tracking-wider">
            {badge}
          </span>
        )}
      </div>

      <h3 className="display text-2xl text-ink leading-tight">{name}</h3>
      <p className="text-sm text-ink-soft mt-2 line-clamp-2 min-h-[2.5rem]">
        {description || 'No description yet.'}
      </p>

      {facts.length > 0 && (
        <ul className="mt-4 space-y-1.5 text-sm text-ink-soft">
          {facts.map((f) => (
            <li key={f.text} className="flex items-center gap-2 min-w-0">
              <f.icon className="w-4 h-4 text-ink-mute shrink-0" />
              <span className="truncate tnum">{f.text}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 pt-5 border-t border-line flex gap-2">
        {isJoined || !onJoin ? (
          <HiveButton variant="secondary" size="sm" className="w-full" onClick={onViewDetails}>
            Open organization
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </HiveButton>
        ) : (
          <>
            <HiveButton size="sm" className="flex-1" onClick={onJoin}>
              Join
            </HiveButton>
            {onViewDetails && (
              <HiveButton variant="outline" size="sm" onClick={onViewDetails} aria-label={`Open ${name}`}>
                <ArrowUpRight className="w-4 h-4" />
              </HiveButton>
            )}
          </>
        )}
      </div>
    </motion.article>
  );
}
