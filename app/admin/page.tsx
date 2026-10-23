'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Plus, Users, Calendar, Settings, FileText, BarChart3, Clock, ArrowUpRight, Building2, Shield } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import StatCard from '@/components/dashboard/StatCard';
import HiveCard from '@/components/common/HiveCard';
import HiveButton from '@/components/common/HiveButton';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/contexts/OrganizationContext';
import { organizationService, eventService, userService } from '@/lib/services';
import { Event } from '@/lib/types';

interface Counts {
  members: number;
  upcoming: number;
  live: number;
  hours: number;
}

/**
 * The admin panel: a hub of the real administration tools, with live counts
 * for the selected organization. Every action here leads to a page that works.
 */
export default function AdminPanel() {
  const router = useRouter();
  const { user } = useAuth();
  const { selectedOrg, organizations, isAdmin, loading: orgLoading } = useOrganization();
  const [counts, setCounts] = useState<Counts | null>(null);
  const [liveEvents, setLiveEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!selectedOrg) return;
    try {
      setLoading(true);
      setError(null);
      const [members, events, hours] = await Promise.all([
        organizationService.getMembers(selectedOrg.id),
        eventService.getByOrganization(selectedOrg.id),
        userService.getVolunteerHours(selectedOrg.id),
      ]);
      const live = events.filter((e) => e.status === 'in_progress');
      setLiveEvents(live);
      setCounts({
        members: members.length,
        upcoming: events.filter((e) => e.status === 'published').length,
        live: live.length,
        hours: Math.round(hours.reduce((s, h) => s + Number(h.hours || 0), 0) * 10) / 10,
      });
    } catch (err: any) {
      console.error('Error loading admin panel:', err);
      setError(err?.message || 'Could not load the organization’s numbers.');
    } finally {
      setLoading(false);
    }
  }, [selectedOrg]);

  useEffect(() => {
    if (selectedOrg && isAdmin) load();
    else if (!orgLoading) setLoading(false);
  }, [selectedOrg, isAdmin, orgLoading, load]);

  if (loading || orgLoading) {
    return (
      <DashboardLayout userRole="admin" title="Admin">
        <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
          <span className="spinner" /> Loading your organization…
        </div>
      </DashboardLayout>
    );
  }

  if (!selectedOrg) {
    return (
      <DashboardLayout userRole="admin" title="Admin">
        <div className="max-w-xl">
          <p className="label-mono">Admin</p>
          <h2 className="display text-4xl mt-2">{organizations.length ? 'Pick an organization' : 'Set up your organization'}</h2>
          <p className="mt-4 text-ink-soft">
            {organizations.length
              ? 'Choose an organization from the sidebar to manage its events, members and settings.'
              : 'Create your organization to get a join code, then share it with your members.'}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/organizations/create" className="h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold inline-flex items-center gap-2 hover:bg-ink-soft">
              <Building2 className="w-4 h-4" /> Create an organization
            </Link>
            <Link href="/organizations" className="h-11 px-5 rounded-full border border-line-strong text-sm font-semibold inline-flex items-center gap-2 hover:border-ink">
              Join with a code
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!isAdmin) {
    return (
      <DashboardLayout userRole="user" title="Admin">
        <div className="max-w-md">
          <p className="label-mono">{selectedOrg.name}</p>
          <h2 className="display text-3xl mt-2">You are a member here, not an organizer</h2>
          <p className="mt-3 text-ink-soft">Ask an administrator of {selectedOrg.name} to make you one if you need to manage events or members.</p>
          <Link href="/dashboard/user" className="mt-6 inline-flex h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold items-center">
            Go to your dashboard
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const tools = [
    { icon: Calendar, label: 'Events', note: 'Publish, start and end events', href: `/organizations/${selectedOrg.id}/events` },
    { icon: Users, label: 'Members', note: 'Access levels, pauses, CSV export', href: `/organizations/${selectedOrg.id}/members` },
    { icon: Clock, label: 'Volunteer hours', note: 'Hours recorded at check-out', href: `/organizations/${selectedOrg.id}/hours` },
    { icon: BarChart3, label: 'Analytics', note: 'Attendance and hours over time', href: `/organizations/${selectedOrg.id}/analytics` },
    { icon: FileText, label: 'Audit log', note: 'Who changed what, and when', href: `/audit-log?org=${selectedOrg.id}` },
    { icon: Settings, label: 'Settings', note: 'Join code, details and roles', href: `/organizations/${selectedOrg.id}/settings` },
  ];

  const actions = (
    <HiveButton size="sm" variant="secondary" onClick={() => router.push(`/organizations/${selectedOrg.id}/events/create`)}>
      <Plus className="w-4 h-4" /> New event
    </HiveButton>
  );

  return (
    <DashboardLayout userRole="admin" title="Admin" actions={actions}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-10">
        <p className="label-mono">{selectedOrg.name} · Admin</p>
        <h2 className="display text-4xl sm:text-5xl mt-2">Run {selectedOrg.name}.</h2>
        <p className="mt-3 text-ink-soft max-w-2xl">Everything an organizer needs, in one place. The numbers are live.</p>
      </motion.div>

      {error && (
        <p role="alert" className="mb-6 text-sm rounded-xl px-4 py-3 bg-red-50 border border-red-200 text-red-800">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Members" value={counts?.members ?? 0} icon={Users} note={`in ${selectedOrg.name}`} />
        <StatCard title="Upcoming events" value={counts?.upcoming ?? 0} icon={Calendar} note="published, not started" delay={0.05} />
        <StatCard title="Live now" value={counts?.live ?? 0} icon={Shield} note={counts?.live ? 'check-ins are open' : 'no event running'} delay={0.1} />
        <StatCard title="Volunteer hours" value={counts?.hours ?? 0} icon={Clock} note="recorded so far" delay={0.15} />
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <HiveCard className="lg:col-span-3" delay={0.2}>
          <h3 className="display text-2xl mb-5">Tools</h3>
          <ul className="divide-y divide-line -my-2">
            {tools.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="group flex items-center gap-4 py-3">
                  <span className="w-9 h-9 rounded-full bg-paper-2 inline-flex items-center justify-center">
                    <t.icon className="w-4 h-4" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{t.label}</span>
                    <span className="block text-xs text-ink-mute">{t.note}</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-ink-mute group-hover:text-ink transition-colors" />
                </Link>
              </li>
            ))}
          </ul>
        </HiveCard>

        <HiveCard className="lg:col-span-2" delay={0.25}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="display text-2xl">Live events</h3>
            <Link href={`/organizations/${selectedOrg.id}/events`} className="label-mono hover:text-ink">
              All events
            </Link>
          </div>
          {liveEvents.length === 0 ? (
            <div>
              <p className="text-sm text-ink-soft">Nothing is running right now. Start an upcoming event from its page when volunteers arrive, and check-ins open.</p>
              {(counts?.upcoming ?? 0) === 0 && (
                <HiveButton size="sm" className="mt-5" onClick={() => router.push(`/organizations/${selectedOrg.id}/events/create`)}>
                  <Plus className="w-4 h-4" /> Create an event
                </HiveButton>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-line -my-3">
              {liveEvents.map((e) => (
                <li key={e.id}>
                  <Link href={`/organizations/${selectedOrg.id}/events/${e.id}`} className="group flex items-center gap-3 py-3">
                    <span className="w-2 h-2 rounded-full bg-honey shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold truncate">{e.title}</span>
                      <span className="block text-xs text-ink-mute tnum">
                        {e.signup_count || 0}
                        {e.max_attendees ? ` / ${e.max_attendees}` : ''} signed up
                      </span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-ink-mute group-hover:text-ink transition-colors" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </HiveCard>
      </div>

      {user?.role === 'super_admin' && (
        <p className="mt-8 text-sm text-ink-mute">
          You are a super admin.{' '}
          <Link href="/super-admin" className="text-ink border-b border-ink/30 hover:border-ink">
            Manage administrators and organizations
          </Link>
          .
        </p>
      )}
    </DashboardLayout>
  );
}
