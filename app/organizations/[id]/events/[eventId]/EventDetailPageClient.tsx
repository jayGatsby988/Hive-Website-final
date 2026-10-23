'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, Clock, MapPin, Users, Play, StopCircle, RefreshCw, LogIn, LogOut, Tag } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/contexts/OrganizationContext';
import { eventService } from '@/lib/services';
import { supabase } from '@/lib/supabase';
import { Event as SupabaseEvent } from '@/lib/types';
import HiveCard from '@/components/common/HiveCard';
import HiveButton from '@/components/common/HiveButton';

type ActivityItem = {
  type: 'checkin' | 'checkout';
  user_id: string;
  at: string;
  user?: { id: string; name?: string; email?: string; avatar_url?: string };
};

type Notice = { kind: 'ok' | 'error'; text: string } | null;

const chip: Record<SupabaseEvent['status'], { className: string; label: string }> = {
  published: { className: 'bg-paper-2 text-ink-soft', label: 'Upcoming' },
  in_progress: { className: 'bg-honey text-ink', label: 'Live' },
  completed: { className: 'bg-ink text-paper', label: 'Completed' },
  cancelled: { className: 'border border-line text-ink-mute', label: 'Cancelled' },
  draft: { className: 'border border-line text-ink-mute', label: 'Draft' },
};

