'use client';

import { motion } from 'framer-motion';
import { Calendar, MapPin, Users, Clock, ArrowUpRight } from 'lucide-react';

interface EventCardProps {
  title: string;
  date: string;
  time: string;
  location: string;
  attendees: number;
  maxAttendees?: number;
  status?: 'upcoming' | 'ongoing' | 'completed';
  delay?: number;
  onViewDetails?: () => void;
}

const statusStyles = {
  upcoming: 'bg-paper-2 text-ink-soft',
  ongoing: 'bg-honey text-ink',
  completed: 'bg-ink text-paper',
};

export default function EventCard({
  title,
  date,
  time,
  location,
  attendees,
  maxAttendees,
  status = 'upcoming',
  delay = 0,
  onViewDetails,
}: EventCardProps) {
  const fill = maxAttendees ? Math.min(100, Math.round((attendees / maxAttendees) * 100)) : 0;

  return (
    <motion.article
      className="surface p-5 shadow-hive-card group hover:border-ink/30 hover:shadow-hive-lift transition-[border-color,box-shadow] duration-200"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1], delay }}
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <h3 className="display text-xl text-ink leading-tight">{title}</h3>
        <span className={`shrink-0 px-2.5 py-1 rounded-full text-2xs font-semibold uppercase tracking-wider ${statusStyles[status]}`}>
          {status === 'ongoing' ? 'Live' : status}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-ink-soft mb-5">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-ink-mute" />
          <dd>{date}</dd>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-ink-mute" />
          <dd>{time}</dd>
        </div>
        <div className="flex items-center gap-2 col-span-2">
          <MapPin className="w-4 h-4 text-ink-mute" />
          <dd className="truncate">{location || 'Location to be announced'}</dd>
        </div>
        <div className="flex items-center gap-2 col-span-2">
          <Users className="w-4 h-4 text-ink-mute" />
          <dd className="tnum">
            {attendees}
            {maxAttendees ? ` / ${maxAttendees}` : ''} signed up
          </dd>
        </div>
      </dl>

      {maxAttendees ? (
        <div className="mb-5 h-1 w-full bg-paper-2 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-honey"
            initial={{ width: 0 }}
            animate={{ width: `${fill}%` }}
            transition={{ duration: 0.8, delay: delay + 0.2, ease: [0.2, 0.7, 0.2, 1] }}
          />
        </div>
      ) : null}

      {onViewDetails && (
        <button
          onClick={onViewDetails}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink border-b border-ink/30 hover:border-ink pb-0.5 transition-colors"
        >
          View details
          <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      )}
    </motion.article>
  );
}
