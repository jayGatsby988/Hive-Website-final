'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Users, Calendar, Clock, Activity, Download, RefreshCw, ArrowUpRight } from 'lucide-react'
import { useOrganization } from '@/contexts/OrganizationContext'
import { organizationService, eventService, userService } from '@/lib/services'
import { supabase } from '@/lib/supabase'
import { VolunteerHours } from '@/lib/types'
import HiveCard from '@/components/common/HiveCard'
import HiveButton from '@/components/common/HiveButton'
import StatCard from '@/components/dashboard/StatCard'

interface AnalyticsData {
  totalMembers: number
  newMembers: number
  activeMembers: number
  inactiveMembers: number
  upcomingEvents: number
  ongoingEvents: number
  completedEvents: number
  cancelledEvents: number
  eventsInRange: number
  totalVolunteerHours: number
  hoursInRange: number
  totalAttendees: number
  averageAttendance: number
  /** Attendees ÷ capacity across events that set a capacity, as a percentage. */
  fillRate: number | null
  topVolunteers: Array<{ id: string; name: string; hours: number; entries: number }>
  eventTypes: Array<{ type: string; count: number; percentage: number }>
}

interface TimeRange {
  label: string
  value: string
  days: number
}

const TIME_RANGES: TimeRange[] = [
  { label: 'Last 7 days', value: '7d', days: 7 },
  { label: 'Last 30 days', value: '30d', days: 30 },
  { label: 'Last 3 months', value: '3m', days: 90 },
  { label: 'Last 6 months', value: '6m', days: 180 },
  { label: 'Last year', value: '1y', days: 365 },
]

const round1 = (n: number) => Math.round(n * 10) / 10

/**
 * Hours for one organization: rows stamped with the organization, plus rows
 * that only reference one of its events. De-duplicated by id.
 */
async function loadOrganizationHours(orgId: string, eventIds: string[]): Promise<VolunteerHours[]> {
  const byOrg = await supabase.from('volunteer_hours').select('*').eq('organization_id', orgId)
  if (byOrg.error) throw byOrg.error
  const rows = new Map<string, VolunteerHours>()
  ;(byOrg.data || []).forEach((h: VolunteerHours) => rows.set(h.id, h))
  if (eventIds.length > 0) {
    const byEvent = await supabase.from('volunteer_hours').select('*').in('event_id', eventIds)
    if (byEvent.error) throw byEvent.error
    ;(byEvent.data || []).forEach((h: VolunteerHours) => rows.set(h.id, h))
  }
  return Array.from(rows.values())
}

