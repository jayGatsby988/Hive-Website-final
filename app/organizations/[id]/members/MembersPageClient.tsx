'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Users, Search, Shield, Clock, UserCheck, Download, RefreshCw, Trash2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganization } from '@/contexts/OrganizationContext'
import { organizationService, userService, roleService } from '@/lib/services'
import { supabase } from '@/lib/supabase'
import { OrganizationMember } from '@/lib/types'
import StatCard from '@/components/dashboard/StatCard'
import HiveButton from '@/components/common/HiveButton'
import HiveInput from '@/components/common/HiveInput'

interface Member extends OrganizationMember {
  user?: {
    id: string
    name: string
    email: string
    avatar_url?: string
    phone?: string
    created_at: string
  }
  volunteer_hours?: number
  events_attended?: number
  last_active?: string
  roles?: string[] // Role names from user_organization_roles
}

interface MemberFilters {
  search: string
  role: 'all' | 'admin' | 'member'
  status: 'all' | 'active' | 'inactive'
  sortBy: 'name' | 'joined_at' | 'role' | 'volunteer_hours'
  sortOrder: 'asc' | 'desc'
}

type Notice = { kind: 'ok' | 'error'; text: string } | null

const selectClass =
  'h-11 px-4 rounded-xl bg-white text-ink text-sm border border-line-strong transition-[border-color,box-shadow] duration-200 focus:outline-none focus:border-ink focus:shadow-hive-glow'

const csvCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`

export default function MembersPageClient() {
  const { user } = useAuth()
  const { selectedOrg, isAdmin, canManageMembers } = useOrganization()
  const [members, setMembers] = useState<Member[]>([])
  const [filteredMembers, setFilteredMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<Notice>(null)
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(new Set())
  const [filters, setFilters] = useState<MemberFilters>({
    search: '',
    role: 'all',
    status: 'all',
    sortBy: 'joined_at',
    sortOrder: 'desc',
  })

  const markBusy = (id: string, on: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })

  const loadMembers = useCallback(async () => {
    if (!selectedOrg) return

    try {
      setLoading(true)

      // Try with join first, then fall back to a plain query if the join is blocked
      let membersData: any[] = []

      const { data: joinedData, error: joinError } = await supabase
        .from('organization_members')
        .select(
          `
          id,
          organization_id,
          user_id,
          role,
          joined_at,
          is_active,
          users:user_id (
            id,
            name,
            email,
            avatar_url,
            phone,
            created_at
          )
        `
        )
        .eq('organization_id', selectedOrg.id)
        .order('joined_at', { ascending: false })

      if (joinError) {
        console.warn('Join query failed, trying separate query:', joinError)
        const { data: membersOnly, error: membersOnlyError } = await supabase
          .from('organization_members')
          .select('id, organization_id, user_id, role, joined_at, is_active')
          .eq('organization_id', selectedOrg.id)
          .order('joined_at', { ascending: false })

        if (membersOnlyError) throw membersOnlyError
        membersData = membersOnly || []
      } else {
        membersData = joinedData || []
      }

      if (!membersData || membersData.length === 0) {
        setMembers([])
        setLoading(false)
        return
      }

      let volunteerHours: any[] = []
      try {
        volunteerHours = (await userService.getVolunteerHours(selectedOrg.id)) || []
      } catch (error) {
        console.error('Error fetching volunteer hours:', error)
      }

      const enhancedMembers: Member[] = await Promise.all(
        membersData.map(async (member: any) => {
          let userData: any = null
          if (member.users) {
            if (Array.isArray(member.users) && member.users.length > 0) {
              userData = member.users[0]
            } else if (typeof member.users === 'object') {
              userData = member.users
            }
          }

          if (!userData && member.user_id) {
            try {
              const { data: fetchedUser } = await supabase
                .from('users')
                .select('id, name, email, avatar_url, phone, created_at')
                .eq('id', member.user_id)
                .maybeSingle()
              userData = fetchedUser
            } catch (error) {
              console.error('Error fetching user data:', error)
            }
          }

          const memberHours = volunteerHours
            .filter((hours) => hours.user_id === member.user_id)
            .reduce((sum, hours) => sum + Number(hours.hours || 0), 0)

          let attendedCount = 0
          try {
            const { data: eventsAttended } = await supabase.from('event_attendees').select('event_id').eq('user_id', member.user_id)
            if (eventsAttended && eventsAttended.length > 0) {
              const eventIds = eventsAttended.map((ea: any) => ea.event_id)
              const { data: orgEvents } = await supabase.from('events').select('id').in('id', eventIds).eq('organization_id', selectedOrg.id)
              attendedCount = orgEvents?.length || 0
            }
          } catch (error) {
            console.error('Error fetching events attended:', error)
          }

          let userRoles: string[] = []
          try {
            const rolesData = await roleService.getUserRoles(member.user_id, selectedOrg.id)
            userRoles = rolesData.map((r: any) => r.role_name) || []
          } catch (error) {
            console.error('Error fetching user roles:', error)
          }

          return {
            id: member.id,
            organization_id: member.organization_id,
            user_id: member.user_id,
            role: member.role,
            joined_at: member.joined_at,
            is_active: member.is_active !== undefined ? member.is_active : true,
            user: userData
              ? {
                  id: userData.id,
                  name: userData.name || 'Member',
                  email: userData.email || '',
                  avatar_url: userData.avatar_url,
                  phone: userData.phone,
                  created_at: userData.created_at || new Date().toISOString(),
                }
              : {
                  id: member.user_id,
                  name: 'Member',
                  email: '',
                  created_at: new Date().toISOString(),
                },
            volunteer_hours: Math.round(memberHours * 10) / 10,
            events_attended: attendedCount,
            last_active: member.joined_at,
            roles: userRoles,
          }
        })
      )

      setMembers(enhancedMembers)
    } catch (error: any) {
      console.error('Error loading members:', error)
      setMembers([])
      setNotice({ kind: 'error', text: error?.message || 'Could not load members.' })
    } finally {
      setLoading(false)
    }
  }, [selectedOrg])

  const applyFilters = useCallback(() => {
    let filtered = [...members]

    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      filtered = filtered.filter(
        (member) => member.user?.name?.toLowerCase().includes(searchLower) || member.user?.email?.toLowerCase().includes(searchLower)
      )
    }

    if (filters.role !== 'all') {
      filtered = filtered.filter((member) => member.role === filters.role)
    }

    if (filters.status !== 'all') {
      filtered = filtered.filter((member) => (filters.status === 'active' ? member.is_active : !member.is_active))
    }

    filtered.sort((a, b) => {
      let aValue: any, bValue: any

      switch (filters.sortBy) {
        case 'name':
          aValue = a.user?.name || ''
          bValue = b.user?.name || ''
          break
        case 'joined_at':
          aValue = new Date(a.joined_at)
          bValue = new Date(b.joined_at)
          break
        case 'role':
          aValue = a.role
          bValue = b.role
          break
        case 'volunteer_hours':
          aValue = a.volunteer_hours || 0
          bValue = b.volunteer_hours || 0
          break
        default:
          return 0
      }

      if (filters.sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1
      }
      return aValue < bValue ? 1 : -1
    })
    setFilteredMembers(filtered)
  }, [members, filters])

  useEffect(() => {
    if (selectedOrg && isAdmin) {
      loadMembers()
    } else {
      setLoading(false)
    }
  }, [selectedOrg, isAdmin, loadMembers])

  useEffect(() => {
    applyFilters()
  }, [applyFilters])

  const handleRoleChange = async (memberId: string, newRole: 'admin' | 'member' | 'moderator') => {
    if (!selectedOrg) return
    try {
      markBusy(memberId, true)
      setNotice(null)
      await organizationService.updateMemberRole(selectedOrg.id, memberId, newRole)
      setMembers((prev) => prev.map((member) => (member.id === memberId ? { ...member, role: newRole } : member)))
    } catch (error: any) {
      console.error('Error updating member role:', error)
      setNotice({ kind: 'error', text: error?.message || 'Could not change that role.' })
    } finally {
      markBusy(memberId, false)
    }
  }

  const handleMemberStatus = async (memberId: string, isActive: boolean) => {
    if (!selectedOrg) return
    try {
      markBusy(memberId, true)
      setNotice(null)
      await organizationService.updateMemberStatus(selectedOrg.id, memberId, isActive)
      setMembers((prev) => prev.map((member) => (member.id === memberId ? { ...member, is_active: isActive } : member)))
    } catch (error: any) {
      console.error('Error updating member status:', error)
      setNotice({ kind: 'error', text: error?.message || 'Could not update that member.' })
    } finally {
      markBusy(memberId, false)
    }
  }

  const handleRemoveMember = async (member: Member) => {
    if (!selectedOrg || !canManageMembers) return
    if (!confirm(`Remove ${member.user?.name || 'this member'} from ${selectedOrg.name}? They can rejoin with the join code.`)) return
    try {
      markBusy(member.id, true)
      setNotice(null)
      await organizationService.removeMember(selectedOrg.id, member.id)
      setMembers((prev) => prev.filter((m) => m.id !== member.id))
      setSelectedMembers((prev) => {
        const next = new Set(prev)
        next.delete(member.id)
        return next
      })
      setNotice({ kind: 'ok', text: `${member.user?.name || 'The member'} was removed.` })
    } catch (error: any) {
      console.error('Error removing member:', error)
      setNotice({ kind: 'error', text: error?.message || 'Could not remove that member.' })
    } finally {
      markBusy(member.id, false)
    }
  }

  const handleBulkAction = async (action: 'activate' | 'deactivate' | 'remove') => {
    if (!selectedOrg || selectedMembers.size === 0) return
    if (action === 'remove' && !confirm(`Remove ${selectedMembers.size} member${selectedMembers.size === 1 ? '' : 's'} from ${selectedOrg.name}?`)) return

    try {
      setBulkBusy(true)
      setNotice(null)
      const memberIds = Array.from(selectedMembers)

      switch (action) {
        case 'activate':
          await Promise.all(memberIds.map((id) => organizationService.updateMemberStatus(selectedOrg.id, id, true)))
          break
        case 'deactivate':
          await Promise.all(memberIds.map((id) => organizationService.updateMemberStatus(selectedOrg.id, id, false)))
          break
        case 'remove':
          await Promise.all(memberIds.map((id) => organizationService.removeMember(selectedOrg.id, id)))
          break
      }

      await loadMembers()
      setSelectedMembers(new Set())
      setNotice({
        kind: 'ok',
        text: `${memberIds.length} member${memberIds.length === 1 ? '' : 's'} ${action === 'remove' ? 'removed' : action === 'activate' ? 'activated' : 'deactivated'}.`,
      })
    } catch (error: any) {
      console.error('Error performing bulk action:', error)
      setNotice({ kind: 'error', text: error?.message || 'The bulk action did not finish. Refresh to see the current state.' })
    } finally {
      setBulkBusy(false)
    }
  }

  const exportMembers = () => {
    if (filteredMembers.length === 0) return
    const header = ['Name', 'Email', 'Role', 'Roles', 'Status', 'Joined', 'Volunteer hours', 'Events attended']
    const rows = filteredMembers.map((member) => [
      member.user?.name || '',
      member.user?.email || '',
      member.role,
      (member.roles || []).join('; '),
      member.is_active ? 'Active' : 'Inactive',
      new Date(member.joined_at).toLocaleDateString(),
      member.volunteer_hours || 0,
      member.events_attended || 0,
    ])

    const csv = [header, ...rows].map((cols) => cols.map(csvCell).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `members-${(selectedOrg?.name || 'organization').replace(/\s+/g, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md">
        <p className="label-mono">{selectedOrg?.name} · Members</p>
        <h2 className="display text-3xl mt-2">Only organizers can manage members</h2>
        <p className="mt-3 text-ink-soft">You can still see who is attending each event from the events page.</p>
        {selectedOrg && (
          <Link href={`/organizations/${selectedOrg.id}/events`} className="mt-6 inline-flex h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold items-center">
            Go to events
          </Link>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-sm text-ink-mute gap-3">
        <span className="spinner" /> Loading members…
      </div>
    )
  }

  const totalHours = Math.round(members.reduce((sum, m) => sum + (m.volunteer_hours || 0), 0) * 10) / 10
  const allSelected = selectedMembers.size === filteredMembers.length && filteredMembers.length > 0

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div>
          <p className="label-mono">{selectedOrg?.name} · Members</p>
          <h2 className="display text-3xl sm:text-4xl mt-2">Members</h2>
          <p className="mt-2 text-ink-soft">Everyone who joined with your code. Change organizer access, pause members, or export the list.</p>
        </div>
        <div className="flex items-center gap-2">
          <HiveButton variant="ghost" size="sm" onClick={loadMembers}>
            <RefreshCw className="w-4 h-4" /> Refresh
          </HiveButton>
          <HiveButton variant="outline" size="sm" onClick={exportMembers} disabled={filteredMembers.length === 0}>
            <Download className="w-4 h-4" /> Export CSV
          </HiveButton>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Members" value={members.length} icon={Users} note={`${members.filter((m) => m.is_active).length} active`} />
        <StatCard title="Organizers" value={members.filter((m) => m.role === 'admin' || m.role === 'moderator').length} icon={Shield} note="Admins and moderators" delay={0.05} />
        <StatCard title="Active" value={members.filter((m) => m.is_active).length} icon={UserCheck} note={`${members.filter((m) => !m.is_active).length} paused`} delay={0.1} />
        <StatCard title="Volunteer hours" value={totalHours} icon={Clock} note="Recorded across all events" delay={0.15} />
      </div>

      {notice && (
        <p
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`text-sm rounded-xl px-4 py-3 border ${notice.kind === 'ok' ? 'bg-honey-soft border-honey/40 text-ink' : 'bg-red-50 border-red-200 text-red-800'}`}
        >
          {notice.text}
        </p>
      )}

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-mute pointer-events-none" />
          <HiveInput
            type="search"
            placeholder="Search by name or email"
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            className="pl-11"
            aria-label="Search members"
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <select aria-label="Filter by role" value={filters.role} onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value as any }))} className={selectClass}>
            <option value="all">All roles</option>
            <option value="admin">Admins</option>
            <option value="member">Members</option>
          </select>
          <select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as any }))} className={selectClass}>
            <option value="all">Any status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <select
            aria-label="Sort"
            value={`${filters.sortBy}-${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split('-')
              setFilters((prev) => ({ ...prev, sortBy: sortBy as any, sortOrder: sortOrder as any }))
            }}
            className={selectClass}
          >
            <option value="joined_at-desc">Newest first</option>
            <option value="joined_at-asc">Oldest first</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
            <option value="volunteer_hours-desc">Most hours</option>
            <option value="volunteer_hours-asc">Fewest hours</option>
          </select>
        </div>
      </div>

      {selectedMembers.size > 0 && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="surface px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-sm font-semibold tnum">
            {selectedMembers.size} selected
          </span>
          <div className="flex flex-wrap gap-2">
            <HiveButton variant="outline" size="sm" onClick={() => handleBulkAction('activate')} disabled={bulkBusy}>
              Activate
            </HiveButton>
            <HiveButton variant="outline" size="sm" onClick={() => handleBulkAction('deactivate')} disabled={bulkBusy}>
              Deactivate
            </HiveButton>
            {canManageMembers && (
              <HiveButton variant="danger" size="sm" onClick={() => handleBulkAction('remove')} loading={bulkBusy}>
                Remove
              </HiveButton>
            )}
            <HiveButton variant="ghost" size="sm" onClick={() => setSelectedMembers(new Set())} disabled={bulkBusy}>
              Clear
            </HiveButton>
          </div>
        </motion.div>
      )}

      <div className="surface overflow-hidden">
        {filteredMembers.length === 0 ? (
          <div className="p-8 sm:p-12 text-center">
            <h3 className="display text-2xl">{members.length === 0 ? 'No members yet' : 'No members match'}</h3>
            <p className="mt-2 text-ink-soft max-w-md mx-auto">
              {members.length === 0
                ? 'Share your join code and people will appear here as soon as they join.'
                : 'Try a different search or clear the filters.'}
            </p>
            <div className="mt-6 flex justify-center">
              {members.length === 0 && selectedOrg ? (
                <Link href={`/organizations/${selectedOrg.id}/settings`} className="h-11 px-5 rounded-full bg-ink text-paper text-sm font-semibold inline-flex items-center">
                  Find the join code
                </Link>
              ) : members.length > 0 ? (
                <HiveButton variant="outline" onClick={() => setFilters({ search: '', role: 'all', status: 'all', sortBy: 'joined_at', sortOrder: 'desc' })}>
                  Clear filters
                </HiveButton>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="text-left py-3 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={allSelected}
                      onChange={(e) => setSelectedMembers(e.target.checked ? new Set(filteredMembers.map((m) => m.id)) : new Set())}
                      className="w-4 h-4 rounded accent-ink"
                    />
                  </th>
                  <th className="text-left py-3 px-3 label-mono font-normal">Member</th>
                  <th className="text-left py-3 px-3 label-mono font-normal">Access</th>
                  <th className="text-left py-3 px-3 label-mono font-normal">Status</th>
                  <th className="text-left py-3 px-3 label-mono font-normal">Joined</th>
                  <th className="text-right py-3 px-3 label-mono font-normal">Hours</th>
                  <th className="text-right py-3 px-3 label-mono font-normal">Events</th>
                  <th className="text-right py-3 pl-3 pr-5 label-mono font-normal">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredMembers.map((member) => {
                  const isSelf = member.user_id === user?.id
                  const busy = busyIds.has(member.id)
                  const name = member.user?.name || 'Member'
                  return (
                    <tr key={member.id} className={`${busy ? 'opacity-60' : ''} ${selectedMembers.has(member.id) ? 'bg-paper-2/60' : ''}`}>
                      <td className="py-3 pl-5 pr-2">
                        <input
                          type="checkbox"
                          aria-label={`Select ${name}`}
                          checked={selectedMembers.has(member.id)}
                          onChange={(e) => {
                            const next = new Set(selectedMembers)
                            if (e.target.checked) next.add(member.id)
                            else next.delete(member.id)
                            setSelectedMembers(next)
                          }}
                          className="w-4 h-4 rounded accent-ink"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-full bg-paper-3 inline-flex items-center justify-center text-sm font-bold text-ink shrink-0">
                            {name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">
                              {name}
                              {isSelf && <span className="ml-2 text-2xs uppercase tracking-wider text-ink-mute">You</span>}
                            </p>
                            <p className="text-xs text-ink-mute truncate">{member.user?.email || 'Email not shared'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          aria-label={`Access level for ${name}`}
                          value={member.role}
                          onChange={(e) => handleRoleChange(member.id, e.target.value as 'admin' | 'member' | 'moderator')}
                          disabled={isSelf || busy}
                          className="h-9 px-3 rounded-lg bg-white text-sm border border-line-strong focus:outline-none focus:border-ink disabled:opacity-60 disabled:bg-paper-2"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                          {(member.role === 'moderator' || isAdmin) && <option value="moderator">Moderator</option>}
                        </select>
                        {member.roles && member.roles.length > 0 ? (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {member.roles.map((roleName) => (
                              <span key={roleName} className="px-2 py-0.5 rounded-full bg-paper-2 text-ink-soft text-2xs">
                                {roleName}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-2xs text-ink-mute">No roles picked</p>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${member.is_active ? 'text-emerald-700' : 'text-ink-mute'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${member.is_active ? 'bg-emerald-700' : 'bg-ink-mute'}`} />
                          {member.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-ink-soft tnum whitespace-nowrap">
                        {new Date(member.joined_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="py-3 px-3 text-right tnum">{member.volunteer_hours || 0}</td>
                      <td className="py-3 px-3 text-right tnum">{member.events_attended || 0}</td>
                      <td className="py-3 pl-3 pr-5">
                        <div className="flex items-center justify-end gap-2">
                          <HiveButton variant="outline" size="sm" onClick={() => handleMemberStatus(member.id, !member.is_active)} disabled={busy || isSelf}>
                            {member.is_active ? 'Deactivate' : 'Activate'}
                          </HiveButton>
                          {canManageMembers && !isSelf && (
                            <HiveButton variant="danger" size="sm" onClick={() => handleRemoveMember(member)} disabled={busy} aria-label={`Remove ${name}`}>
                              <Trash2 className="w-4 h-4" />
                            </HiveButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {filteredMembers.length > 0 && (
          <div className="border-t border-line px-5 py-3 text-xs text-ink-mute tnum">
            Showing {filteredMembers.length} of {members.length}
          </div>
        )}
      </div>
    </div>
  )
}
