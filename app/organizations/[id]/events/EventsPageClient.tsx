'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, Users, Plus, Search, UserPlus, Play, StopCircle, ArrowUpRight, Check } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useOrganization } from '@/contexts/OrganizationContext';
import { useAuth } from '@/contexts/AuthContext';
import { eventService } from '@/lib/services';
import { supabase } from '@/lib/supabase';
import HiveButton from '@/components/common/HiveButton';
import HiveInput from '@/components/common/HiveInput';
import HiveModal from '@/components/common/HiveModal';

type EventStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled' | 'draft';

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  attendees: number;
  maxAttendees: number;
  status: EventStatus;
}

interface Attendee {
  id: string;
  user_id: string;
  status?: string;
  created_at?: string;
  joined_at?: string;
  user?: { id: string; name?: string; email?: string; avatar_url?: string };
}

type Notice = { kind: 'ok' | 'error'; text: string } | null;

const FILTERS: Array<{ id: 'all' | EventStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'ongoing', label: 'Live' },
  { id: 'completed', label: 'Completed' },
];

const chip: Record<EventStatus, string> = {
  upcoming: 'bg-paper-2 text-ink-soft',
  ongoing: 'bg-honey text-ink',
  completed: 'bg-ink text-paper',
  cancelled: 'border border-line text-ink-mute',
  draft: 'border border-line text-ink-mute',
};

const chipLabel: Record<EventStatus, string> = {
  upcoming: 'Upcoming',
  ongoing: 'Live',
  completed: 'Completed',
  cancelled: 'Cancelled',
  draft: 'Draft',
};

function toStatus(status: string): EventStatus {
  switch (status) {
    case 'completed':
      return 'completed';
    case 'in_progress':
      return 'ongoing';
    case 'cancelled':
      return 'cancelled';
    case 'draft':
      return 'draft';
    default:
      return 'upcoming';
  }
}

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

