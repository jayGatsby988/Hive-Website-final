'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Users, Calendar, BarChart3, Settings, Plus, Clock, Activity, ArrowUpRight, FileText, Building2 } from 'lucide-react'
import DashboardLayout from '@/components/layout/DashboardLayout'
import StatCard from '@/components/dashboard/StatCard'
import HiveCard from '@/components/common/HiveCard'
import HiveButton from '@/components/common/HiveButton'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganization } from '@/contexts/OrganizationContext'
import { usePermissions } from '@/components/common/ProtectedRoute'
import { organizationService, eventService, userService } from '@/lib/services'

interface AdminStats {
  totalMembers: number
  newMembers30d: number
  newMembers7d: number
  activeEvents: number
  upcomingEvents: number
  completedEvents: number
  totalVolunteerHours: number
  avgSignups: number
}

interface RecentActivity {
  id: string
  type: 'event_created' | 'member_joined'
  title: string
  description: string
  timestamp: string
  href?: string
}

export default function AdminDashboard() {
  const router = useRouter()
  const { user } = useAuth()
  const { selectedOrg, organizations, loading: orgLoading } = useOrganization()
  const { isAdmin } = usePermissions()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)

  const loadAdminData = useCallback(async () => {
    if (!selectedOrg) return
    try {
      setLoading(true)
      const [members, events, volunteerHours] = await Promise.all([
        organizationService.getMembers(selectedOrg.id),
        eventService.getByOrganization(selectedOrg.id),
        userService.getVolunteerHours(selectedOrg.id),
      ])

      const daysAgo = (n: number) => {
        const d = new Date()
        d.setDate(d.getDate() - n)
        return d
      }
      const totalVolunteerHours = Math.round(volunteerHours.reduce((s, h) => s + Number(h.hours || 0), 0) * 10) / 10
      const activeEvents = events.filter((e) => e.status === 'published' || e.status === 'in_progress')
      const completed = events.filter((e) => e.status === 'completed')
      const upcoming = events.filter((e) => e.status === 'published')

      setStats({
        totalMembers: members.length,
        newMembers30d: members.filter((m) => new Date(m.joined_at) > daysAgo(30)).length,
        newMembers7d: members.filter((m) => new Date(m.joined_at) > daysAgo(7)).length,
        activeEvents: activeEvents.length,
        upcomingEvents: upcoming.length,
        completedEvents: completed.length,
        totalVolunteerHours,
        avgSignups: events.length ? Math.round(events.reduce((s, e) => s + (e.signup_count || 0), 0) / events.length) : 0,
      })

      const activities: RecentActivity[] = [
        ...events.slice(0, 4).map((event) => ({
          id: `event-${event.id}`,
          type: 'event_created' as const,
          title: 'Event created',
          description: event.title,
          timestamp: event.created_at,
          href: `/organizations/${selectedOrg.id}/events/${event.id}`,
        })),
        ...members.slice(0, 4).map((member) => ({
          id: `member-${member.id}`,
          type: 'member_joined' as const,
          title: 'Member joined',
          description: (member as any).users?.name || (member as any).users?.[0]?.name || 'New member',
          timestamp: member.joined_at,
          href: `/organizations/${selectedOrg.id}/members`,
        })),
      ]
      setRecentActivity(activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 6))
    } catch (error) {
      console.error('Error loading admin data:', error)
    } finally {
      setLoading(false)
    }
  }, [selectedOrg])

  useEffect(() => {
    if (selectedOrg && isAdmin) loadAdminData()
    else if (!orgLoading) setLoading(false)
  }, [selectedOrg, isAdmin, orgLoading, loadAdminData])

  const firstName = (user?.name || '').split(' ')[0]

  const actions = selectedOrg ? (
    <HiveButton size="sm" variant="secondary" onClick={() => router.push(`/organizations/${selectedOrg.id}/events/create`)}>
      <Plus className="w-4 h-4" /> New event
    </HiveButton>
  ) : null

  if (loading || orgLoading) {
    return (
      <DashboardLayout userRole="admin" title="Dashboard">
        <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
          <span className="spinner" /> Loading your organization…
        </div>
      </DashboardLayout>
    )
  }

  if (!selectedOrg) {
    return (
      <DashboardLayout userRole="admin" title="Dashboard">
        <div className="max-w-xl">
          <p className="label-mono">Admin</p>
          <h2 className="display text-4xl mt-2">{organizations.length ? 'Pick an organization' : 'Set up your organization'}</h2>
          <p className="mt-4 text-ink-soft">
            {organizations.length
              ? 'Choose an organization from the sidebar to manage its events, members and hours.'
              : 'Create your organization to get a join code, then share it with your members.'}
          </p>
          <div className="mt-8 flex gap-3">
            <Link href="/organizations/create" className="h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold inline-flex items-center gap-2 hover:bg-ink-soft">
              <Building2 className="w-4 h-4" /> Create an organization
            </Link>
            <Link href="/organizations" className="h-11 px-5 rounded-full border border-line-strong text-sm font-semibold inline-flex items-center gap-2 hover:border-ink">
              Join with a code
            </Link>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (!isAdmin) {
    return (
      <DashboardLayout userRole="user" title="Dashboard">
        <p className="text-ink-soft">You are a member of {selectedOrg.name}, not an administrator.</p>
        <Link href="/dashboard/user" className="mt-4 inline-block font-semibold border-b border-ink/30 hover:border-ink">Go to your dashboard</Link>
      </DashboardLayout>
    )
  }

  const quick = [
    { icon: Calendar, label: 'Events', href: `/organizations/${selectedOrg.id}/events`, note: `${stats?.upcomingEvents ?? 0} upcoming` },
    { icon: Users, label: 'Members', href: `/organizations/${selectedOrg.id}/members`, note: `${stats?.totalMembers ?? 0} people` },
    { icon: BarChart3, label: 'Analytics', href: `/organizations/${selectedOrg.id}/analytics`, note: 'Hours and attendance' },
    { icon: FileText, label: 'Audit log', href: `/audit-log?org=${selectedOrg.id}`, note: 'Who changed what' },
    { icon: Settings, label: 'Settings', href: `/organizations/${selectedOrg.id}/settings`, note: 'Join code, roles' },
  ]

  return (
    <DashboardLayout userRole="admin" title="Dashboard" actions={actions}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-10">
        <p className="label-mono">{selectedOrg.name} · Admin</p>
        <h2 className="display text-4xl sm:text-5xl mt-2">{firstName ? `Welcome back, ${firstName}.` : 'Your organization, at a glance.'}</h2>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Members" value={stats?.totalMembers ?? 0} icon={Users} note={`${stats?.newMembers30d ?? 0} joined in the last 30 days`} />
        <StatCard title="Active events" value={stats?.activeEvents ?? 0} icon={Calendar} note={`${stats?.upcomingEvents ?? 0} upcoming`} delay={0.05} />
        <StatCard title="Volunteer hours" value={stats?.totalVolunteerHours ?? 0} icon={Clock} note={`${stats?.completedEvents ?? 0} events completed`} delay={0.1} />
        <StatCard title="Avg sign-ups" value={stats?.avgSignups ?? 0} icon={Activity} note={`${stats?.newMembers7d ?? 0} new members this week`} delay={0.15} />
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <HiveCard className="lg:col-span-2" delay={0.2}>
          <h3 className="display text-2xl mb-5">Manage</h3>
          <ul className="divide-y divide-line -my-2">
            {quick.map((q) => (
              <li key={q.label}>
                <Link href={q.href} className="group flex items-center gap-4 py-3">
                  <span className="w-9 h-9 rounded-full bg-paper-2 inline-flex items-center justify-center">
                    <q.icon className="w-4 h-4" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{q.label}</span>
                    <span className="block text-xs text-ink-mute">{q.note}</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-ink-mute group-hover:text-ink transition-colors" />
                </Link>
              </li>
            ))}
          </ul>
        </HiveCard>

        <HiveCard className="lg:col-span-3" delay={0.25}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="display text-2xl">Recent activity</h3>
            <Link href={`/audit-log?org=${selectedOrg.id}`} className="label-mono hover:text-ink">Full log</Link>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-sm text-ink-mute">Nothing yet. Create your first event or share the join code to get started.</p>
          ) : (
            <ul className="divide-y divide-line -my-3">
              {recentActivity.map((a) => (
                <li key={a.id}>
                  <Link href={a.href || '#'} className="group flex items-center gap-4 py-3">
                    <span className={`w-2 h-2 rounded-full ${a.type === 'event_created' ? 'bg-honey' : 'bg-ink'}`} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold truncate">{a.description}</span>
                      <span className="block text-xs text-ink-mute">{a.title}</span>
                    </span>
                    <span className="text-xs text-ink-mute tnum">{new Date(a.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </HiveCard>
      </div>
    </DashboardLayout>
  )
}
