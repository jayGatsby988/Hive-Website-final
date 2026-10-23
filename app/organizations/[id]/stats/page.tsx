'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, Calendar, Building2, Activity, RefreshCw, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/contexts/OrganizationContext';
import HiveCard from '@/components/common/HiveCard';
import HiveButton from '@/components/common/HiveButton';
import StatCard from '@/components/dashboard/StatCard';

interface VolunteerStats {
  totalHours: number;
  totalEvents: number;
  organizationName: string;
  recentEvents: Array<{
    id: string;
    eventId: string;
    title: string;
    date: string;
    hours: number;
  }>;
  allOrgsStats: Array<{
    orgId: string;
    orgName: string;
    totalHours: number;
    eventCount: number;
  }>;
}

/** 12.5 → "12h 30m"; 0.25 → "15m"; 0 → "0h". */
function fmtHours(decimal: number) {
  const total = Math.round(decimal * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0 && m > 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function fmtDate(d: string) {
  if (!d) return '';
  const dt = new Date(d.length <= 10 ? d + 'T00:00:00' : d);
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function StatsPage() {
  const params = useParams();
  const orgId = params?.id as string;
  const { user } = useAuth();
  const { selectedOrg } = useOrganization();
  const [stats, setStats] = useState<VolunteerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(
    async (isRefresh = false) => {
      if (!user) return;

      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);

        // Current organization name
        const { data: org, error: orgError } = await supabase.from('organizations').select('name').eq('id', orgId).maybeSingle();
        if (orgError) console.error('[Stats] Error fetching org:', orgError);

        // This user's hours in this organization
        const { data: hours, error: hoursError } = await supabase
          .from('volunteer_hours')
          .select('id, hours, date, event_id, organization_id')
          .eq('user_id', user.id)
          .eq('organization_id', orgId)
          .order('date', { ascending: false });
        if (hoursError) throw hoursError;

        // This user's hours everywhere
        const { data: allHours, error: allHoursError } = await supabase
          .from('volunteer_hours')
          .select('id, hours, organization_id, event_id')
          .eq('user_id', user.id);
        if (allHoursError) throw allHoursError;

        const totalHours = (hours || []).reduce((sum: number, h: any) => sum + Number(h.hours || 0), 0);
        const uniqueEvents = new Set((hours || []).map((h: any) => h.event_id).filter(Boolean));

        // Event titles for the recent list
        const eventIds = Array.from(uniqueEvents).slice(0, 10) as string[];
        const eventMap = new Map<string, string>();
        if (eventIds.length > 0) {
          const { data: events } = await supabase.from('events').select('id, title').in('id', eventIds);
          (events || []).forEach((e: any) => eventMap.set(e.id, e.title));
        }

        const recentEvents = (hours || [])
          .filter((h: any) => h.event_id)
          .slice(0, 10)
          .map((h: any) => ({
            id: h.id,
            eventId: h.event_id,
            title: eventMap.get(h.event_id) || 'Event',
            date: h.date || '',
            hours: Number(h.hours || 0),
          }));

        // Organization names for the cross-organization summary
        const allOrgIds = Array.from(new Set((allHours || []).map((h: any) => h.organization_id).filter(Boolean))) as string[];
        const orgNameMap = new Map<string, string>();
        if (allOrgIds.length > 0) {
          const { data: organizations } = await supabase.from('organizations').select('id, name').in('id', allOrgIds);
          (organizations || []).forEach((o: any) => orgNameMap.set(o.id, o.name));
        }

        const orgStatsMap = new Map<string, { orgId: string; orgName: string; totalHours: number; eventIds: Set<string> }>();
        (allHours || []).forEach((h: any) => {
          const id = h.organization_id;
          if (!id) return;
          if (!orgStatsMap.has(id)) {
            orgStatsMap.set(id, { orgId: id, orgName: orgNameMap.get(id) || 'Organization', totalHours: 0, eventIds: new Set() });
          }
          const entry = orgStatsMap.get(id)!;
          entry.totalHours += Number(h.hours || 0);
          if (h.event_id) entry.eventIds.add(h.event_id);
        });

        const allOrgsStats = Array.from(orgStatsMap.values())
          .map((os) => ({ orgId: os.orgId, orgName: os.orgName, totalHours: os.totalHours, eventCount: os.eventIds.size }))
          .sort((a, b) => b.totalHours - a.totalHours);

        setStats({
          totalHours,
          totalEvents: uniqueEvents.size,
          organizationName: org?.name || selectedOrg?.name || 'This organization',
          recentEvents,
          allOrgsStats,
        });
      } catch (err) {
        console.error('[Stats] Failed to load stats:', err);
        setError(err instanceof Error ? err.message : 'Could not load your stats.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, orgId, selectedOrg?.name]
  );

  useEffect(() => {
    if (!user || !orgId) return;
    loadStats();
  }, [user, orgId, loadStats]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
        <span className="spinner" /> Loading your stats…
      </div>
    );
  }

  const orgName = stats?.organizationName || selectedOrg?.name || 'This organization';
  const avgPerEvent = stats && stats.totalEvents > 0 ? stats.totalHours / stats.totalEvents : 0;
  const hasAnything = !!stats && (stats.recentEvents.length > 0 || stats.allOrgsStats.length > 0 || stats.totalHours > 0);

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-6"
      >
        <div>
          <p className="label-mono">{orgName}</p>
          <h2 className="display text-4xl sm:text-5xl mt-2">Your volunteer stats</h2>
          <p className="mt-3 text-ink-soft max-w-xl">Hours you have given here, event by event, and how this organization compares with your others.</p>
        </div>
        <HiveButton variant="outline" size="sm" loading={refreshing} onClick={() => loadStats(true)}>
          <RefreshCw className="w-4 h-4" /> Refresh
        </HiveButton>
      </motion.div>

      {error && (
        <p role="alert" className="text-sm rounded-xl px-4 py-3 border bg-red-50 border-red-200 text-red-800">
          {error}
        </p>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Hours here" value={fmtHours(stats.totalHours)} icon={Clock} note={`in ${orgName}`} />
            <StatCard title="Events attended" value={stats.totalEvents} icon={Calendar} note="with hours logged" delay={0.05} />
            <StatCard title="Per event" value={fmtHours(avgPerEvent)} icon={Activity} note="average" delay={0.1} />
            <StatCard
              title="Organizations"
              value={stats.allOrgsStats.length}
              icon={Building2}
              note={`${fmtHours(stats.allOrgsStats.reduce((s, o) => s + o.totalHours, 0))} across all`}
              delay={0.15}
            />
          </div>

          {!hasAnything ? (
            <HiveCard delay={0.2}>
              <p className="label-mono">Nothing logged yet</p>
              <h3 className="display text-2xl mt-2">Your hours will show up here</h3>
              <p className="text-sm text-ink-soft mt-2 max-w-lg">
                Sign up for an event and check in when you arrive; your time is recorded automatically. You can also log hours yourself.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  href={`/organizations/${orgId}/events`}
                  className="h-9 px-4 rounded-full bg-ink text-paper text-sm font-semibold inline-flex items-center gap-2 hover:bg-ink-soft"
                >
                  Browse events <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/volunteer-hours"
                  className="h-9 px-4 rounded-full border border-line-strong text-sm font-semibold inline-flex items-center gap-2 hover:border-ink"
                >
                  Log hours
                </Link>
              </div>
            </HiveCard>
          ) : (
            <div className="grid lg:grid-cols-5 gap-6">
              <HiveCard className="lg:col-span-3" delay={0.2}>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="display text-2xl">Recent events</h3>
                  <Link href="/volunteer-hours" className="label-mono hover:text-ink">
                    All hours
                  </Link>
                </div>
                {stats.recentEvents.length === 0 ? (
                  <p className="text-sm text-ink-mute">
                    Your hours here are not tied to an event yet. Hours you log from an event appear in this list.
                  </p>
                ) : (
                  <ul className="divide-y divide-line -my-3">
                    {stats.recentEvents.map((event) => (
                      <li key={event.id} className="py-3 flex items-center gap-4">
                        <Link href={`/organizations/${orgId}/events/${event.eventId}`} className="flex-1 min-w-0 group">
                          <p className="text-sm font-semibold truncate group-hover:underline underline-offset-2">{event.title}</p>
                          <p className="text-xs text-ink-mute tnum">{fmtDate(event.date)}</p>
                        </Link>
                        <span className="display text-xl tnum shrink-0">{fmtHours(event.hours)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </HiveCard>

              <HiveCard className="lg:col-span-2" delay={0.25}>
                <h3 className="display text-2xl mb-5">By organization</h3>
                {stats.allOrgsStats.length === 0 ? (
                  <p className="text-sm text-ink-mute">No hours logged in any organization yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {stats.allOrgsStats.map((org) => {
                      const isCurrent = org.orgId === orgId;
                      return (
                        <li key={org.orgId} className={`rounded-xl border p-4 ${isCurrent ? 'border-honey bg-honey-soft' : 'border-line'}`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-semibold text-sm truncate">{org.orgName}</p>
                              <p className="text-xs text-ink-mute tnum">
                                {org.eventCount} event{org.eventCount === 1 ? '' : 's'}
                                {isCurrent ? ' · this organization' : ''}
                              </p>
                            </div>
                            <span className="display text-xl tnum shrink-0">{fmtHours(org.totalHours)}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </HiveCard>
            </div>
          )}
        </>
      )}
    </div>
  );
}
