'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, MapPin, Users, Check } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import HiveButton from '@/components/common/HiveButton';
import HiveCard from '@/components/common/HiveCard';
import HiveModal from '@/components/common/HiveModal';
import EventCard from '@/components/dashboard/EventCard';
import { useAuth } from '@/contexts/AuthContext';
import { eventService } from '@/lib/services';
import { supabase } from '@/lib/supabase';
import { Event as SupabaseEvent } from '@/lib/types';

interface CalendarEvent {
  id: string;
  organizationId: string;
  title: string;
  date: string;
  time: string;
  location: string;
  attendees: number;
  maxAttendees: number;
  description: string;
  status: 'upcoming' | 'ongoing' | 'completed';
}

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function parseDate(d: string) {
  return new Date(d.length <= 10 ? d + 'T00:00:00' : d);
}

function fmtDate(d: string) {
  const dt = parseDate(d);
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

export default function CalendarPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [joined, setJoined] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyEvent, setBusyEvent] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    if (!user) {
      setEvents([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadError(null);
      const [allEvents, attendance] = await Promise.all([
        eventService.getUserOrganizationEvents(user.id),
        supabase.from('event_attendees').select('event_id').eq('user_id', user.id),
      ]);
      setEvents(
        allEvents.map((event: SupabaseEvent) => ({
          id: event.id,
          organizationId: event.organization_id,
          title: event.title,
          date: event.date,
          time: `${fmtTime(event.time)}${event.end_time ? ` – ${fmtTime(event.end_time)}` : ''}`,
          location: event.location || '',
          attendees: event.signup_count || 0,
          maxAttendees: event.max_attendees || event.capacity || 0,
          description: event.description,
          status: event.status === 'completed' ? 'completed' : event.status === 'in_progress' ? 'ongoing' : 'upcoming',
        }))
      );
      setJoined(new Set((attendance.data || []).map((a: any) => a.event_id)));
    } catch (error: any) {
      console.error('Error loading events:', error);
      setLoadError(error?.message || 'Could not load your events.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const register = async (eventId: string) => {
    if (!user) return;
    setBusyEvent(eventId);
    setNotice(null);
    try {
      await eventService.joinEvent(eventId, user.id);
      setJoined((s) => new Set(s).add(eventId));
      setEvents((list) => list.map((e) => (e.id === eventId ? { ...e, attendees: e.attendees + 1 } : e)));
      setNotice('You are signed up. See you there.');
    } catch (error: any) {
      setNotice(error?.message || 'Could not sign you up for this event.');
    } finally {
      setBusyEvent(null);
    }
  };

  const now = new Date();
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  const isCurrentMonth = currentDate.getMonth() === now.getMonth() && currentDate.getFullYear() === now.getFullYear();

  const eventsForDay = (day: number) =>
    events.filter((event) => {
      const d = parseDate(event.date);
      return d.getDate() === day && d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
    });

  const monthEvents = useMemo(
    () =>
      events
        .filter((e) => {
          const d = parseDate(e.date);
          return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
        })
        .sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime()),
    [events, currentDate]
  );

  const upcoming = useMemo(
    () =>
      events
        .filter((e) => e.status !== 'completed' && parseDate(e.date).getTime() >= new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime())
        .sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime())
        .slice(0, 6),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events]
  );

  if (loading) {
    return (
      <DashboardLayout title="Calendar">
        <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
          <span className="spinner" /> Loading your calendar…
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Calendar">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6"
      >
        <div>
          <p className="label-mono">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h2 className="display text-4xl sm:text-5xl mt-2">Calendar</h2>
          <p className="mt-3 text-ink-soft max-w-xl">Every event from the organizations you belong to. Tap a day to see what is on and sign up.</p>
        </div>
        <HiveButton variant="outline" size="sm" onClick={() => setCurrentDate(new Date())} disabled={isCurrentMonth}>
          Today
        </HiveButton>
      </motion.div>

      {loadError && (
        <p role="alert" className="mb-6 text-sm rounded-xl px-4 py-3 border bg-red-50 border-red-200 text-red-800">
          {loadError}
        </p>
      )}

      {notice && (
        <p role="status" className="mb-6 text-sm rounded-xl px-4 py-3 bg-honey-soft border border-honey/40">
          {notice}
        </p>
      )}

      <div className="grid lg:grid-cols-5 gap-6 mb-8">
        <HiveCard className="lg:col-span-3" delay={0.05}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="display text-2xl">
              {monthNames[currentDate.getMonth()]} <span className="text-ink-mute">{currentDate.getFullYear()}</span>
            </h3>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))}
                className="w-9 h-9 rounded-full hover:bg-paper-2 inline-flex items-center justify-center"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => setCurrentDate(new Date())} className="h-9 px-3 rounded-full text-xs font-semibold hover:bg-paper-2">
                Today
              </button>
              <button
                onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))}
                className="w-9 h-9 rounded-full hover:bg-paper-2 inline-flex items-center justify-center"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 mb-2">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i} className="label-mono text-center py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
              <div key={`e${i}`} className="aspect-square" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isToday = isCurrentMonth && day === now.getDate();
              const dayEvents = eventsForDay(day);
              return (
                <button
                  key={day}
                  onClick={() => dayEvents.length && setSelectedEvent(dayEvents[0])}
                  aria-label={dayEvents.length ? `${day}: ${dayEvents.length} event${dayEvents.length === 1 ? '' : 's'}` : undefined}
                  className={`aspect-square rounded-xl text-sm tnum relative transition-colors ${
                    isToday ? 'bg-ink text-paper font-semibold' : dayEvents.length ? 'bg-honey-soft hover:bg-honey/60' : 'hover:bg-paper-2 text-ink-soft'
                  }`}
                >
                  {day}
                  {dayEvents.length > 0 && (
                    <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex gap-0.5">
                      {dayEvents.slice(0, 3).map((_, k) => (
                        <span key={k} className={`w-1 h-1 rounded-full ${isToday ? 'bg-honey' : 'bg-ink'}`} />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </HiveCard>

        <HiveCard className="lg:col-span-2" delay={0.1}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="display text-2xl">This month</h3>
            <span className="label-mono tnum">{monthEvents.length} event{monthEvents.length === 1 ? '' : 's'}</span>
          </div>
          {monthEvents.length === 0 ? (
            <p className="text-sm text-ink-mute">
              Nothing in {monthNames[currentDate.getMonth()]}. Use the arrows to look at another month, or check back when your organizations publish events.
            </p>
          ) : (
            <ul className="divide-y divide-line -my-3 max-h-[420px] overflow-y-auto scrollbar-thin">
              {monthEvents.map((event) => {
                const isJoined = joined.has(event.id);
                return (
                  <li key={event.id} className="py-3 flex items-start gap-3">
                    <button onClick={() => setSelectedEvent(event)} className="flex-1 text-left min-w-0">
                      <p className="font-semibold text-sm truncate">{event.title}</p>
                      <p className="text-xs text-ink-mute mt-0.5 tnum">
                        {fmtDate(event.date)}
                        {event.time ? ` · ${event.time}` : ''}
                      </p>
                    </button>
                    {event.status === 'completed' ? (
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-ink text-paper text-2xs font-semibold uppercase tracking-wider mt-1">Done</span>
                    ) : isJoined ? (
                      <span className="shrink-0 inline-flex items-center gap-1 text-2xs font-semibold text-honey-ink mt-1">
                        <Check className="w-3 h-3" /> Signed up
                      </span>
                    ) : (
                      <HiveButton size="sm" variant="outline" loading={busyEvent === event.id} onClick={() => register(event.id)}>
                        Sign up
                      </HiveButton>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </HiveCard>
      </div>

      <section aria-labelledby="upcoming-heading">
        <div className="flex items-center justify-between mb-5">
          <h3 id="upcoming-heading" className="display text-2xl">
            Coming up
          </h3>
        </div>
        {upcoming.length === 0 ? (
          <HiveCard delay={0.15}>
            <p className="text-sm text-ink-soft">No upcoming events.</p>
            <p className="text-sm text-ink-mute mt-1">New events from your organizations appear here as soon as they are published.</p>
          </HiveCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {upcoming.map((event, index) => (
              <EventCard
                key={event.id}
                title={event.title}
                date={fmtDate(event.date)}
                time={event.time}
                location={event.location}
                attendees={event.attendees}
                maxAttendees={event.maxAttendees || undefined}
                status={event.status}
                delay={0.15 + index * 0.05}
                onViewDetails={() => setSelectedEvent(event)}
              />
            ))}
          </div>
        )}
      </section>

      <HiveModal isOpen={selectedEvent !== null} onClose={() => setSelectedEvent(null)} title={selectedEvent?.title || ''} size="sm">
        {selectedEvent && (
          <div className="space-y-5">
            {selectedEvent.description && <p className="text-ink-soft text-sm leading-relaxed">{selectedEvent.description}</p>}
            <dl className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-ink-soft">
                <CalendarIcon className="w-4 h-4 text-ink-mute" />
                {fmtDate(selectedEvent.date)}
              </div>
              {selectedEvent.time && (
                <div className="flex items-center gap-2 text-ink-soft">
                  <Clock className="w-4 h-4 text-ink-mute" />
                  {selectedEvent.time}
                </div>
              )}
              {selectedEvent.location && (
                <div className="flex items-center gap-2 text-ink-soft">
                  <MapPin className="w-4 h-4 text-ink-mute" />
                  {selectedEvent.location}
                </div>
              )}
              <div className="flex items-center gap-2 text-ink-soft tnum">
                <Users className="w-4 h-4 text-ink-mute" />
                {selectedEvent.attendees}
                {selectedEvent.maxAttendees ? ` / ${selectedEvent.maxAttendees}` : ''} signed up
              </div>
            </dl>
            <div className="flex gap-2 pt-2">
              {selectedEvent.status === 'completed' ? (
                <HiveButton className="flex-1" variant="outline" disabled>
                  Event finished
                </HiveButton>
              ) : joined.has(selectedEvent.id) ? (
                <HiveButton className="flex-1" variant="outline" disabled>
                  <Check className="w-4 h-4" /> Signed up
                </HiveButton>
              ) : (
                <HiveButton className="flex-1" variant="secondary" loading={busyEvent === selectedEvent.id} onClick={() => register(selectedEvent.id)}>
                  Sign up
                </HiveButton>
              )}
              <HiveButton variant="outline" onClick={() => router.push(`/organizations/${selectedEvent.organizationId}/events/${selectedEvent.id}`)}>
                Open event
              </HiveButton>
            </div>
          </div>
        )}
      </HiveModal>
    </DashboardLayout>
  );
}
