'use client'

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { X, Save, Send, Check } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganization } from '@/contexts/OrganizationContext'
import { eventService, roleService } from '@/lib/services'
import HiveCard from '@/components/common/HiveCard'
import HiveButton from '@/components/common/HiveButton'
import HiveInput from '@/components/common/HiveInput'

interface EventFormData {
  title: string
  description: string
  date: string
  time: string
  end_time?: string
  location?: string
  address?: string
  capacity: number
  max_attendees: number
  status: 'draft' | 'published'
  event_type: string
  is_private: boolean
  requires_approval: boolean
  tags: string[]
  registration_deadline?: string
  allowed_roles: string[]
}

const fieldClass =
  'w-full px-4 rounded-xl bg-white text-ink text-sm border border-line-strong placeholder:text-ink-mute transition-[border-color,box-shadow] duration-200 focus:outline-none focus:border-ink focus:shadow-hive-glow'

const EVENT_TYPES = [
  { value: 'volunteer', label: 'Volunteer work' },
  { value: 'fundraising', label: 'Fundraising' },
  { value: 'community', label: 'Community service' },
  { value: 'education', label: 'Educational' },
  { value: 'social', label: 'Social event' },
  { value: 'other', label: 'Other' },
]

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-paper-2 cursor-pointer">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-ink-mute mt-0.5">{hint}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-5 h-5 shrink-0 rounded accent-ink" />
    </label>
  )
}