function fmtDate(d: string) {
  const dt = new Date(d.length <= 10 ? d + 'T00:00:00' : d);
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function fmtTime(t?: string) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h)) return t;
  const d = new Date();
  d.setHours(h, m || 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function fmtStamp(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function Avatar({ name, src }: { name: string; src?: string }) {
  return (
    <span className="w-9 h-9 rounded-full bg-paper-3 inline-flex items-center justify-center text-sm font-bold text-ink overflow-hidden shrink-0">
      {src ? <Image src={src} alt="" width={36} height={36} className="w-full h-full object-cover" /> : name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function EventDetailPageClient() {
  const params = useParams();
  const router = useRouter();
  const orgId = params?.id as string;
  const eventId = params?.eventId as string;
  const { user } = useAuth();
  const { isAdmin, selectedOrg } = useOrganization();

  const [event, setEvent] = useState<SupabaseEvent | null>(null);
  const [attendees, setAttendees] = useState<any[]>([]);
  const [registeredCount, setRegisteredCount] = useState<number>(0);
  const [checkinCount, setCheckinCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [updating, setUpdating] = useState<boolean>(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [checkingInOut, setCheckingInOut] = useState<string | null>(null);
  const [activeSessions, setActiveSessions] = useState<Set<string>>(new Set());
  const [isUserRegistered, setIsUserRegistered] = useState<boolean>(false);
  const [isUserCheckedIn, setIsUserCheckedIn] = useState<boolean>(false);
  const [selfCheckingInOut, setSelfCheckingInOut] = useState<boolean>(false);

  const status = useMemo(() => (event ? chip[event.status] || chip.published : chip.published), [event]);

  useEffect(() => {
    if (!eventId) return;
    const load = async () => {
      try {
        setLoading(true);
        const e = await eventService.getById(eventId);
        setEvent(e as SupabaseEvent);

        const attendeesData = await loadAttendeesWithProfiles(eventId);
        setAttendees(attendeesData);

        const { count: regCount, error: regError } = await supabase
          .from('event_attendees')
          .select('*', { count: 'exact', head: true })
          .eq('event_id', eventId);
        setRegisteredCount(typeof regCount === 'number' && !regError ? regCount : (e?.signup_count ?? attendeesData.length));

        // Count active check-ins (no check_out_time)
        const { count: checkinsCount } = await supabase
          .from('event_checkins')
          .select('*', { count: 'exact', head: true })
          .eq('event_id', eventId)
          .is('check_out_time', null);
        setCheckinCount(checkinsCount || 0);

        const logItems = await loadActivity(eventId);
        setActivity(logItems);

        const { data: checkins } = await supabase.from('event_checkins').select('user_id').eq('event_id', eventId).is('check_out_time', null);
        setActiveSessions(new Set((checkins || []).map((c: any) => c.user_id)));

        if (user) {
          const { data: userAttendee } = await supabase
            .from('event_attendees')
            .select('id')
            .eq('event_id', eventId)
            .eq('user_id', user.id)
            .maybeSingle();
          setIsUserRegistered(!!userAttendee);
          setIsUserCheckedIn(checkins ? checkins.some((c: any) => c.user_id === user.id) : false);
        }
      } catch (err: any) {
        console.error('Failed to load event', err);
        setNotice({ kind: 'error', text: err?.message || 'The event could not be loaded.' });
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, user]);

  // Auto-refresh live data every 3 seconds (alternative to Realtime which is beta)
  useEffect(() => {
    if (!eventId) return;

    const refreshData = async () => {
      try {
        const logItems = await loadActivity(eventId);
        setActivity(logItems);

        const { data: checkins } = await supabase.from('event_checkins').select('user_id').eq('event_id', eventId).is('check_out_time', null);
        setActiveSessions(new Set((checkins || []).map((c: any) => c.user_id)));

        if (user && checkins) {
          setIsUserCheckedIn(checkins.some((c: any) => c.user_id === user.id));
        }

        const { count: checkinsCount } = await supabase
          .from('event_checkins')
          .select('*', { count: 'exact', head: true })
          .eq('event_id', eventId)
          .is('check_out_time', null);
        setCheckinCount(checkinsCount || 0);

        const attendeesData = await loadAttendeesWithProfiles(eventId);
        setAttendees(attendeesData);
      } catch (err) {
        console.error('[Auto-refresh] Failed to refresh data:', err);
      }
    };

    const interval = setInterval(refreshData, 3000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, user]);

  const loadAttendeesWithProfiles = async (eId: string) => {
    try {
      // Prefer joined query; if user profiles are blocked, rows still return without nested user
      const joined = await eventService.getAttendees(eId);
      if (Array.isArray(joined) && joined.length > 0) {
        return joined.map((a: any) => ({ ...a, user: (a as any).users || (a as any).user }));
      }

      const { data: attendeesRows } = await supabase.from('event_attendees').select('*').eq('event_id', eId);
      const rows = attendeesRows || [];

      if (rows.length > 0) {
        const userIds = Array.from(new Set(rows.map((r: any) => r.user_id).filter(Boolean)));
        if (userIds.length > 0) {
          try {
            const { data: usersRows } = await supabase.from('users').select('id, name, email, avatar_url').in('id', userIds);
            const idToUser: Record<string, any> = Object.fromEntries((usersRows || []).map((u: any) => [u.id, u]));
            return rows.map((r: any) => ({ ...r, user: idToUser[r.user_id] }));
          } catch (_) {
            return rows;
          }
        }
      }
      return rows;
    } catch (err) {
      console.error('Failed to load attendees with profiles', err);
      try {
        const { data: attendeesRows } = await supabase.from('event_attendees').select('*').eq('event_id', eId);
        const rows = attendeesRows || [];
        try {
          const userIds = Array.from(new Set(rows.map((r: any) => r.user_id).filter(Boolean)));
          if (userIds.length > 0) {
            const { data: usersRows } = await supabase.from('users').select('id, name, email, avatar_url').in('id', userIds);
            const idToUser: Record<string, any> = Object.fromEntries((usersRows || []).map((u: any) => [u.id, u]));
            return rows.map((r: any) => ({ ...r, user: idToUser[r.user_id] }));
          }
        } catch (_) {
          // ignore
        }
        return rows;
      } catch (_) {
        return [];
      }
    }
  };

  const handleStart = async () => {
    if (!event || !isAdmin) return;
    try {
      setUpdating(true);
      setNotice(null);
      const updated = await eventService.startEvent(event.id);
      setEvent(updated);
    } catch (err: any) {
      console.error('Failed to start event', err);
      setNotice({ kind: 'error', text: err?.message || 'Could not start the event.' });
    } finally {
      setUpdating(false);
    }
  };

  const handleEnd = async () => {
    if (!event || !isAdmin) return;
    try {
      setUpdating(true);
      setNotice(null);
      const updated = await eventService.endEvent(event.id);
      setEvent(updated);
    } catch (err: any) {
      console.error('Failed to end event', err);
      setNotice({ kind: 'error', text: err?.message || 'Could not end the event.' });
    } finally {
      setUpdating(false);
    }
  };

  const reload = async () => {
    if (!eventId) return;
    try {
      setRefreshing(true);
      const e = await eventService.getById(eventId);
      setEvent(e as SupabaseEvent);
      const attendeesData = await loadAttendeesWithProfiles(eventId);
      setAttendees(attendeesData);
      const { count: regCount, error: regError } = await supabase
        .from('event_attendees')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId);
      setRegisteredCount(typeof regCount === 'number' && !regError ? regCount : (e?.signup_count ?? attendeesData.length));
      const { count: checkinsCount } = await supabase
        .from('event_checkins')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId)
        .is('check_out_time', null);
      setCheckinCount(checkinsCount || 0);

      const logItems = await loadActivity(eventId);
      setActivity(logItems);

      const { data: checkins } = await supabase.from('event_checkins').select('user_id').eq('event_id', eventId).is('check_out_time', null);
      setActiveSessions(new Set((checkins || []).map((c: any) => c.user_id)));
    } catch (err: any) {
      console.error('Failed to reload event', err);
      setNotice({ kind: 'error', text: err?.message || 'Could not refresh the event.' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleAdminCheckIn = async (userId: string) => {
    if (!user || !event || !isAdmin) return;
    try {
      setCheckingInOut(userId);
      setNotice(null);
      await eventService.adminCheckIn(event.id, userId, user.id);
      await reload();
    } catch (err: any) {
      console.error('Failed to check in user:', err);
      setNotice({ kind: 'error', text: err?.message || 'Could not check this member in.' });
    } finally {
      setCheckingInOut(null);
    }
  };

  const handleAdminCheckOut = async (userId: string) => {
    if (!user || !event || !isAdmin) return;
    try {
      setCheckingInOut(userId);
      setNotice(null);
      await eventService.adminCheckOut(event.id, userId, user.id);
      await reload();
    } catch (err: any) {
      console.error('Failed to check out user:', err);
      setNotice({ kind: 'error', text: err?.message || 'Could not check this member out.' });
    } finally {
      setCheckingInOut(null);
    }
  };

  const handleSelfCheckIn = async () => {
    if (!user || !event) return;
    try {
      setSelfCheckingInOut(true);
      setNotice(null);
      await eventService.selfCheckIn(event.id, user.id);
      setIsUserCheckedIn(true);
      await reload();
      setNotice({ kind: 'ok', text: 'You are checked in. Your hours are being recorded.' });
    } catch (err: any) {
      console.error('Failed to check in:', err);
      setNotice({ kind: 'error', text: err?.message || 'Could not check you in.' });
    } finally {
      setSelfCheckingInOut(false);
    }
  };

  const handleSelfCheckOut = async () => {
    if (!user || !event) return;
    try {
      setSelfCheckingInOut(true);
      setNotice(null);
      await eventService.selfCheckOut(event.id, user.id);
      setIsUserCheckedIn(false);
      await reload();
      setNotice({ kind: 'ok', text: 'Checked out. Your volunteer hours were saved.' });
    } catch (err: any) {
      console.error('Failed to check out:', err);
      setNotice({ kind: 'error', text: err?.message || 'Could not check you out.' });
    } finally {
      setSelfCheckingInOut(false);
    }
  };

  const loadActivity = async (eId: string): Promise<ActivityItem[]> => {
    try {
      const checkinsRes = await supabase
        .from('event_checkins')
        .select('user_id, checked_in_at, created_at')
        .eq('event_id', eId)
        .order('created_at', { ascending: false });

      const adminAuditRes = await supabase
        .from('admin_checkin_audit')
        .select('user_id, action, timestamp')
        .eq('event_id', eId)
        .order('timestamp', { ascending: false });

      const sessionsRes = await supabase
        .from('volunteer_sessions')
        .select('user_id, started_at, ended_at')
        .eq('event_id', eId)
        .order('started_at', { ascending: false });

      const checkins: ActivityItem[] = (checkinsRes.data || []).map((r: any) => ({
        type: 'checkin' as const,
        user_id: r.user_id,
        at: r.checked_in_at || r.created_at,
      }));

      const sessions: ActivityItem[] = (sessionsRes.data || []).flatMap((s: any) => {
        const items: ActivityItem[] = [];
        if (s.started_at) items.push({ type: 'checkin', user_id: s.user_id, at: s.started_at });
        if (s.ended_at) items.push({ type: 'checkout', user_id: s.user_id, at: s.ended_at });
        return items;
      });

      const admin: ActivityItem[] = (adminAuditRes.data || [])
        .filter((r: any) => r.action === 'checkout' || r.action === 'checkin')
        .map((r: any) => ({
          type: (r.action === 'checkout' ? 'checkout' : 'checkin') as 'checkin' | 'checkout',
          user_id: r.user_id,
          at: r.timestamp,
        }));

      const merged = [...checkins, ...sessions, ...admin]
        .filter((m) => !!m.at)
        .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

      const userIds = Array.from(new Set(merged.map((m) => m.user_id).filter(Boolean)));
      if (userIds.length > 0) {
        try {
          const { data: users } = await supabase.from('users').select('id, name, email, avatar_url').in('id', userIds);
          const map: Record<string, any> = Object.fromEntries((users || []).map((u: any) => [u.id, u]));
          return merged.map((m) => ({ ...m, user: map[m.user_id] }));
        } catch (_) {
          return merged;
        }
      }
      return merged;
    } catch (err) {
      console.error('[EventActivity] Failed to load activity log', err);
      return [];
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
        <span className="spinner" /> Loading event…
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-md">
        <p className="label-mono">{selectedOrg?.name} · Events</p>
        <h2 className="display text-3xl mt-2">Event not found</h2>
        <p className="mt-3 text-ink-soft">It may have been removed, or you may not have access to it.</p>
        {notice?.kind === 'error' && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {notice.text}
          </p>
        )}
        <Link href={`/organizations/${orgId}/events`} className="mt-6 inline-flex h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to events
        </Link>
      </div>
    );
  }

  const visibleTo = !event.allowed_roles || event.allowed_roles.length === 0 || event.allowed_roles.includes('everyone') ? ['Everyone'] : event.allowed_roles;
  const live = event.status === 'in_progress';

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="space-y-4">
        <Link href={`/organizations/${orgId}/events`} className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
          <ArrowLeft className="w-4 h-4" /> All events
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="label-mono">{selectedOrg?.name} · Event</p>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              <h2 className="display text-3xl sm:text-4xl break-words">{event.title}</h2>
              <span className={`px-2.5 py-1 rounded-full text-2xs font-semibold uppercase tracking-wider ${status.className}`}>{status.label}</span>
            </div>
            <p className="mt-2 text-ink-soft">
              {fmtDate(event.date)} · {fmtTime(event.time)}
              {event.end_time ? ` – ${fmtTime(event.end_time)}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <HiveButton variant="ghost" size="sm" onClick={reload} loading={refreshing} aria-label="Refresh">
              <RefreshCw className="w-4 h-4" /> Refresh
            </HiveButton>
            {isAdmin && event.status === 'published' && (
              <HiveButton size="sm" onClick={handleStart} loading={updating}>
                <Play className="w-4 h-4" /> Start event
              </HiveButton>
            )}
            {isAdmin && live && (
              <HiveButton variant="secondary" size="sm" onClick={handleEnd} loading={updating}>
                <StopCircle className="w-4 h-4" /> End event
              </HiveButton>
            )}
          </div>
        </div>
      </motion.div>

      {notice && (
        <p
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`text-sm rounded-xl px-4 py-3 border ${notice.kind === 'ok' ? 'bg-honey-soft border-honey/40 text-ink' : 'bg-red-50 border-red-200 text-red-800'}`}
        >
          {notice.text}
        </p>
      )}

      {!isAdmin && live && isUserRegistered && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-honey/50 bg-honey-soft p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="w-11 h-11 rounded-full bg-honey inline-flex items-center justify-center shrink-0">
              {isUserCheckedIn ? <LogOut className="w-5 h-5 text-ink" /> : <LogIn className="w-5 h-5 text-ink" />}
            </span>
            <div>
              <h3 className="display text-2xl">{isUserCheckedIn ? 'You are checked in' : 'This event is live'}</h3>
              <p className="text-sm text-ink-soft mt-0.5">
                {isUserCheckedIn ? 'Check out when you leave so your hours are recorded.' : 'Check in now to start recording your volunteer hours.'}
              </p>
            </div>
          </div>
          {isUserCheckedIn ? (
            <HiveButton variant="secondary" onClick={handleSelfCheckOut} loading={selfCheckingInOut}>
              <LogOut className="w-4 h-4" /> Check out
            </HiveButton>
          ) : (
            <HiveButton variant="secondary" onClick={handleSelfCheckIn} loading={selfCheckingInOut}>
              <LogIn className="w-4 h-4" /> Check in
            </HiveButton>
          )}
        </motion.div>
      )}

      {!isAdmin && live && !isUserRegistered && (
        <p className="text-sm rounded-xl px-4 py-3 border border-line bg-paper-2 text-ink-soft">
          This event is live, but you are not signed up for it, so you cannot check in. Sign up for future events from the event list.
        </p>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <HiveCard className="lg:col-span-7">
          <h3 className="display text-2xl mb-4">About</h3>
          <p className="text-ink-soft whitespace-pre-line">{event.description || 'No description was added.'}</p>
          <dl className="mt-6 grid sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Calendar className="w-4 h-4 text-ink-mute mt-0.5" />
              <div>
                <dt className="label-mono">Date</dt>
                <dd className="mt-1">{fmtDate(event.date)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-ink-mute mt-0.5" />
              <div>
                <dt className="label-mono">Time</dt>
                <dd className="mt-1">
                  {fmtTime(event.time)}
                  {event.end_time ? ` – ${fmtTime(event.end_time)}` : ''}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-ink-mute mt-0.5" />
              <div>
                <dt className="label-mono">Location</dt>
                <dd className="mt-1">
                  {event.location || 'To be announced'}
                  {event.address && <span className="block text-ink-mute">{event.address}</span>}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Tag className="w-4 h-4 text-ink-mute mt-0.5" />
              <div>
                <dt className="label-mono">Visible to</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {visibleTo.map((role) => (
                    <span key={role} className="px-2 py-0.5 rounded-full bg-paper-2 text-ink-soft text-xs capitalize">
                      {role}
                    </span>
                  ))}
                </dd>
              </div>
            </div>
          </dl>
          {event.tags && event.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-1.5">
              {event.tags.map((t) => (
                <span key={t} className="px-2.5 py-1 rounded-full border border-line text-xs text-ink-soft">
                  {t}
                </span>
              ))}
            </div>
          )}
        </HiveCard>

        <HiveCard className="lg:col-span-5" delay={0.05}>
          <h3 className="display text-2xl mb-4">At a glance</h3>
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="rounded-xl bg-paper-2 p-4">
              <p className="label-mono">Signed up</p>
              <p className="display text-3xl mt-2 tnum">
                {registeredCount}
                <span className="text-base text-ink-mute"> / {event.max_attendees}</span>
              </p>
            </div>
            <div className="rounded-xl bg-paper-2 p-4">
              <p className="label-mono">Checked in now</p>
              <p className="display text-3xl mt-2 tnum">{checkinCount}</p>
            </div>
          </div>
          <dl className="divide-y divide-line text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-ink-soft">Started</dt>
              <dd className="tnum">{fmtStamp(event.started_at)}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-ink-soft">Ended</dt>
              <dd className="tnum">{fmtStamp(event.ended_at)}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-ink-soft">Type</dt>
              <dd className="capitalize">{event.event_type?.replace('_', ' ') || '—'}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-ink-soft">Created</dt>
              <dd className="tnum">{fmtStamp(event.created_at)}</dd>
            </div>
          </dl>
        </HiveCard>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <HiveCard className="lg:col-span-7" delay={0.1}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="display text-2xl">Attendees</h3>
            <span className="label-mono tnum">{registeredCount}</span>
          </div>
          {attendees.length === 0 && registeredCount === 0 ? (
            <p className="py-8 text-sm text-ink-mute text-center">
              Nobody has signed up yet. {isAdmin ? 'Share the event with your members.' : 'Sign up from the event list to join.'}
            </p>
          ) : attendees.length === 0 ? (
            <p className="py-8 text-sm text-ink-mute text-center">{registeredCount} signed up, but their profiles are not visible to you.</p>
          ) : (
            <ul className="divide-y divide-line max-h-[28rem] overflow-y-auto scrollbar-thin -mx-1 px-1">
              {attendees.map((attendee: any) => {
                const name: string = attendee.user?.name || 'Member';
                const checkedIn = activeSessions.has(attendee.user_id);
                const busy = checkingInOut === attendee.user_id;
                return (
                  <li key={attendee.id} className="flex items-center gap-3 py-3">
                    <Avatar name={name} src={attendee.user?.avatar_url} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{name}</p>
                      <p className="text-xs text-ink-mute truncate">{attendee.user?.email || 'Email not shared'}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {checkedIn ? (
                        <span className="px-2 py-0.5 rounded-full bg-honey text-ink text-2xs font-semibold uppercase tracking-wider">Here</span>
                      ) : attendee.status ? (
                        <span className="hidden sm:inline px-2 py-0.5 rounded-full bg-paper-2 text-ink-soft text-2xs uppercase tracking-wider">{attendee.status}</span>
                      ) : null}
                      {isAdmin && live && (
                        checkedIn ? (
                          <HiveButton variant="outline" size="sm" onClick={() => handleAdminCheckOut(attendee.user_id)} loading={busy}>
                            Check out
                          </HiveButton>
                        ) : (
                          <HiveButton size="sm" onClick={() => handleAdminCheckIn(attendee.user_id)} loading={busy}>
                            Check in
                          </HiveButton>
                        )
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </HiveCard>

        <HiveCard className="lg:col-span-5" delay={0.15}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="display text-2xl">Activity</h3>
            {live && <span className="label-mono">Updates every few seconds</span>}
          </div>
          {activity.length === 0 ? (
            <p className="py-8 text-sm text-ink-mute text-center">
              {live ? 'No check-ins yet. They will appear here as people arrive.' : 'Check-ins and check-outs will be listed here once the event starts.'}
            </p>
          ) : (
            <ul className="divide-y divide-line max-h-[28rem] overflow-y-auto scrollbar-thin -mx-1 px-1">
              {activity.map((item, idx) => (
                <li key={`${item.user_id}-${item.at}-${idx}`} className="flex items-center gap-3 py-3">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${item.type === 'checkin' ? 'bg-honey' : 'bg-ink'}`} />
                  <p className="flex-1 min-w-0 text-sm">
                    <span className="font-semibold">{item.user?.name || 'A member'}</span>{' '}
                    <span className="text-ink-soft">{item.type === 'checkin' ? 'checked in' : 'checked out'}</span>
                  </p>
                  <span className="text-xs text-ink-mute tnum shrink-0">{fmtStamp(item.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </HiveCard>
      </div>
    </div>
  );
}