export default function EventsPageClient() {
  const { selectedOrg, isAdmin } = useOrganization();
  const { user } = useAuth();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | EventStatus>('all');
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<Notice>(null);
  const [userJoinedEvents, setUserJoinedEvents] = useState<Set<string>>(new Set());
  const [signingUp, setSigningUp] = useState<string | null>(null);
  const [updatingEventId, setUpdatingEventId] = useState<string | null>(null);

  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [attendeesLoading, setAttendeesLoading] = useState(false);
  const [attendeeQuery, setAttendeeQuery] = useState('');

  const loadEvents = useCallback(async () => {
    if (!selectedOrg) return;
    try {
      setLoading(true);
      const supabaseEvents = await eventService.getByOrganization(selectedOrg.id);
      setEvents(
        supabaseEvents.map((event) => ({
          id: event.id,
          title: event.title,
          date: event.date,
          time: `${fmtTime(event.time)}${event.end_time ? ` – ${fmtTime(event.end_time)}` : ''}`,
          location: event.location || '',
          description: event.description,
          attendees: event.signup_count || 0,
          maxAttendees: event.max_attendees || 0,
          status: toStatus(event.status),
        }))
      );

      if (user) {
        const { data: userAttendances } = await supabase.from('event_attendees').select('event_id').eq('user_id', user.id);
        if (userAttendances) setUserJoinedEvents(new Set(userAttendances.map((a: any) => a.event_id)));
      }
    } catch (error: any) {
      console.error('Error loading events:', error);
      setNotice({ kind: 'error', text: error?.message || 'Could not load events. Try again in a moment.' });
    } finally {
      setLoading(false);
    }
  }, [selectedOrg, user]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  // Realtime updates for event changes
  useEffect(() => {
    if (!selectedOrg) return;
    const channel = supabase
      .channel(`events-${selectedOrg.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events', filter: `organization_id=eq.${selectedOrg.id}` }, () => {
        loadEvents();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_attendees' }, () => {
        loadEvents();
      })
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch (_) {
        // ignore
      }
    };
  }, [selectedOrg, loadEvents]);

  const loadAttendees = async (eventId: string): Promise<Attendee[]> => {
    const { data: attendeesData, error: attendeesError } = await supabase.from('event_attendees').select('*').eq('event_id', eventId);
    if (attendeesError) throw attendeesError;
    if (!attendeesData || attendeesData.length === 0) return [];

    const userIds = attendeesData.map((a: any) => a.user_id);
    const { data: usersData, error: usersError } = await supabase.from('users').select('id, name, email, avatar_url').in('id', userIds);
    if (usersError) throw usersError;

    return attendeesData.map((attendee: any) => ({
      ...attendee,
      user: usersData?.find((u: any) => u.id === attendee.user_id),
    }));
  };

  const handleViewAttendees = async (eventId: string) => {
    setSelectedEvent(eventId);
    setAttendees([]);
    setAttendeeQuery('');
    setAttendeesLoading(true);
    try {
      setAttendees(await loadAttendees(eventId));
    } catch (error) {
      console.error('Error loading attendees:', error);
      setAttendees([]);
    } finally {
      setAttendeesLoading(false);
    }
  };

  const handleRegisterForEvent = async (eventId: string) => {
    if (!user) {
      setNotice({ kind: 'error', text: 'Sign in to register for events.' });
      return;
    }
    try {
      setSigningUp(eventId);
      setNotice(null);
      await eventService.joinEvent(eventId, user.id);
      setUserJoinedEvents((prev) => new Set(prev).add(eventId));
      await loadEvents();
      setNotice({ kind: 'ok', text: 'You are signed up. The event is now on your dashboard.' });
    } catch (error: any) {
      console.error('Error registering for event:', error);
      setNotice({ kind: 'error', text: error?.message || 'Could not register for this event.' });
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
      await loadEvents();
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
      await loadEvents();
    } catch (error: any) {
      console.error('Error ending event:', error);
      setNotice({ kind: 'error', text: error?.message || 'Could not end the event.' });
    } finally {
      setUpdatingEventId(null);
    }
  };

  const filteredEvents = useMemo(
    () =>
      events.filter((event) => {
        const matchesSearch = event.title.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = filterStatus === 'all' || event.status === filterStatus;
        return matchesSearch && matchesStatus;
      }),
    [events, searchQuery, filterStatus]
  );

  const filteredAttendees = useMemo(() => {
    const q = attendeeQuery.trim().toLowerCase();
    if (!q) return attendees;
    return attendees.filter((a) => a.user?.name?.toLowerCase().includes(q) || a.user?.email?.toLowerCase().includes(q));
  }, [attendees, attendeeQuery]);

  const modalEvent = selectedEvent ? events.find((e) => e.id === selectedEvent) : null;
  const goToEvent = (eventId: string) => router.push(`/organizations/${selectedOrg?.id}/events/${eventId}`);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
        <span className="spinner" /> Loading events…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div>
          <p className="label-mono">{selectedOrg?.name} · Events</p>
          <h2 className="display text-3xl sm:text-4xl mt-2">Events</h2>
          <p className="mt-2 text-ink-soft">
            {events.length === 0 ? 'Nothing scheduled yet.' : `${events.length} event${events.length === 1 ? '' : 's'}, from upcoming to completed.`}
          </p>
        </div>
        {isAdmin && selectedOrg && (
          <HiveButton variant="secondary" onClick={() => router.push(`/organizations/${selectedOrg.id}/events/create`)}>
            <Plus className="w-4 h-4" /> New event
          </HiveButton>
        )}
      </motion.div>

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

      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-mute pointer-events-none" />
          <HiveInput type="search" placeholder="Search events" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-11" aria-label="Search events" />
        </div>
        <div className="flex gap-1 p-1 rounded-full border border-line bg-white overflow-x-auto no-scrollbar" role="tablist" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filterStatus === f.id}
              onClick={() => setFilterStatus(f.id)}
              className={`h-9 px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                filterStatus === f.id ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink hover:bg-paper-2'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="surface p-8 sm:p-12 text-center">
          <span className="w-12 h-12 rounded-full bg-paper-2 inline-flex items-center justify-center mb-5">
            <Calendar className="w-5 h-5 text-ink-soft" />
          </span>
          <h3 className="display text-2xl">{events.length === 0 ? 'No events yet' : 'No events match'}</h3>
          <p className="mt-2 text-ink-soft max-w-md mx-auto">
            {events.length === 0
              ? isAdmin
                ? 'Create the first event and members will see it here and on their dashboard.'
                : 'Your organizers have not scheduled anything yet. Check back soon.'
              : 'Try a different search or clear the status filter.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {events.length === 0 && isAdmin && selectedOrg ? (
              <HiveButton onClick={() => router.push(`/organizations/${selectedOrg.id}/events/create`)}>
                <Plus className="w-4 h-4" /> Create an event
              </HiveButton>
            ) : events.length > 0 ? (
              <HiveButton
                variant="outline"
                onClick={() => {
                  setSearchQuery('');
                  setFilterStatus('all');
                }}
              >
                Clear filters
              </HiveButton>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {filteredEvents.map((event, index) => {
            const fill = event.maxAttendees > 0 ? Math.min(100, Math.round((event.attendees / event.maxAttendees) * 100)) : 0;
            const busy = updatingEventId === event.id;
            const joined = userJoinedEvents.has(event.id);
            const full = event.maxAttendees > 0 && event.attendees >= event.maxAttendees;

            return (
              <motion.article
                key={event.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1], delay: Math.min(index, 6) * 0.05 }}
                className="surface p-5 sm:p-6 shadow-hive-card flex flex-col"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <button onClick={() => goToEvent(event.id)} className="text-left group">
                    <h3 className="display text-2xl leading-tight group-hover:underline decoration-ink/30 underline-offset-4">{event.title}</h3>
                  </button>
                  <span className={`shrink-0 px-2.5 py-1 rounded-full text-2xs font-semibold uppercase tracking-wider ${chip[event.status]}`}>
                    {chipLabel[event.status]}
                  </span>
                </div>

                {event.description && <p className="text-sm text-ink-soft line-clamp-2 mb-4">{event.description}</p>}

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-ink-soft mb-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-ink-mute" />
                    <dd>{fmtDate(event.date)}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-ink-mute" />
                    <dd>{event.time}</dd>
                  </div>
                  <div className="flex items-center gap-2 col-span-2">
                    <MapPin className="w-4 h-4 text-ink-mute" />
                    <dd className="truncate">{event.location || 'Location to be announced'}</dd>
                  </div>
                </dl>

                <div className="mb-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-ink-soft">
                      <Users className="w-4 h-4 text-ink-mute" />
                      <span className="tnum">
                        {event.attendees}
                        {event.maxAttendees > 0 ? ` / ${event.maxAttendees}` : ''} signed up
                      </span>
                    </span>
                    {event.maxAttendees > 0 && <span className="label-mono tnum">{fill}%</span>}
                  </div>
                  {event.maxAttendees > 0 && (
                    <div className="mt-2 h-1 w-full bg-paper-2 rounded-full overflow-hidden">
                      <div className="h-full bg-honey" style={{ width: `${fill}%` }} />
                    </div>
                  )}
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 border-t border-line">
                  <HiveButton variant="outline" size="sm" onClick={() => handleViewAttendees(event.id)}>
                    <Users className="w-4 h-4" /> Attendees
                  </HiveButton>
                  <button
                    onClick={() => goToEvent(event.id)}
                    className="inline-flex items-center gap-1 h-9 px-3 text-sm font-semibold text-ink-soft hover:text-ink"
                  >
                    Details <ArrowUpRight className="w-4 h-4" />
                  </button>

                  <span className="flex-1" />

                  {isAdmin && event.status === 'upcoming' && (
                    <HiveButton size="sm" onClick={() => handleStartEvent(event.id)} loading={busy}>
                      <Play className="w-4 h-4" /> Start
                    </HiveButton>
                  )}
                  {isAdmin && event.status === 'ongoing' && (
                    <HiveButton variant="secondary" size="sm" onClick={() => handleEndEvent(event.id)} loading={busy}>
                      <StopCircle className="w-4 h-4" /> End
                    </HiveButton>
                  )}

                  {!isAdmin && event.status === 'upcoming' && (
                    joined ? (
                      <span className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-paper-2 text-sm font-semibold text-ink-soft">
                        <Check className="w-4 h-4" /> Signed up
                      </span>
                    ) : full ? (
                      <span className="inline-flex items-center h-9 px-3 rounded-full border border-line text-sm font-semibold text-ink-mute">Full</span>
                    ) : (
                      <HiveButton size="sm" onClick={() => handleRegisterForEvent(event.id)} loading={signingUp === event.id}>
                        <UserPlus className="w-4 h-4" /> Sign up
                      </HiveButton>
                    )
                  )}
                  {!isAdmin && event.status === 'ongoing' && joined && (
                    <HiveButton size="sm" onClick={() => goToEvent(event.id)}>
                      Check in <ArrowUpRight className="w-4 h-4" />
                    </HiveButton>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <HiveModal
        isOpen={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        title={modalEvent?.title || 'Attendees'}
        description={
          attendeesLoading
            ? 'Loading the list…'
            : `${attendees.length} signed up${modalEvent && modalEvent.maxAttendees > 0 ? ` of ${modalEvent.maxAttendees}` : ''}`
        }
        size="md"
      >
        {attendeesLoading ? (
          <div className="flex items-center justify-center py-10 text-sm text-ink-mute gap-3">
            <span className="spinner" /> Loading attendees…
          </div>
        ) : attendees.length === 0 ? (
          <div className="py-10 text-center">
            <h3 className="display text-xl">Nobody has signed up yet</h3>
            <p className="mt-2 text-sm text-ink-soft">
              {isAdmin ? 'Share the event with your members, or start it when people arrive.' : 'Be the first to sign up from the event list.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {attendees.length > 6 && (
              <HiveInput type="search" placeholder="Search by name or email" value={attendeeQuery} onChange={(e) => setAttendeeQuery(e.target.value)} aria-label="Search attendees" />
            )}
            <ul className="divide-y divide-line max-h-[50vh] overflow-y-auto scrollbar-thin -mx-1 px-1">
              {filteredAttendees.length === 0 && <li className="py-6 text-sm text-ink-mute text-center">No attendee matches that search.</li>}
              {filteredAttendees.map((attendee) => {
                const name = attendee.user?.name || 'Member';
                const when = attendee.joined_at || attendee.created_at;
                return (
                  <li key={attendee.id} className="flex items-center gap-3 py-3">
                    <span className="w-9 h-9 rounded-full bg-paper-3 inline-flex items-center justify-center text-sm font-bold text-ink overflow-hidden shrink-0">
                      {attendee.user?.avatar_url ? (
                        <Image src={attendee.user.avatar_url} alt="" width={36} height={36} className="w-full h-full object-cover" />
                      ) : (
                        name.charAt(0).toUpperCase()
                      )}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold truncate">{name}</span>
                      <span className="block text-xs text-ink-mute truncate">{attendee.user?.email || 'Email not shared'}</span>
                    </span>
                    <span className="text-right shrink-0">
                      {attendee.status && <span className="block text-2xs uppercase tracking-wider text-ink-soft">{attendee.status}</span>}
                      {when && <span className="block text-xs text-ink-mute tnum">{new Date(when).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </HiveModal>
    </div>
  );
}