export default function AdminEventCreation() {
  const router = useRouter()
  const { user } = useAuth()
  const { selectedOrg, isAdmin } = useOrganization()
  const [loading, setLoading] = useState<'draft' | 'published' | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Partial<Record<keyof EventFormData, string>>>({})
  const [availableRoles, setAvailableRoles] = useState<Array<{ id: string; role_name: string }>>([])
  const [rolesError, setRolesError] = useState<string | null>(null)
  const [tagDraft, setTagDraft] = useState('')

  const [formData, setFormData] = useState<EventFormData>({
    title: '',
    description: '',
    date: '',
    time: '',
    end_time: '',
    location: '',
    address: '',
    capacity: 50,
    max_attendees: 50,
    status: 'draft',
    event_type: 'volunteer',
    is_private: false,
    requires_approval: false,
    tags: [],
    registration_deadline: '',
    allowed_roles: ['everyone'],
  })

  // Load available roles
  useEffect(() => {
    if (selectedOrg) {
      roleService
        .getOrganizationRoles(selectedOrg.id)
        .then((roles) => setAvailableRoles(roles))
        .catch((err) => {
          console.error('Failed to load roles:', err)
          setRolesError('Roles could not be loaded, so this event will be visible to everyone.')
        })
    }
  }, [selectedOrg])

  if (!isAdmin || !selectedOrg || !user) {
    return (
      <div className="max-w-md">
        <p className="label-mono">Events</p>
        <h2 className="display text-3xl mt-2">Only organizers can create events</h2>
        <p className="mt-3 text-ink-soft">Ask an administrator of this organization to add the event, or to make you an organizer.</p>
        {selectedOrg && (
          <Link
            href={`/organizations/${selectedOrg.id}/events`}
            className="mt-6 inline-flex h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold items-center"
          >
            Back to events
          </Link>
        )}
      </div>
    )
  }

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof EventFormData, string>> = {}

    if (!formData.title.trim()) newErrors.title = 'Give the event a title.'
    if (!formData.description.trim()) newErrors.description = 'Add a short description.'
    if (!formData.date) newErrors.date = 'Pick a date.'
    if (!formData.time) newErrors.time = 'Pick a start time.'
    if (formData.max_attendees < 1) newErrors.max_attendees = 'Allow at least one attendee.'

    if (formData.date && formData.time) {
      const startDateTime = new Date(`${formData.date}T${formData.time}`)
      if (startDateTime < new Date()) {
        newErrors.date = 'The event cannot start in the past.'
      }
    }

    if (formData.end_time && formData.date && formData.time) {
      const startDateTime = new Date(`${formData.date}T${formData.time}`)
      const endDateTime = new Date(`${formData.date}T${formData.end_time}`)
      if (endDateTime <= startDateTime) {
        newErrors.end_time = 'The end time must be after the start.'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (status: 'draft' | 'published') => {
    setSubmitError(null)
    if (!validateForm()) return

    try {
      setLoading(status)

      const eventData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        date: formData.date,
        time: formData.time,
        end_time: formData.end_time || undefined,
        location: formData.location || undefined,
        address: formData.address || undefined,
        capacity: formData.max_attendees,
        max_attendees: formData.max_attendees,
        status: status,
        event_type: formData.event_type,
        is_private: formData.is_private,
        requires_approval: formData.requires_approval,
        organization_id: selectedOrg.id,
        created_by: user.id,
        tags: formData.tags || [],
        registration_deadline: formData.registration_deadline || undefined,
        allowed_roles: formData.allowed_roles.length > 0 ? formData.allowed_roles : ['everyone'],
        signup_count: 0,
        is_active: true,
        start_type: 'manual' as const,
        auto_start_enabled: false,
      }

      await eventService.create(eventData)
      router.push(`/organizations/${selectedOrg.id}/events`)
    } catch (error: any) {
      console.error('Error creating event:', error)
      setSubmitError(error?.message || 'The event could not be saved. Check the fields and try again.')
      setLoading(null)
    }
  }

  const addTag = (tag: string) => {
    const clean = tag.trim()
    if (clean && !formData.tags.includes(clean)) {
      setFormData((prev) => ({ ...prev, tags: [...prev.tags, clean] }))
    }
    setTagDraft('')
  }

  const removeTag = (tagToRemove: string) => {
    setFormData((prev) => ({ ...prev, tags: prev.tags.filter((tag) => tag !== tagToRemove) }))
  }

  const everyone = formData.allowed_roles.includes('everyone')

  const toggleRole = (roleName: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      allowed_roles: checked
        ? [...prev.allowed_roles.filter((r) => r !== 'everyone'), roleName]
        : prev.allowed_roles.filter((r) => r !== roleName),
    }))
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
          <p className="label-mono">{selectedOrg.name} · Events</p>
          <h2 className="display text-3xl sm:text-4xl mt-2">New event</h2>
          <p className="mt-2 text-ink-soft">Save it as a draft to keep working, or publish it so members can sign up.</p>
        </div>
        <HiveButton variant="ghost" onClick={() => router.push(`/organizations/${selectedOrg.id}/events`)} disabled={!!loading}>
          Cancel
        </HiveButton>
      </motion.div>

      <form
        className="grid lg:grid-cols-12 gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          handleSubmit('published')
        }}
      >
        <div className="lg:col-span-8 space-y-6">
          <HiveCard>
            <div className="space-y-5">
              <div>
                <h3 className="display text-2xl">Basics</h3>
                <p className="text-sm text-ink-mute mt-1">What members will read first.</p>
              </div>
              <HiveInput
                label="Title"
                value={formData.title}
                onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. Saturday park clean-up"
                error={errors.title}
              />
              <div>
                <label htmlFor="description" className="label-mono block mb-2">
                  Description
                </label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="What will volunteers do, and what should they bring?"
                  rows={4}
                  aria-invalid={!!errors.description}
                  className={`${fieldClass} py-3 resize-none ${errors.description ? 'border-red-400 focus:border-red-500' : ''}`}
                />
                {errors.description && <p className="mt-2 text-xs text-red-700">{errors.description}</p>}
              </div>
              <div>
                <label htmlFor="event_type" className="label-mono block mb-2">
                  Type
                </label>
                <select
                  id="event_type"
                  value={formData.event_type}
                  onChange={(e) => setFormData((prev) => ({ ...prev, event_type: e.target.value }))}
                  className={`${fieldClass} h-11`}
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </HiveCard>

          <HiveCard delay={0.05}>
            <div className="space-y-5">
              <div>
                <h3 className="display text-2xl">When and where</h3>
                <p className="text-sm text-ink-mute mt-1">Times are in your local time zone.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <HiveInput label="Date" type="date" value={formData.date} onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))} error={errors.date} />
                <HiveInput label="Starts" type="time" value={formData.time} onChange={(e) => setFormData((prev) => ({ ...prev, time: e.target.value }))} error={errors.time} />
                <HiveInput
                  label="Ends"
                  type="time"
                  value={formData.end_time || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, end_time: e.target.value }))}
                  error={errors.end_time}
                  hint={errors.end_time ? undefined : 'Optional'}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <HiveInput
                  label="Location"
                  value={formData.location || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                  placeholder="e.g. Riverside Park"
                />
                <HiveInput
                  label="Address"
                  value={formData.address || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder="Street, city"
                />
              </div>
            </div>
          </HiveCard>

          <HiveCard delay={0.1}>
            <div className="space-y-5">
              <div>
                <h3 className="display text-2xl">Capacity and sign-ups</h3>
                <p className="text-sm text-ink-mute mt-1">How many people can join, and how.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <HiveInput
                  label="Max attendees"
                  type="number"
                  min={1}
                  value={formData.max_attendees}
                  onChange={(e) => setFormData((prev) => ({ ...prev, max_attendees: parseInt(e.target.value) || 0 }))}
                  error={errors.max_attendees}
                  className="tnum"
                />
                <HiveInput
                  label="Registration deadline"
                  type="date"
                  value={formData.registration_deadline || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, registration_deadline: e.target.value }))}
                  hint="Optional"
                />
              </div>
              <div className="space-y-3">
                <Toggle
                  label="Private event"
                  hint="Hidden from members who are not allowed to see it."
                  checked={formData.is_private}
                  onChange={(v) => setFormData((prev) => ({ ...prev, is_private: v }))}
                />
                <Toggle
                  label="Requires approval"
                  hint="You confirm each sign-up before it counts."
                  checked={formData.requires_approval}
                  onChange={(v) => setFormData((prev) => ({ ...prev, requires_approval: v }))}
                />
              </div>
              <div>
                <label htmlFor="tags" className="label-mono block mb-2">
                  Tags
                </label>
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {formData.tags.map((tag) => (
                      <span key={tag} className="inline-flex items-center gap-1 pl-3 pr-1.5 h-8 bg-paper-2 text-ink-soft rounded-full text-sm">
                        {tag}
                        <button type="button" onClick={() => removeTag(tag)} aria-label={`Remove ${tag}`} className="w-5 h-5 rounded-full inline-flex items-center justify-center hover:bg-paper-3 hover:text-ink">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <HiveInput
                  id="tags"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  placeholder="Type a tag and press Enter"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addTag(tagDraft)
                    }
                  }}
                  onBlur={() => tagDraft.trim() && addTag(tagDraft)}
                />
              </div>
            </div>
          </HiveCard>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <HiveCard delay={0.15}>
            <div className="space-y-4">
              <div>
                <h3 className="display text-2xl">Who can see it</h3>
                <p className="text-sm text-ink-mute mt-1">Limit the event to members with certain roles, or show it to everyone.</p>
              </div>

              <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${everyone ? 'border-ink bg-paper-2' : 'border-line hover:border-line-strong'}`}>
                <input
                  type="checkbox"
                  checked={everyone}
                  onChange={(e) => setFormData((prev) => ({ ...prev, allowed_roles: e.target.checked ? ['everyone'] : [] }))}
                  className="w-4 h-4 rounded accent-ink"
                />
                <span>
                  <span className="block text-sm font-semibold">Everyone</span>
                  <span className="block text-xs text-ink-mute">All members of {selectedOrg.name}</span>
                </span>
              </label>

              {!everyone && (
                <div className="space-y-2">
                  {availableRoles.map((role) => {
                    const on = formData.allowed_roles.includes(role.role_name)
                    return (
                      <label
                        key={role.id}
                        className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${on ? 'border-ink bg-paper-2' : 'border-line hover:border-line-strong'}`}
                      >
                        <input type="checkbox" checked={on} onChange={(e) => toggleRole(role.role_name, e.target.checked)} className="w-4 h-4 rounded accent-ink" />
                        <span className="text-sm font-semibold capitalize">{role.role_name}</span>
                        {on && <Check className="w-4 h-4 ml-auto text-ink" />}
                      </label>
                    )
                  })}
                  {availableRoles.length === 0 && !rolesError && (
                    <p className="text-sm text-ink-mute">
                      No roles exist yet, so the event will be visible to everyone.{' '}
                      <Link href={`/organizations/${selectedOrg.id}/settings`} className="font-semibold text-ink border-b border-ink/30 hover:border-ink">
                        Create roles in settings
                      </Link>
                      .
                    </p>
                  )}
                  {availableRoles.length > 0 && formData.allowed_roles.length === 0 && (
                    <p className="text-xs text-ink-mute">Pick at least one role, or the event will be visible to everyone.</p>
                  )}
                </div>
              )}
              {rolesError && (
                <p role="alert" className="text-xs text-red-700">
                  {rolesError}
                </p>
              )}
            </div>
          </HiveCard>

          <HiveCard delay={0.2}>
            <div className="space-y-3">
              {submitError && (
                <p role="alert" className="text-sm rounded-xl px-4 py-3 bg-red-50 border border-red-200 text-red-800">
                  {submitError}
                </p>
              )}
              <HiveButton type="submit" className="w-full" loading={loading === 'published'} disabled={!!loading}>
                <Send className="w-4 h-4" /> Publish event
              </HiveButton>
              <HiveButton type="button" variant="outline" className="w-full" onClick={() => handleSubmit('draft')} loading={loading === 'draft'} disabled={!!loading}>
                <Save className="w-4 h-4" /> Save as draft
              </HiveButton>
              <p className="text-xs text-ink-mute text-center">Drafts are only visible to organizers.</p>
            </div>
          </HiveCard>
        </div>
      </form>
    </div>
  )
}
