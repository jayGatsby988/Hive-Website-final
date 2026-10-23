'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, Calendar, Users, Download, RefreshCw, ArrowUpRight } from 'lucide-react';
import { useOrganization } from '@/contexts/OrganizationContext';
import { organizationService, eventService } from '@/lib/services';
import { supabase } from '@/lib/supabase';
import { VolunteerHours, Event } from '@/lib/types';
import HiveCard from '@/components/common/HiveCard';
import HiveButton from '@/components/common/HiveButton';
import StatCard from '@/components/dashboard/StatCard';

const round1 = (n: number) => Math.round(n * 10) / 10;

function fmtDate(d: string) {
  if (!d) return '';
  const dt = new Date(d.length <= 10 ? d + 'T00:00:00' : d);
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Hours for one organization: rows stamped with the organization, plus rows
 * that only reference one of its events. De-duplicated by id.
 */
async function loadOrganizationHours(orgId: string, eventIds: string[]): Promise<VolunteerHours[]> {
  const byOrg = await supabase.from('volunteer_hours').select('*').eq('organization_id', orgId);
  if (byOrg.error) throw byOrg.error;
  const rows = new Map<string, VolunteerHours>();
  (byOrg.data || []).forEach((h: VolunteerHours) => rows.set(h.id, h));
  if (eventIds.length > 0) {
    const byEvent = await supabase.from('volunteer_hours').select('*').in('event_id', eventIds);
    if (byEvent.error) throw byEvent.error;
    (byEvent.data || []).forEach((h: VolunteerHours) => rows.set(h.id, h));
  }
  return Array.from(rows.values());
}

export default function HoursPageClient() {
  const { selectedOrg } = useOrganization();
  const [hours, setHours] = useState<VolunteerHours[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [memberNames, setMemberNames] = useState<Map<string, string>>(new Map());
  const [memberCount, setMemberCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (!selectedOrg) return;
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);

        const [members, orgEvents] = await Promise.all([
          organizationService.getMembers(selectedOrg.id),
          eventService.getByOrganization(selectedOrg.id),
        ]);
        const rows = await loadOrganizationHours(
          selectedOrg.id,
          orgEvents.map((e) => e.id)
        );

        const names = new Map<string, string>();
        members.forEach((m: any) => {
          const name = m.users?.name || m.users?.[0]?.name;
          if (name) names.set(m.user_id, name);
        });
        // Names for people who logged hours but are no longer members
        const missing = Array.from(new Set(rows.map((h) => h.user_id))).filter((id) => !names.has(id));
        if (missing.length > 0) {
          const { data: users } = await supabase.from('users').select('id, name').in('id', missing);
          (users || []).forEach((u: any) => names.set(u.id, u.name || 'Former member'));
        }

        setMemberCount(members.length);
        setMemberNames(names);
        setEvents(orgEvents);
        setHours(rows);
      } catch (err: any) {
        console.error('Error loading volunteer hours:', err);
        setError(err?.message || 'Could not load volunteer hours.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedOrg]
  );

  useEffect(() => {
    if (selectedOrg) load();
  }, [selectedOrg, load]);

  const now = new Date();
  const totalHours = round1(hours.reduce((s, h) => s + Number(h.hours || 0), 0));
  const monthHours = round1(
    hours
      .filter((h) => {
        const d = new Date(h.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((s, h) => s + Number(h.hours || 0), 0)
  );
  const yearHours = round1(
    hours.filter((h) => new Date(h.date).getFullYear() === now.getFullYear()).reduce((s, h) => s + Number(h.hours || 0), 0)
  );
  const contributors = new Set(hours.map((h) => h.user_id)).size;
  const pending = hours.filter((h) => h.status === 'pending' || h.is_approved === false).length;

  // Last twelve months, oldest first
  const monthly = useMemo(() => {
    const buckets: Array<{ key: string; label: string; hours: number }> = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString(undefined, { month: 'short' }) + (d.getMonth() === 0 || i === 11 ? ` ’${String(d.getFullYear()).slice(-2)}` : ''),
        hours: 0,
      });
    }
    const index = new Map(buckets.map((b, i) => [b.key, i]));
    hours.forEach((h) => {
      const d = new Date(h.date);
      const i = index.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (i !== undefined) buckets[i].hours += Number(h.hours || 0);
    });
    return buckets.map((b) => ({ ...b, hours: round1(b.hours) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hours]);
  const maxMonthly = Math.max(1, ...monthly.map((m) => m.hours));

  const byMember = useMemo(() => {
    const map = new Map<string, { id: string; hours: number; entries: number; last: string }>();
    hours.forEach((h) => {
      const cur = map.get(h.user_id) || { id: h.user_id, hours: 0, entries: 0, last: '' };
      cur.hours += Number(h.hours || 0);
      cur.entries += 1;
      if (!cur.last || new Date(h.date) > new Date(cur.last)) cur.last = h.date;
      map.set(h.user_id, cur);
    });
    return Array.from(map.values())
      .map((m) => ({ ...m, hours: round1(m.hours) }))
      .sort((a, b) => b.hours - a.hours);
  }, [hours]);

  const eventTitle = (id?: string) => (id ? events.find((e) => e.id === id)?.title : undefined);

  const exportCsv = () => {
    if (!selectedOrg) return;
    const escape = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows: Array<Array<string | number>> = [
      ['Volunteer', 'Date', 'Hours', 'Event', 'Description', 'Status'],
      ...[...hours]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .map((h) => [
          memberNames.get(h.user_id) || h.user_id,
          h.date,
          Number(h.hours || 0),
          eventTitle(h.event_id) || '',
          h.description || h.notes || '',
          h.status || (h.is_approved === false ? 'pending' : 'approved'),
        ]),
    ];
    const csv = rows.map((r) => r.map(escape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `volunteer-hours-${selectedOrg.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (!selectedOrg) return null;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
        <span className="spinner" /> Adding up volunteer hours…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-6"
      >
        <div>
          <p className="label-mono">{selectedOrg.name}</p>
          <h2 className="display text-4xl sm:text-5xl mt-2">Volunteer hours</h2>
          <p className="mt-3 text-ink-soft max-w-xl">Every hour members have given to this organization, by month and by person.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <HiveButton variant="outline" size="sm" onClick={exportCsv} disabled={hours.length === 0}>
            <Download className="w-4 h-4" /> Export CSV
          </HiveButton>
          <HiveButton variant="secondary" size="sm" loading={refreshing} onClick={() => load(true)}>
            <RefreshCw className="w-4 h-4" /> Refresh
          </HiveButton>
        </div>
      </motion.div>

      {error && (
        <p role="alert" className="text-sm rounded-xl px-4 py-3 border bg-red-50 border-red-200 text-red-800">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Hours total" value={totalHours} icon={Clock} note={`${yearHours} this year`} />
        <StatCard title="This month" value={monthHours} icon={Calendar} note={now.toLocaleDateString(undefined, { month: 'long' })} delay={0.05} />
        <StatCard
          title="Contributors"
          value={contributors}
          icon={Users}
          note={memberCount ? `of ${memberCount} member${memberCount === 1 ? '' : 's'}` : undefined}
          delay={0.1}
        />
        <StatCard
          title="Per contributor"
          value={contributors ? round1(totalHours / contributors) : 0}
          icon={Clock}
          note={pending ? `${pending} awaiting approval` : 'average hours'}
          delay={0.15}
        />
      </div>

      {hours.length === 0 ? (
        <HiveCard delay={0.2}>
          <p className="label-mono">No hours yet</p>
          <h3 className="display text-2xl mt-2">Hours appear as members check in</h3>
          <p className="text-sm text-ink-soft mt-2 max-w-lg">
            When a member checks in and out of an event, their time is recorded here. Members can also log hours themselves from
            their Volunteer hours page.
          </p>
          <Link
            href={`/organizations/${selectedOrg.id}/events`}
            className="mt-5 h-9 px-4 rounded-full bg-ink text-paper text-sm font-semibold inline-flex items-center gap-2 hover:bg-ink-soft"
          >
            Go to events <ArrowUpRight className="w-4 h-4" />
          </Link>
        </HiveCard>
      ) : (
        <>
          <HiveCard delay={0.2}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="display text-2xl">Last twelve months</h3>
              <span className="label-mono tnum">{yearHours}h this year</span>
            </div>
            <div className="grid grid-cols-12 gap-1.5 sm:gap-3 items-end h-40">
              {monthly.map((m, i) => (
                <div key={m.key} className="flex flex-col items-center justify-end h-full gap-2 min-w-0">
                  <span className="text-2xs text-ink-mute tnum hidden sm:block">{m.hours > 0 ? m.hours : ''}</span>
                  <motion.div
                    className={`w-full rounded-t-md ${i === monthly.length - 1 ? 'bg-honey' : 'bg-ink'}`}
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(m.hours > 0 ? 4 : 1, (m.hours / maxMonthly) * 100)}%` }}
                    transition={{ duration: 0.6, delay: 0.25 + i * 0.03, ease: [0.2, 0.7, 0.2, 1] }}
                    title={`${m.label}: ${m.hours}h`}
                  />
                  <span className="label-mono !text-[9px] sm:!text-[11px] truncate w-full text-center">{m.label}</span>
                </div>
              ))}
            </div>
          </HiveCard>

          <HiveCard delay={0.25}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="display text-2xl">By volunteer</h3>
              <Link href={`/organizations/${selectedOrg.id}/members`} className="label-mono hover:text-ink">
                Members
              </Link>
            </div>
            <div className="overflow-x-auto -mx-6 px-6">
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr className="border-b border-line">
                    <th className="label-mono text-left font-normal py-2">Volunteer</th>
                    <th className="label-mono text-right font-normal py-2">Entries</th>
                    <th className="label-mono text-right font-normal py-2">Last logged</th>
                    <th className="label-mono text-right font-normal py-2">Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {byMember.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 font-semibold truncate max-w-[220px]">{memberNames.get(m.id) || 'Former member'}</td>
                      <td className="py-3 text-right text-ink-mute tnum">{m.entries}</td>
                      <td className="py-3 text-right text-ink-mute tnum">{fmtDate(m.last)}</td>
                      <td className="py-3 text-right display text-xl tnum">{m.hours}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </HiveCard>
        </>
      )}
    </div>
  );
}
