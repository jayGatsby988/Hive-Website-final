'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Calendar,
  Users,
  Clock,
  Check,
  BarChart3,
  Settings,
  Plus,
  ArrowUpRight,
  MapPin,
  UserCircle,
  ListChecks,
  FolderOpen,
  Activity,
} from 'lucide-react';
import { useOrganization } from '@/contexts/OrganizationContext';
import { useAuth } from '@/contexts/AuthContext';
import { eventService, organizationService } from '@/lib/services';
import { supabase } from '@/lib/supabase';
import { Event } from '@/lib/types';
import HiveButton from '@/components/common/HiveButton';
import HiveCard from '@/components/common/HiveCard';
import StatCard from '@/components/dashboard/StatCard';

type Notice = { kind: 'ok' | 'error'; text: string } | null;

function fmtDate(d: string) {
  const dt = new Date(d.length <= 10 ? d + 'T00:00:00' : d);
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function fmtTime(t?: string) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h)) return t;
  const d = new Date();
  d.setHours(h, m || 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

const statusChip: Record<string, { label: string; className: string }> = {
  published: { label: 'Upcoming', className: 'bg-paper-2 text-ink-soft' },
  in_progress: { label: 'Live', className: 'bg-honey text-ink' },
  completed: { label: 'Completed', className: 'bg-ink text-paper' },
  cancelled: { label: 'Cancelled', className: 'border border-line text-ink-mute' },
  draft: { label: 'Draft', className: 'border border-line text-ink-mute' },
};

export default function OverviewPageClient() {
  const { selectedOrg, isAdmin, canCreateEvents } = useOrganization();
  const { user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({ members: 0, upcomingEvents: 0, completedEvents: 0, totalHours: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [signingUp, setSigningUp] = useState<string | null>(null);
  const [userJoinedEvents, setUserJoinedEvents] = useState<Set<string>>(new Set());
  const [updatingEventId, setUpdatingEventId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const loadStats = useCallback(async () => {
    if (!selectedOrg) return;

    try {
      setLoading(true);
      setLoadError(null);

      const [members, orgEvents, hoursResult] = await Promise.all([
        organizationService.getMembers(selectedOrg.id),
        eventService.getByOrganization(selectedOrg.id),
        supabase.from('volunteer_hours').select('hours').eq('organization_id', selectedOrg.id),
      ]);

      const upcoming = orgEvents.filter((e) => e.status === 'published' || e.status === 'in_progress');
      const completedEvents = orgEvents.filter((e) => e.status === 'completed').length;
      const hourRows: Array<{ hours: number | string | null }> = hoursResult.data || [];
      const totalHours = Math.round(hourRows.reduce((s: number, h) => s + Number(h.hours || 0), 0) * 10) / 10;

      setStats({
        members: members.length,
        upcomingEvents: upcoming.length,
        completedEvents,
        totalHours,
      });
      setEvents(upcoming);

      if (user) {
        const { data: userAttendances } = await supabase.from('event_attendees').select('event_id').eq('user_id', user.id);
        if (userAttendances) {
          setUserJoinedEvents(new Set(userAttendances.map((a: any) => a.event_id)));
        }
      }
    } catch (error: any) {
      console.error('Error loading stats:', error);
      setLoadError(error?.message || 'Could not load this organization.');
    } finally {
      setLoading(false);
    }
  }, [selectedOrg, user]);

  useEffect(() => {
    if (selectedOrg) {
      loadStats();
    }
  }, [selectedOrg, loadStats]);

  const handleSignUp = async (eventId: string) => {
    if (!user) {
      setNotice({ kind: 'error', text: 'Sign in to register for events.' });
      return;
    }
    try {
      setSigningUp(eventId);
      setNotice(null);
      await eventService.joinEvent(eventId, user.id);
      setUserJoinedEvents((prev) => new Set(prev).add(eventId));
      await loadStats();
      setNotice({ kind: 'ok', text: 'You are signed up. See you there.' });
    } catch (error: any) {
      console.error('Error registering for event:', error);
      setNotice({ kind: 'error', text: error?.message || 'Could not sign you up for this event.' });
    } finally {
      setSigningUp(null);
    }
  };

  const handleStartEvent = async (eventId: string) => {
    if (!user || !selectedOrg || !isAdmin) return;
    try {
      setUpdatingEventId(eventId);
      setNotice(null);
      await eventService.startEvent(eventId);
      await loadStats();
    } catch (error: any) {
      console.error('Error starting event:', error);
      setNotice({ kind: 'error', text: error?.message || 'Could not start the event.' });
    } finally {
      setUpdatingEventId(null);
    }
  };

  const handleEndEvent = async (eventId: string) => {
    if (!user || !selectedOrg || !isAdmin) return;
    try {
      setUpdatingEventId(eventId);
      setNotice(null);
      await eventService.endEvent(eventId);
      await loadStats();
    } catch (error: any) {
      console.error('Error ending event:', error);
      setNotice({ kind: 'error', text: error?.message || 'Could not end the event.' });
    } finally {
      setUpdatingEventId(null);
    }
  };

  if (!selectedOrg) return null;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
        <span className="spinner" /> Loading {selectedOrg.name}…
      </div>
    );
  }

  const role = selectedOrg.userRole || selectedOrg.role || 'member';
  const base = `/organizations/${selectedOrg.id}`;

  const links = [
    { icon: Calendar, label: 'Events', href: `${base}/events`, note: `${stats.upcomingEvents} upcoming` },
    { icon: Users, label: 'Members', href: `${base}/members`, note: `${stats.members} people` },
    { icon: Activity, label: 'Your stats', href: `${base}/stats`, note: 'Hours you have given here' },
    { icon: UserCircle, label: 'Your roles', href: `${base}/my-roles`, note: 'How you take part' },
    { icon: ListChecks, label: 'Tasks', href: `${base}/tasks`, note: 'What needs doing' },
    { icon: FolderOpen, label: 'Resources', href: `${base}/resources`, note: 'Shared files and links' },
    ...(isAdmin
      ? [
          { icon: Clock, label: 'Volunteer hours', href: `${base}/hours`, note: 'Everyone’s contributions' },
          { icon: BarChart3, label: 'Analytics', href: `${base}/analytics`, note: 'Attendance and hours' },
          { icon: Settings, label: 'Settings', href: `${base}/settings`, note: 'Join code, roles, details' },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-6"
      >
        <div className="min-w-0">
          <p className="label-mono capitalize">Organization · {role}</p>
          <h2 className="display text-4xl sm:text-5xl mt-2 break-words">{selectedOrg.name}</h2>
          <p className="mt-3 text-ink-soft max-w-2xl">
            {selectedOrg.description || 'No description yet. An administrator can add one in settings.'}
          </p>
          {selectedOrg.address && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-mute">
              <MapPin className="w-3.5 h-3.5" /> {selectedOrg.address}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {canCreateEvents && (
            <HiveButton variant="secondary" size="sm" onClick={() => router.push(`${base}/events/create`)}>
              <Plus className="w-4 h-4" /> New event
            </HiveButton>
          )}
          {isAdmin && (
            <HiveButton variant="outline" size="sm" onClick={() => router.push(`${base}/settings`)}>
              <Settings className="w-4 h-4" /> Settings
            </HiveButton>
          )}
        </div>
      </motion.div>

      {loadError && (
        <p role="alert" className="text-sm rounded-xl px-4 py-3 border bg-red-50 border-red-200 text-red-800">
          {loadError}
        </p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Members" value={stats.members} icon={Users} />
        <StatCard title="Upcoming events" value={stats.upcomingEvents} icon={Calendar} delay={0.05} />
        <StatCard title="Completed" value={stats.completedEvents} icon={Check} note="events held" delay={0.1} />
        <StatCard title="Volunteer hours" value={stats.totalHours} icon={Clock} note="logged by members" delay={0.15} />
      </div>

      {notice && (
        <p
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`text-sm rounded-xl px-4 py-3 border ${
            notice.kind === 'ok' ? 'bg-honey-soft border-honey/40 text-ink' : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="grid lg:grid-cols-5 gap-6">
        <HiveCard className="lg:col-span-3" delay={0.2}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="display text-2xl">Upcoming events</h3>
            <Link href={`${base}/events`} className="label-mono hover:text-ink">
              All events
            </Link>
          </div>

          {events.length === 0 ? (
            <div className="py-6">
              <p className="text-sm text-ink-soft">Nothing scheduled right now.</p>
              <p className="text-sm text-ink-mute mt-1">
                {canCreateEvents
                  ? 'Create the first event and members will see it on their dashboards and calendars.'
                  : 'When organizers publish an event it will appear here, and you can sign up with one tap.'}
              </p>
              {canCreateEvents && (
                <HiveButton variant="outline" size="sm" className="mt-4" onClick={() => router.push(`${base}/events/create`)}>
                  <Plus className="w-4 h-4" /> Create an event
                </HiveButton>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-line -my-3">
              {events.slice(0, 5).map((event) => {
                const chip = statusChip[event.status] || statusChip.published;
                const isJoined = userJoinedEvents.has(event.id);
                const capacity = event.max_attendees || event.capacity || 0;
                const isFull = capacity > 0 && (event.signup_count || 0) >= capacity;
                const busy = updatingEventId === event.id;

                return (
                  <li key={event.id} className="py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <Link href={`${base}/events/${event.id}`} className="flex-1 min-w-0 group">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm truncate group-hover:underline underline-offset-2">{event.title}</p>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-2xs font-semibold uppercase tracking-wider ${chip.className}`}>
                          {chip.label}
                        </span>
                      </div>
                      <p className="text-xs text-ink-mute mt-1 tnum">
                        {fmtDate(event.date)}
                        {event.time ? ` · ${fmtTime(event.time)}` : ''}
                        {event.location ? ` · ${event.location}` : ''}
                        {capacity ? ` · ${event.signup_count || 0}/${capacity} signed up` : ''}
                      </p>
                    </Link>

                    <div className="flex items-center gap-2 shrink-0">
                      {event.status === 'in_progress' ? (
                        isAdmin ? (
                          <HiveButton size="sm" variant="secondary" loading={busy} onClick={() => handleEndEvent(event.id)}>
                            End event
                          </HiveButton>
                        ) : (
                          <span className="text-2xs font-semibold text-honey-ink uppercase tracking-wider">In progress</span>
                        )
                      ) : isJoined ? (
                        <span className="inline-flex items-center gap-1 text-2xs font-semibold text-honey-ink">
                          <Check className="w-3 h-3" /> Signed up
                        </span>
                      ) : isFull ? (
                        <span className="text-2xs font-semibold text-ink-mute uppercase tracking-wider">Full</span>
                      ) : (
                        <HiveButton size="sm" variant="outline" loading={signingUp === event.id} onClick={() => handleSignUp(event.id)}>
                          Sign up
                        </HiveButton>
                      )}
                      {isAdmin && event.status === 'published' && (
                        <HiveButton size="sm" variant="secondary" loading={busy} onClick={() => handleStartEvent(event.id)}>
                          Start
                        </HiveButton>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </HiveCard>

        <HiveCard className="lg:col-span-2" delay={0.25}>
          <h3 className="display text-2xl mb-5">In this organization</h3>
          <ul className="divide-y divide-line -my-2">
            {links.map((q) => (
              <li key={q.label}>
                <Link href={q.href} className="group flex items-center gap-4 py-3">
                  <span className="w-9 h-9 rounded-full bg-paper-2 inline-flex items-center justify-center text-ink-soft">
                    <q.icon className="w-4 h-4" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold">{q.label}</span>
                    <span className="block text-xs text-ink-mute truncate">{q.note}</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-ink-mute group-hover:text-ink transition-colors" />
                </Link>
              </li>
            ))}
          </ul>
        </HiveCard>
      </div>
    </div>
  );
}
