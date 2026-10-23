'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { RefreshCw, Download } from 'lucide-react'
import DashboardLayout from '@/components/layout/DashboardLayout'
import HiveButton from '@/components/common/HiveButton'
import HiveInput from '@/components/common/HiveInput'
import { useOrganization } from '@/contexts/OrganizationContext'
import { AuditLogItem, fetchAuditLogs, AuditLogRequestParams } from '@/lib/auditClient'

type FilterState = {
  org: string
  from: string
  to: string
  action: string
  actor: string
}

const DEFAULT_LIMIT = 25

type SearchParamReader = {
  get(name: string): string | null
}

const readFiltersFromParams = (params: SearchParamReader): FilterState => ({
  org: params.get('org') ?? '',
  from: params.get('from') ?? '',
  to: params.get('to') ?? '',
  action: params.get('action') ?? '',
  actor: params.get('actor') ?? '',
})

const formatTimestamp = (isoString: string) => {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

const stringifyMetadata = (metadata: unknown) => {
  if (metadata == null) return '—'
  if (typeof metadata === 'string') return metadata
  try {
    return JSON.stringify(metadata, null, 2)
  } catch {
    return String(metadata)
  }
}

const fieldClass =
  'w-full h-11 px-4 rounded-xl bg-white text-ink text-sm border border-line-strong transition-[border-color,box-shadow] duration-200 focus:outline-none focus:border-ink focus:shadow-hive-glow'

const AuditLogPage: React.FC = () => {
  const searchParams = useSearchParams()
  const { organizations, isAdmin } = useOrganization()

  const initialFiltersRef = useRef<FilterState | null>(null)
  if (!initialFiltersRef.current) {
    initialFiltersRef.current = readFiltersFromParams(searchParams)
  }
  const initialFilters = initialFiltersRef.current as FilterState

  const [filters, setFilters] = useState<FilterState>(initialFilters)
  const [formState, setFormState] = useState<FilterState>(initialFilters)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(searchParams.get('autoRefresh') === 'true')

  const [items, setItems] = useState<AuditLogItem[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  const lastAppliedFilters = useRef<FilterState>(initialFilters)

  const currentOrg = useMemo(() => organizations.find((o) => o.id === filters.org), [organizations, filters.org])
  const orgKnown = organizations.some((o) => o.id === formState.org)

  const syncUrl = useCallback((nextFilters: FilterState, auto: boolean) => {
    if (typeof window === 'undefined') return

    const params = new URLSearchParams()
    if (nextFilters.org) params.set('org', nextFilters.org)
    if (nextFilters.from) params.set('from', nextFilters.from)
    if (nextFilters.to) params.set('to', nextFilters.to)
    if (nextFilters.action) params.set('action', nextFilters.action)
    if (nextFilters.actor) params.set('actor', nextFilters.actor)
    if (auto) params.set('autoRefresh', 'true')

    const query = params.toString()
    const path = query ? `/audit-log/?${query}` : '/audit-log/'
    window.history.replaceState(null, '', path)
  }, [])

  const loadLogs = useCallback(
    async ({ append = false, cursor = null, silent = false }: { append?: boolean; cursor?: string | null; silent?: boolean } = {}) => {
      if (!filters.org) {
        setItems([])
        setNextCursor(null)
        return
      }

      const request: AuditLogRequestParams = {
        org: filters.org,
        limit: DEFAULT_LIMIT,
        cursor,
        from: filters.from || undefined,
        to: filters.to || undefined,
        action: filters.action || undefined,
        actor: filters.actor || undefined,
      }

      try {
        if (append) {
          setIsFetchingMore(true)
        } else if (!silent) {
          setIsLoading(true)
        }
        setError(null)

        const response = await fetchAuditLogs(request)

        setItems((prev) => (append ? [...prev, ...response.items] : response.items))
        setNextCursor(response.nextCursor)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load audit logs.'
        setError(message)
        if (!append) {
          setItems([])
          setNextCursor(null)
        }
      } finally {
        if (append) {
          setIsFetchingMore(false)
        } else if (!silent) {
          setIsLoading(false)
        }
      }
    },
    [filters]
  )

  useEffect(() => {
    syncUrl(filters, autoRefresh)
  }, [filters, autoRefresh, syncUrl])

  useEffect(() => {
    loadLogs()
  }, [loadLogs])

  useEffect(() => {
    if (!autoRefresh || !filters.org) return
    const interval = setInterval(() => {
      loadLogs({ append: false, cursor: null, silent: true })
    }, 15000)
    return () => clearInterval(interval)
  }, [autoRefresh, filters.org, loadLogs])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed: FilterState = {
      org: formState.org.trim(),
      from: formState.from,
      to: formState.to,
      action: formState.action.trim(),
      actor: formState.actor.trim(),
    }

    if (JSON.stringify(trimmed) === JSON.stringify(lastAppliedFilters.current)) return

    lastAppliedFilters.current = trimmed
    setExpandedRows(new Set())
    setFilters(trimmed)
  }

  const handleReset = () => {
    const cleared: FilterState = { org: '', from: '', to: '', action: '', actor: '' }
    lastAppliedFilters.current = cleared
    setFormState(cleared)
    setExpandedRows(new Set())
    setFilters(cleared)
  }

  const toggleRow = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleExportCsv = () => {
    if (!items.length) return
    const header = ['Time', 'Actor', 'Action', 'Resource', 'Metadata']
    const rows = items.map((item) => [
      formatTimestamp(item.ts),
      item.actor ?? '',
      item.action ?? '',
      item.resource ?? '',
      stringifyMetadata(item.metadata).replace(/"/g, '""'),
    ])

    const csv = [header, ...rows].map((cols) => cols.map((col) => `"${col}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `audit-log-${filters.org || 'all'}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const actions = (
    <div className="flex items-center gap-2">
      <HiveButton size="sm" variant="ghost" onClick={() => loadLogs({ append: false, cursor: null })} disabled={!filters.org} loading={isLoading}>
        <RefreshCw className="w-4 h-4" /> Refresh
      </HiveButton>
      <HiveButton size="sm" variant="outline" onClick={handleExportCsv} disabled={!items.length}>
        <Download className="w-4 h-4" /> Export CSV
      </HiveButton>
    </div>
  )

  return (
    <DashboardLayout userRole={isAdmin ? 'admin' : 'user'} title="Audit log" actions={actions}>
      <div className="space-y-8">
        <div>
          <p className="label-mono">{currentOrg ? `${currentOrg.name} · Audit log` : 'Audit log'}</p>
          <h2 className="display text-3xl sm:text-4xl mt-2">Audit log</h2>
          <p className="mt-2 text-ink-soft">Every recorded change in an organization: who did what, and when. Pick an organization to begin.</p>
        </div>

        <form onSubmit={handleSubmit} className="surface p-5 sm:p-6 space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <label htmlFor="org" className="label-mono block mb-2">
                Organization
              </label>
              {organizations.length > 0 ? (
                <select
                  id="org"
                  required
                  value={orgKnown || !formState.org ? formState.org : '__other'}
                  onChange={(event) => {
                    const value = event.target.value
                    if (value === '__other') return
                    setFormState((prev) => ({ ...prev, org: value }))
                  }}
                  className={fieldClass}
                >
                  <option value="">Choose one</option>
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                  {!orgKnown && formState.org && <option value="__other">{formState.org}</option>}
                </select>
              ) : (
                <HiveInput
                  id="org"
                  type="text"
                  required
                  placeholder="Organization ID"
                  value={formState.org}
                  onChange={(event) => setFormState((prev) => ({ ...prev, org: event.target.value }))}
                />
              )}
            </div>
            <HiveInput label="From" id="from" type="datetime-local" value={formState.from} onChange={(event) => setFormState((prev) => ({ ...prev, from: event.target.value }))} />
            <HiveInput label="To" id="to" type="datetime-local" value={formState.to} onChange={(event) => setFormState((prev) => ({ ...prev, to: event.target.value }))} />
            <HiveInput label="Action" id="action" type="text" placeholder="e.g. event.created" value={formState.action} onChange={(event) => setFormState((prev) => ({ ...prev, action: event.target.value }))} />
            <HiveInput label="Actor" id="actor" type="text" placeholder="User ID or email" value={formState.actor} onChange={(event) => setFormState((prev) => ({ ...prev, actor: event.target.value }))} />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-line">
            <label className="inline-flex items-center gap-3 text-sm text-ink-soft cursor-pointer">
              <input type="checkbox" checked={autoRefresh} onChange={(event) => setAutoRefresh(event.target.checked)} className="w-4 h-4 rounded accent-ink" />
              Refresh every 15 seconds
            </label>
            <div className="flex items-center gap-2">
              <HiveButton type="button" variant="ghost" size="sm" onClick={handleReset}>
                Reset
              </HiveButton>
              <HiveButton type="submit" variant="secondary" size="sm">
                Apply filters
              </HiveButton>
            </div>
          </div>
        </form>

        {error && (
          <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm rounded-xl px-4 py-3 bg-red-50 border border-red-200 text-red-800">
            <span className="break-words">{error}</span>
            <HiveButton type="button" variant="outline" size="sm" onClick={() => loadLogs()} className="shrink-0 self-start sm:self-auto">
              Retry
            </HiveButton>
          </div>
        )}

        <section className="surface overflow-hidden">
          {!filters.org ? (
            <div className="p-8 sm:p-12 text-center">
              <h3 className="display text-2xl">Choose an organization</h3>
              <p className="mt-2 text-ink-soft max-w-md mx-auto">
                {organizations.length > 0 ? 'Pick one of your organizations above and apply the filters to see its history.' : 'Enter an organization ID above to see its history.'}
              </p>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center min-h-[30vh] text-sm text-ink-mute gap-3">
              <span className="spinner" /> Loading entries…
            </div>
          ) : items.length === 0 ? (
            <div className="p-8 sm:p-12 text-center">
              <h3 className="display text-2xl">No entries</h3>
              <p className="mt-2 text-ink-soft max-w-md mx-auto">
                {filters.from || filters.to || filters.action || filters.actor
                  ? 'Nothing matches these filters. Widen the date range or clear the action and actor.'
                  : 'Nothing has been recorded for this organization yet. Changes to events, members and check-ins will appear here.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[48rem] text-sm">
                <thead>
                  <tr className="border-b border-line">
                    <th className="text-left py-3 pl-5 pr-3 label-mono font-normal">Time</th>
                    <th className="text-left py-3 px-3 label-mono font-normal">Actor</th>
                    <th className="text-left py-3 px-3 label-mono font-normal">Action</th>
                    <th className="text-left py-3 px-3 label-mono font-normal">Resource</th>
                    <th className="text-left py-3 pl-3 pr-5 label-mono font-normal">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((item, index) => {
                    const rowId = item.id || `${item.ts}-${index}`
                    const metadata = stringifyMetadata(item.metadata)
                    const isExpanded = expandedRows.has(rowId)
                    const hasMetadata = metadata !== '—'

                    return (
                      <tr key={rowId} className="align-top">
                        <td className="whitespace-nowrap py-3 pl-5 pr-3 tnum text-ink-soft">{formatTimestamp(item.ts)}</td>
                        <td className="py-3 px-3 break-all">{item.actor || '—'}</td>
                        <td className="py-3 px-3">
                          <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-paper-2 text-ink-soft">{item.action || '—'}</span>
                        </td>
                        <td className="py-3 px-3 break-all text-ink-soft">{item.resource || '—'}</td>
                        <td className="py-3 pl-3 pr-5">
                          {hasMetadata ? (
                            <>
                              <button type="button" onClick={() => toggleRow(rowId)} className="text-sm font-semibold text-ink border-b border-ink/30 hover:border-ink pb-0.5" aria-expanded={isExpanded}>
                                {isExpanded ? 'Hide' : 'Show'}
                              </button>
                              {isExpanded && (
                                <pre className="mt-2 max-w-md overflow-x-auto rounded-xl bg-paper-2 px-3 py-2 text-xs text-ink-soft scrollbar-thin">{metadata}</pre>
                              )}
                            </>
                          ) : (
                            <span className="text-ink-mute">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {filters.org && !isLoading && items.length > 0 && (
            <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
              <span className="text-xs text-ink-mute tnum">
                Showing {items.length} entr{items.length === 1 ? 'y' : 'ies'}
              </span>
              {nextCursor && (
                <HiveButton size="sm" variant="outline" onClick={() => loadLogs({ append: true, cursor: nextCursor, silent: true })} loading={isFetchingMore}>
                  Load more
                </HiveButton>
              )}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}

export default AuditLogPage