export default function AdminAnalytics() {
  const { selectedOrg, isAdmin } = useOrganization()
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [timeRange, setTimeRange] = useState<TimeRange>(TIME_RANGES[1])

  const loadAnalytics = useCallback(
    async (isRefresh = false) => {
      if (!selectedOrg) return

      try {
        if (isRefresh) setRefreshing(true)
        else setLoading(true)
        setError(null)

        const startDate = new Date()
        startDate.setDate(startDate.getDate() - timeRange.days)

        const [members, events] = await Promise.all([
          organizationService.getMembers(selectedOrg.id),
          eventService.getByOrganization(selectedOrg.id),
        ])

        const [volunteerHours, eventAttendees] = await Promise.all([
          loadOrganizationHours(
            selectedOrg.id,
            events.map((e) => e.id)
          ),
          Promise.all(
            events.map((event) =>
              eventService.getAttendees(event.id).then((attendees) => ({ eventId: event.id, attendees: attendees.length }))
            )
          ),
        ])

        const inRange = (d?: string) => !!d && new Date(d) >= startDate

        const completed = events.filter((e) => e.status === 'completed')
        const totalVolunteerHours = round1(volunteerHours.reduce((s, h) => s + Number(h.hours || 0), 0))
        const hoursInRange = round1(volunteerHours.filter((h) => inRange(h.date)).reduce((s, h) => s + Number(h.hours || 0), 0))

        const totalAttendees = eventAttendees.reduce((s, ea) => s + ea.attendees, 0)
        const averageAttendance = events.length ? Math.round(totalAttendees / events.length) : 0

        const withCapacity = events.filter((e) => (e.max_attendees || e.capacity || 0) > 0)
        const capacity = withCapacity.reduce((s, e) => s + (e.max_attendees || e.capacity || 0), 0)
        const attendeesWithCapacity = eventAttendees
          .filter((ea) => withCapacity.some((e) => e.id === ea.eventId))
          .reduce((s, ea) => s + ea.attendees, 0)
        const fillRate = capacity > 0 ? Math.min(100, Math.round((attendeesWithCapacity / capacity) * 100)) : null

        // Top volunteers by hours
        const perUser = new Map<string, { hours: number; entries: number }>()
        volunteerHours.forEach((h) => {
          const cur = perUser.get(h.user_id) || { hours: 0, entries: 0 }
          cur.hours += Number(h.hours || 0)
          cur.entries += 1
          perUser.set(h.user_id, cur)
        })
        const topIds = Array.from(perUser.entries())
          .sort((a, b) => b[1].hours - a[1].hours)
          .slice(0, 5)
        const memberNames = new Map<string, string>()
        members.forEach((m: any) => {
          const name = m.users?.name || m.users?.[0]?.name
          if (name) memberNames.set(m.user_id, name)
        })
        const topVolunteers = await Promise.all(
          topIds.map(async ([id, v]) => {
            let name = memberNames.get(id)
            if (!name) {
              const u = await userService.getById(id).catch(() => null)
              name = u?.name || 'Former member'
            }
            return { id, name, hours: round1(v.hours), entries: v.entries }
          })
        )

        // Event types
        const typeCounts = events.reduce((acc, event) => {
          const type = (event as any).category || event.event_type || 'Other'
          acc[type] = (acc[type] || 0) + 1
          return acc
        }, {} as Record<string, number>)
        const eventTypes = Object.entries(typeCounts)
          .map(([type, count]) => ({ type, count, percentage: events.length ? Math.round((count / events.length) * 100) : 0 }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 6)

        setData({
          totalMembers: members.length,
          newMembers: members.filter((m) => inRange(m.joined_at)).length,
          activeMembers: members.filter((m) => m.is_active).length,
          inactiveMembers: members.filter((m) => !m.is_active).length,
          upcomingEvents: events.filter((e) => e.status === 'published').length,
          ongoingEvents: events.filter((e) => e.status === 'in_progress').length,
          completedEvents: completed.length,
          cancelledEvents: events.filter((e) => e.status === 'cancelled').length,
          eventsInRange: events.filter((e) => inRange(e.date)).length,
          totalVolunteerHours,
          hoursInRange,
          totalAttendees,
          averageAttendance,
          fillRate,
          topVolunteers,
          eventTypes,
        })
      } catch (err: any) {
        console.error('Error loading analytics:', err)
        setError(err?.message || 'Could not load analytics.')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [selectedOrg, timeRange]
  )

  useEffect(() => {
    if (selectedOrg && isAdmin) {
      loadAnalytics()
    } else {
      setLoading(false)
    }
  }, [selectedOrg, isAdmin, loadAnalytics])

  const exportAnalytics = () => {
    if (!data || !selectedOrg) return

    const rows: Array<[string, string | number]> = [
      ['Metric', 'Value'],
      ['Organization', selectedOrg.name],
      ['Range', timeRange.label],
      ['Total members', data.totalMembers],
      [`New members (${timeRange.label})`, data.newMembers],
      ['Active members', data.activeMembers],
      ['Upcoming events', data.upcomingEvents],
      ['Events in progress', data.ongoingEvents],
      ['Completed events', data.completedEvents],
      ['Cancelled events', data.cancelledEvents],
      [`Events (${timeRange.label})`, data.eventsInRange],
      ['Total volunteer hours', data.totalVolunteerHours],
      [`Volunteer hours (${timeRange.label})`, data.hoursInRange],
      ['Total sign-ups', data.totalAttendees],
      ['Average sign-ups per event', data.averageAttendance],
      ['Fill rate (%)', data.fillRate ?? 'n/a'],
    ]
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
    const csv = rows.map((r) => r.map(escape).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `analytics-${selectedOrg.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  if (!selectedOrg) return null

  if (!isAdmin) {
    return (
      <div className="max-w-md">
        <p className="label-mono">{selectedOrg.name}</p>
        <h2 className="display text-3xl mt-2">Analytics are for administrators</h2>
        <p className="mt-3 text-ink-soft">Your own hours and events are on your stats page.</p>
        <Link
          href={`/organizations/${selectedOrg.id}/stats`}
          className="mt-6 inline-flex h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold items-center gap-2"
        >
          Your stats <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
        <span className="spinner" /> Counting members, events and hours…
      </div>
    )
  }

  const maxType = data ? Math.max(1, ...data.eventTypes.map((t) => t.count)) : 1
  const maxVolunteer = data ? Math.max(1, ...data.topVolunteers.map((v) => v.hours)) : 1

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-6"
      >
        <div>
          <p className="label-mono">{selectedOrg.name} · Admin</p>
          <h2 className="display text-4xl sm:text-5xl mt-2">Analytics</h2>
          <p className="mt-3 text-ink-soft max-w-xl">Membership, attendance and hours, counted from what members actually did.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="range">
            Time range
          </label>
          <select
            id="range"
            value={timeRange.value}
            onChange={(e) => {
              const range = TIME_RANGES.find((r) => r.value === e.target.value)
              if (range) setTimeRange(range)
            }}
            className="h-9 pl-3 pr-8 rounded-full bg-white text-ink text-sm border border-line-strong focus:outline-none focus:border-ink"
          >
            {TIME_RANGES.map((range) => (
              <option key={range.value} value={range.value}>
                {range.label}
              </option>
            ))}
          </select>
          <HiveButton variant="outline" size="sm" onClick={exportAnalytics} disabled={!data}>
            <Download className="w-4 h-4" /> Export CSV
          </HiveButton>
          <HiveButton variant="secondary" size="sm" loading={refreshing} onClick={() => loadAnalytics(true)}>
            <RefreshCw className="w-4 h-4" /> Refresh
          </HiveButton>
        </div>
      </motion.div>

      {error && (
        <p role="alert" className="text-sm rounded-xl px-4 py-3 border bg-red-50 border-red-200 text-red-800">
          {error}
        </p>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Members" value={data.totalMembers} icon={Users} note={`${data.newMembers} joined · ${timeRange.label.toLowerCase()}`} />
            <StatCard
              title="Events"
              value={data.upcomingEvents + data.ongoingEvents}
              icon={Calendar}
              note={`${data.completedEvents} completed · ${data.cancelledEvents} cancelled`}
              delay={0.05}
            />
            <StatCard
              title="Volunteer hours"
              value={data.totalVolunteerHours}
              icon={Clock}
              note={`${data.hoursInRange} · ${timeRange.label.toLowerCase()}`}
              delay={0.1}
            />
            <StatCard
              title="Sign-ups per event"
              value={data.averageAttendance}
              icon={Activity}
              note={data.fillRate === null ? `${data.totalAttendees} sign-ups in total` : `${data.fillRate}% of capacity filled`}
              delay={0.15}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <HiveCard delay={0.2}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="display text-2xl">Top volunteers</h3>
                <Link href={`/organizations/${selectedOrg.id}/hours`} className="label-mono hover:text-ink">
                  All hours
                </Link>
              </div>
              {data.topVolunteers.length === 0 ? (
                <p className="text-sm text-ink-mute">
                  No hours logged yet. Hours appear once members check in at events or log time themselves.
                </p>
              ) : (
                <ol className="space-y-4">
                  {data.topVolunteers.map((v, i) => (
                    <li key={v.id}>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="label-mono w-6 tnum">{String(i + 1).padStart(2, '0')}</span>
                        <span className="flex-1 font-semibold truncate">{v.name}</span>
                        <span className="text-ink-mute text-xs tnum">
                          {v.entries} {v.entries === 1 ? 'entry' : 'entries'}
                        </span>
                        <span className="display text-xl tnum w-16 text-right">{v.hours}h</span>
                      </div>
                      <div className="mt-2 ml-9 h-1 bg-paper-2 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-honey"
                          initial={{ width: 0 }}
                          animate={{ width: `${(v.hours / maxVolunteer) * 100}%` }}
                          transition={{ duration: 0.7, delay: 0.25 + i * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
                        />
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </HiveCard>

            <HiveCard delay={0.25}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="display text-2xl">Event types</h3>
                <Link href={`/organizations/${selectedOrg.id}/events`} className="label-mono hover:text-ink">
                  All events
                </Link>
              </div>
              {data.eventTypes.length === 0 ? (
                <p className="text-sm text-ink-mute">No events yet. Create one and its type will be counted here.</p>
              ) : (
                <ul className="space-y-4">
                  {data.eventTypes.map((t, i) => (
                    <li key={t.type}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold capitalize">{t.type.replace(/_/g, ' ')}</span>
                        <span className="text-ink-mute tnum">
                          {t.count} · {t.percentage}%
                        </span>
                      </div>
                      <div className="mt-2 h-1 bg-paper-2 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-ink"
                          initial={{ width: 0 }}
                          animate={{ width: `${(t.count / maxType) * 100}%` }}
                          transition={{ duration: 0.7, delay: 0.3 + i * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </HiveCard>
          </div>

          <HiveCard delay={0.3}>
            <h3 className="display text-2xl mb-5">Membership and attendance</h3>
            <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { l: 'Active members', v: data.activeMembers, n: `${data.inactiveMembers} inactive` },
                { l: `New · ${timeRange.label.toLowerCase()}`, v: data.newMembers, n: 'joined in this range' },
                { l: 'Total sign-ups', v: data.totalAttendees, n: 'across all events' },
                {
                  l: 'Capacity filled',
                  v: data.fillRate === null ? '—' : `${data.fillRate}%`,
                  n: data.fillRate === null ? 'no events set a capacity' : 'sign-ups ÷ capacity',
                },
              ].map((s) => (
                <div key={s.l} className="rounded-xl border border-line p-4">
                  <dt className="label-mono">{s.l}</dt>
                  <dd className="display text-3xl mt-2 tnum">{s.v}</dd>
                  <dd className="text-xs text-ink-mute mt-1">{s.n}</dd>
                </div>
              ))}
            </dl>
          </HiveCard>
        </>
      )}
    </div>
  )
}
