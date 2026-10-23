'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, MapPin, Users, Building2, ArrowUpRight, Check } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import StatCard from '@/components/dashboard/StatCard';
import HiveCard from '@/components/common/HiveCard';
import HiveButton from '@/components/common/HiveButton';
import HiveModal from '@/components/common/HiveModal';
import { useOrganization } from '@/contexts/OrganizationContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/components/common/ProtectedRoute';
import { eventService, volunteerHoursService } from '@/lib/services';
import { Event as SupabaseEvent, VolunteerHours } from '@/lib/types';
import { supabase } from '@/lib/supabase';

interface Event {
  id: string;
  organizationId: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  attendees: number;
  maxAttendees: number;
  status: 'upcoming' | 'ongoing' | 'completed';
}

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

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

export default function UserDashboard() {
  const router = useRouter();
  const { selectedOrg, organizations, isAdmin } = useOrganization();
  const { user } = useAuth();
  const { isSuperAdmin } = usePermissions();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [joined, setJoined] = useState<Set<string>>(new Set());
  const [volunteerHours, setVolunteerHours] = useState<VolunteerHours[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyEvent, setBusyEvent] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const [allEvents, hours, attendance] = await Promise.all([
        eventService.getUserOrganizationEvents(user.id),
        volunteerHoursService.getUserHours(user.id),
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
          description: event.description,
          attendees: event.signup_count || 0,
          maxAttendees: event.max_attendees || event.capacity || 0,
          status: event.status === 'completed' ? 'completed' : event.status === 'in_progress' ? 'ongoing' : 'upcoming',
        }))
      );
      setVolunteerHours(hours);
      setJoined(new Set((attendance.data || []).map((a: any) => a.event_id)));
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isSuperAdmin) return router.replace('/super-admin');
    if (isAdmin) return router.replace('/dashboard/admin');
    loadDashboardData();
  }, [isAdmin, isSuperAdmin, loadDashboardData, router]);

  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const sum = (rows: VolunteerHours[]) => Math.round(rows.reduce((s, r) => s + Number(r.hours || 0), 0) * 10) / 10;
  const totalHours = sum(volunteerHours);
  const monthHours = sum(volunteerHours.filter((h) => {
    const d = new Date(h.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }));
  const weekHours = sum(volunteerHours.filter((h) => new Date(h.date) >= startOfWeek));
  const yearHours = sum(volunteerHours.filter((h) => new Date(h.date).getFullYear() === now.getFullYear()));
  const eventsAttended = new Set(volunteerHours.filter((h) => h.event_id).map((h) => h.event_id)).size;

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((e) => e.status !== 'completed')
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(0, 6),
    [events]
  );

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  const isCurrentMonth = currentDate.getMonth() === now.getMonth() && currentDate.getFullYear() === now.getFullYear();

  const eventsForDay = (day: number) =>
    events.filter((event) => {
      const d = new Date(event.date.length <= 10 ? event.date + 'T00:00:00' : event.date);
      return d.getDate() === day && d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
    });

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

  const firstName = (user?.name || '').split(' ')[0];

  if (loading) {
    return (
      <DashboardLayout userRole="user" title="Dashboard">
        <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
          <span className="spinner" /> Loading your dashboard…
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="user" title="Dashboard">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-10">
        <p className="label-mono">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h2 className="display text-4xl sm:text-5xl mt-2">
          {firstName ? `Good to see you, ${firstName}.` : 'Your volunteering, at a glance.'}
        </h2>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Hours total" value={totalHours} icon={Clock} note={`${yearHours} this year`} />
        <StatCard title="This month" value={monthHours} icon={CalendarIcon} note={`${weekHours} this week`} delay={0.05} />
        <StatCard title="Events attended" value={eventsAttended} icon={Check} note={`${upcomingEvents.length} coming up`} delay={0.1} />
        <StatCard title="Organizations" value={organizations.length} icon={Building2} note={selectedOrg?.name} delay={0.15} />
      </div>

      {organizations.length === 0 && (
        <HiveCard className="mb-8 bg-ink text-paper border-ink">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="label-mono !text-paper/50">Get started</p>
              <h3 className="display text-2xl mt-1">Join your first organization</h3>
              <p className="text-paper/70 text-sm mt-1">Ask your organizer for the join code, or set up an organization yourself.</p>
            </div>
            <Link href="/organizations" className="h-11 px-5 rounded-full bg-honey text-ink text-sm font-semibold inline-flex items-center gap-2 hover:bg-honey-deep">
              Enter a join code <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </HiveCard>
      )}

      {notice && (
        <p role="status" className="mb-6 text-sm rounded-xl px-4 py-3 bg-honey-soft border border-honey/40">
          {notice}
        </p>
      )}

      <div className="grid lg:grid-cols-5 gap-6 mb-8">
        <HiveCard className="lg:col-span-3" delay={0.2}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="display text-2xl">
              {monthNames[currentDate.getMonth()]} <span className="text-ink-mute">{currentDate.getFullYear()}</span>
            </h3>
            <div className="flex items-center gap-1">
              <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} className="w-9 h-9 rounded-full hover:bg-paper-2 inline-flex items-center justify-center" aria-label="Previous month">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => setCurrentDate(new Date())} className="h-9 px-3 rounded-full text-xs font-semibold hover:bg-paper-2">
                Today
              </button>
              <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} className="w-9 h-9 rounded-full hover:bg-paper-2 inline-flex items-center justify-center" aria-label="Next month">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 mb-2">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i} className="label-mono text-center py-1">{d}</div>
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

        <HiveCard className="lg:col-span-2" delay={0.25}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="display text-2xl">Upcoming</h3>
            <Link href="/calendar" className="label-mono hover:text-ink">All events</Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-sm text-ink-mute">Nothing scheduled yet. New events from your organizations appear here.</p>
          ) : (
            <ul className="divide-y divide-line -my-3">
              {upcomingEvents.map((event) => {
                const isJoined = joined.has(event.id);
                return (
                  <li key={event.id} className="py-3 flex items-start gap-3">
                    <button onClick={() => setSelectedEvent(event)} className="flex-1 text-left min-w-0">
                      <p className="font-semibold text-sm truncate">{event.title}</p>
                      <p className="text-xs text-ink-mute mt-0.5">{fmtDate(event.date)} · {event.time}</p>
                    </button>
                    {isJoined ? (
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

      <div className="grid lg:grid-cols-2 gap-6">
        <HiveCard delay={0.3}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="display text-2xl">Hours log</h3>
            <Link href="/volunteer-hours" className="label-mono hover:text-ink">Details</Link>
          </div>
          {volunteerHours.length === 0 ? (
            <p className="text-sm text-ink-mute">No hours yet. Check in at an event and they will show up here.</p>
          ) : (
            <ul className="divide-y divide-line -my-3 max-h-[360px] overflow-y-auto scrollbar-thin">
              {[...volunteerHours]
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((h) => (
                  <li key={h.id} className="py-3 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{h.description || h.notes || (h.event_id ? 'Event volunteering' : 'Logged hours')}</p>
                      <p className="text-xs text-ink-mute">{fmtDate(h.date)}{h.is_approved === false || h.status === 'pending' ? ' · awaiting approval' : ''}</p>
                    </div>
                    <span className="display text-xl tnum">{Number(h.hours).toFixed(1)}h</span>
                  </li>
                ))}
            </ul>
          )}
        </HiveCard>

        {selectedOrg ? (
          <HiveCard delay={0.35}>
            <p className="label-mono mb-2">Your organization</p>
            <h3 className="display text-2xl">{selectedOrg.name}</h3>
            {selectedOrg.description && <p className="text-sm text-ink-soft mt-2 line-clamp-3">{selectedOrg.description}</p>}
            <dl className="grid grid-cols-3 gap-3 mt-6">
              {[
                { l: 'Members', v: selectedOrg.members ?? '—', i: Users },
                { l: 'Active events', v: selectedOrg.activeEvents ?? '—', i: CalendarIcon },
                { l: 'Your role', v: selectedOrg.userRole || 'member', i: Check },
              ].map((s) => (
                <div key={s.l} className="rounded-xl border border-line p-3">
                  <dt className="label-mono !text-[9px]">{s.l}</dt>
                  <dd className="display text-xl mt-1 capitalize tnum">{s.v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap gap-2">
              <HiveButton variant="secondary" size="sm" onClick={() => router.push(`/organizations/${selectedOrg.id}`)}>
                Open organization <ArrowUpRight className="w-4 h-4" />
              </HiveButton>
              {selectedOrg.address && (
                <span className="inline-flex items-center gap-1.5 text-xs text-ink-mute px-3">
                  <MapPin className="w-3.5 h-3.5" /> {selectedOrg.address}
                </span>
              )}
            </div>
          </HiveCard>
        ) : (
          <HiveCard delay={0.35}>
            <p className="label-mono mb-2">Organizations</p>
            <h3 className="display text-2xl">Pick an organization</h3>
            <p className="text-sm text-ink-soft mt-2">Choose one from the sidebar to see its events, members and your roles.</p>
          </HiveCard>
        )}
      </div>

      <HiveModal isOpen={selectedEvent !== null} onClose={() => setSelectedEvent(null)} title={selectedEvent?.title || ''} size="sm">
        {selectedEvent && (
          <div className="space-y-5">
            {selectedEvent.description && <p className="text-ink-soft text-sm leading-relaxed">{selectedEvent.description}</p>}
            <dl className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-ink-soft"><CalendarIcon className="w-4 h-4 text-ink-mute" />{fmtDate(selectedEvent.date)}</div>
              <div className="flex items-center gap-2 text-ink-soft"><Clock className="w-4 h-4 text-ink-mute" />{selectedEvent.time}</div>
              {selectedEvent.location && <div className="flex items-center gap-2 text-ink-soft"><MapPin className="w-4 h-4 text-ink-mute" />{selectedEvent.location}</div>}
              <div className="flex items-center gap-2 text-ink-soft tnum"><Users className="w-4 h-4 text-ink-mute" />{selectedEvent.attendees}{selectedEvent.maxAttendees ? ` / ${selectedEvent.maxAttendees}` : ''} signed up</div>
            </dl>
            <div className="flex gap-2 pt-2">
              {joined.has(selectedEvent.id) ? (
                <HiveButton className="flex-1" variant="outline" disabled><Check className="w-4 h-4" /> Signed up</HiveButton>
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
