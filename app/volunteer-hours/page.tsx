'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Clock, Calendar, Plus, Pencil, Trash2, Check } from 'lucide-react'
import DashboardLayout from '@/components/layout/DashboardLayout'
import HiveCard from '@/components/common/HiveCard'
import HiveButton from '@/components/common/HiveButton'
import HiveInput from '@/components/common/HiveInput'
import HiveModal from '@/components/common/HiveModal'
import StatCard from '@/components/dashboard/StatCard'
import { ProtectedRoute } from '@/components/common/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganization } from '@/contexts/OrganizationContext'
import { volunteerHoursService, eventService } from '@/lib/services'
import { VolunteerHours, Event } from '@/lib/types'

type Notice = { kind: 'ok' | 'error'; text: string } | null

const round1 = (n: number) => Math.round(n * 10) / 10

const fieldClass =
  'w-full px-4 py-3 rounded-xl bg-white text-ink text-sm border border-line-strong placeholder:text-ink-mute focus:outline-none focus:border-ink focus:shadow-hive-glow'

function fmtDate(d: string) {
  if (!d) return ''
  const dt = new Date(d.length <= 10 ? d + 'T00:00:00' : d)
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

function statusOf(h: VolunteerHours): 'approved' | 'pending' | 'rejected' {
  if (h.status === 'rejected') return 'rejected'
  if (h.status === 'pending' || h.is_approved === false) return 'pending'
  return 'approved'
}

const statusChip = {
  approved: 'bg-ink text-paper',
  pending: 'bg-paper-2 text-ink-soft',
  rejected: 'border border-red-200 text-red-700',
}

export default function VolunteerHoursPage() {
  const { user } = useAuth()
  const { selectedOrg } = useOrganization()
  const [volunteerHours, setVolunteerHours] = useState<VolunteerHours[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editingHour, setEditingHour] = useState<VolunteerHours | null>(null)
  const [formData, setFormData] = useState({
    date: '',
    hours: '',
    description: '',
    event_id: '',
    organization_id: '',
  })

  const loadData = useCallback(async () => {
    if (!user) return

    try {
      setLoading(true)
      setLoadError(null)

      const hours = await volunteerHoursService.getUserHours(user.id)
      setVolunteerHours(hours)

      if (selectedOrg) {
        const orgEvents = await eventService.getByOrganization(selectedOrg.id)
        setEvents(orgEvents)
      } else {
        setEvents([])
      }
    } catch (error: any) {
      console.error('Error loading data:', error)
      setLoadError(error?.message || 'Could not load your volunteer hours.')
    } finally {
      setLoading(false)
    }
  }, [selectedOrg, user])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setFormError(null)

    const parsed = parseFloat(formData.hours)
    if (isNaN(parsed) || parsed <= 0) {
      setFormError('Enter the number of hours, for example 2.5.')
      return
    }

    try {
      setSaving(true)
      const hourData = {
        user_id: user.id,
        date: formData.date,
        hours: parsed,
        description: formData.description.trim(),
        event_id: formData.event_id || undefined,
        organization_id: formData.organization_id || selectedOrg?.id || undefined,
        status: 'pending',
      }

      if (editingHour) {
        await volunteerHoursService.updateHours(editingHour.id, hourData)
      } else {
        await volunteerHoursService.addHours(hourData)
      }

      await loadData()
      resetForm()
      setNotice({ kind: 'ok', text: editingHour ? 'Entry updated.' : `${parsed} hour${parsed === 1 ? '' : 's'} logged. An organizer will review it.` })
    } catch (error: any) {
      console.error('Error saving volunteer hours:', error)
      setFormError(error?.message || 'Could not save this entry. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (hour: VolunteerHours) => {
    setEditingHour(hour)
    setFormError(null)
    setFormData({
      date: hour.date,
      hours: hour.hours.toString(),
      description: hour.description || '',
      event_id: hour.event_id || '',
      organization_id: hour.organization_id || '',
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (hourId: string) => {
    if (!confirm('Delete this entry? This cannot be undone.')) return

    try {
      setDeletingId(hourId)
      setNotice(null)
      await volunteerHoursService.deleteHours(hourId)
      await loadData()
      setNotice({ kind: 'ok', text: 'Entry deleted.' })
    } catch (error: any) {
      console.error('Error deleting volunteer hours:', error)
      setNotice({ kind: 'error', text: error?.message || 'Could not delete this entry.' })
    } finally {
      setDeletingId(null)
    }
  }

  const resetForm = () => {
    setFormData({ date: '', hours: '', description: '', event_id: '', organization_id: '' })
    setEditingHour(null)
    setFormError(null)
    setIsModalOpen(false)
  }

  const openNew = () => {
    setEditingHour(null)
    setFormError(null)
    setFormData({ date: new Date().toISOString().slice(0, 10), hours: '', description: '', event_id: '', organization_id: '' })
    setIsModalOpen(true)
  }

  const now = new Date()
  const sum = (rows: VolunteerHours[]) => round1(rows.reduce((s, r) => s + Number(r.hours || 0), 0))
  const totalHours = sum(volunteerHours)
  const thisMonthHours = sum(
    volunteerHours.filter((h) => {
      const d = new Date(h.date)
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
  )
  const thisYearHours = sum(volunteerHours.filter((h) => new Date(h.date).getFullYear() === now.getFullYear()))
  const pendingCount = volunteerHours.filter((h) => statusOf(h) === 'pending').length

  const sorted = [...volunteerHours].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const actions = (
    <HiveButton size="sm" variant="secondary" onClick={openNew}>
      <Plus className="w-4 h-4" /> Log hours
    </HiveButton>
  )

  if (loading) {
    return (
      <DashboardLayout title="Volunteer hours">
        <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
          <span className="spinner" /> Loading your hours…
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Volunteer hours" actions={actions}>
      <ProtectedRoute>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-10">
          <p className="label-mono">Your record</p>
          <h2 className="display text-4xl sm:text-5xl mt-2">Volunteer hours</h2>
          <p className="mt-3 text-ink-soft max-w-xl">
            Time recorded when you check in at events, plus anything you log yourself. Organizers approve logged entries.
          </p>
        </motion.div>

        {loadError && (
          <p role="alert" className="mb-6 text-sm rounded-xl px-4 py-3 border bg-red-50 border-red-200 text-red-800">
            {loadError}
          </p>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <StatCard title="Hours total" value={totalHours} icon={Clock} note={pendingCount ? `${pendingCount} awaiting approval` : 'all approved'} />
          <StatCard title="This month" value={thisMonthHours} icon={Calendar} note={now.toLocaleDateString(undefined, { month: 'long' })} delay={0.05} />
          <StatCard title="This year" value={thisYearHours} icon={Check} note={String(now.getFullYear())} delay={0.1} />
        </div>

        {notice && (
          <p
            role={notice.kind === 'error' ? 'alert' : 'status'}
            className={`mb-6 text-sm rounded-xl px-4 py-3 border ${
              notice.kind === 'ok' ? 'bg-honey-soft border-honey/40 text-ink' : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {notice.text}
          </p>
        )}

        <HiveCard delay={0.15}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="display text-2xl">Entries</h3>
            <span className="label-mono tnum">{volunteerHours.length} total</span>
          </div>

          {sorted.length === 0 ? (
            <div className="py-6">
              <p className="text-sm text-ink-soft">No hours yet.</p>
              <p className="text-sm text-ink-mute mt-1">
                Check in at an event and your time is recorded automatically, or log hours you volunteered on your own.
              </p>
              <HiveButton variant="outline" size="sm" className="mt-4" onClick={openNew}>
                <Plus className="w-4 h-4" /> Log your first hours
              </HiveButton>
            </div>
          ) : (
            <ul className="divide-y divide-line -my-3">
              {sorted.map((hour) => {
                const status = statusOf(hour)
                const eventTitle = (hour as any).events?.title as string | undefined
                const orgName = (hour as any).organizations?.name as string | undefined
                return (
                  <li key={hour.id} className="py-4 flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold truncate">
                          {hour.description || hour.notes || eventTitle || (hour.event_id ? 'Event volunteering' : 'Logged hours')}
                        </p>
                        <span className={`px-2 py-0.5 rounded-full text-2xs font-semibold uppercase tracking-wider ${statusChip[status]}`}>
                          {status}
                        </span>
                      </div>
                      <p className="text-xs text-ink-mute mt-1 tnum">
                        {fmtDate(hour.date)}
                        {eventTitle && hour.description ? ` · ${eventTitle}` : ''}
                        {orgName ? ` · ${orgName}` : hour.organization_id ? '' : ' · independent'}
                      </p>
                    </div>
                    <span className="display text-xl tnum shrink-0">{round1(Number(hour.hours || 0))}h</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleEdit(hour)}
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center text-ink-mute hover:text-ink hover:bg-paper-2 transition-colors"
                        aria-label="Edit entry"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(hour.id)}
                        disabled={deletingId === hour.id}
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center text-ink-mute hover:text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50"
                        aria-label="Delete entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </HiveCard>

        <HiveModal
          isOpen={isModalOpen}
          onClose={resetForm}
          title={editingHour ? 'Edit entry' : 'Log hours'}
          description={editingHour ? 'Changes go back to an organizer for approval.' : 'An organizer reviews logged hours before they count.'}
          size="sm"
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <HiveInput
                label="Date"
                type="date"
                value={formData.date}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                required
              />
              <HiveInput
                label="Hours"
                type="number"
                step="0.25"
                min="0.25"
                placeholder="2.5"
                value={formData.hours}
                onChange={(e) => setFormData((prev) => ({ ...prev, hours: e.target.value }))}
                required
              />
            </div>

            <div>
              <label htmlFor="hours-description" className="label-mono block mb-2">
                What you did
              </label>
              <textarea
                id="hours-description"
                className={`${fieldClass} resize-none`}
                placeholder="A sentence is enough"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                required
              />
            </div>

            {selectedOrg && (
              <div>
                <label htmlFor="hours-event" className="label-mono block mb-2">
                  Event <span className="normal-case tracking-normal">(optional)</span>
                </label>
                <select
                  id="hours-event"
                  className={fieldClass}
                  value={formData.event_id}
                  onChange={(e) => setFormData((prev) => ({ ...prev, event_id: e.target.value }))}
                >
                  <option value="">Not tied to an event</option>
                  {events.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.title} · {fmtDate(event.date)}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-ink-mute">Logged under {selectedOrg.name}.</p>
              </div>
            )}

            {formError && (
              <p role="alert" className="text-sm rounded-xl px-4 py-3 border bg-red-50 border-red-200 text-red-800">
                {formError}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
              <HiveButton type="button" variant="outline" onClick={resetForm}>
                Cancel
              </HiveButton>
              <HiveButton type="submit" variant="secondary" loading={saving}>
                {editingHour ? 'Save changes' : 'Log hours'}
              </HiveButton>
            </div>
          </form>
        </HiveModal>
      </ProtectedRoute>
    </DashboardLayout>
  )
}
