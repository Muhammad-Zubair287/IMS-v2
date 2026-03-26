import { Fragment, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Search, Download, Filter } from 'lucide-react'
import {
  useAuditEntry,
  useAuditExportJob,
  useAuditLogs,
  useCreateAuditExport,
} from '@/features/audit/hooks/useAuditLogs'
import { useDebounce } from '@/hooks/useDebounce'
import type { AuditLogResponse, AuditAction } from '@/features/audit/types'

// ── Types ──────────────────────────────────────────────────────────────────────

type KnownAuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'EXPORT'

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatTimestamp(iso: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).format(new Date(iso))
}

const ACTION_CONFIG: Record<KnownAuditAction, { cls: string }> = {
  CREATE: { cls: 'bg-success-bg text-success'   },
  UPDATE: { cls: 'bg-accent-tint text-accent'   },
  DELETE: { cls: 'bg-danger-bg text-danger'     },
  LOGIN:  { cls: 'bg-gray-100 text-gray-600'    },
  EXPORT: { cls: 'bg-warning-bg text-warning'   },
}

function ActionChip({ action }: { action: AuditAction }) {
  const cls = ACTION_CONFIG[action as KnownAuditAction]?.cls ?? 'bg-gray-100 text-gray-600'
  return (
    <span className={`inline-block px-2 py-0.5 rounded-tag text-label-sm font-semibold ${cls}`}>
      {action}
    </span>
  )
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: 7 }).map((_, i) => (
        <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded" /></td>
      ))}
    </tr>
  )
}

function formatChangeSnapshot(snapshot?: Record<string, unknown>) {
  if (!snapshot || Object.keys(snapshot).length === 0) {
    return 'No snapshot captured.'
  }
  return JSON.stringify(snapshot, null, 2)
}

const ACTION_FILTERS = ['All', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'EXPORT'] as const
type ActionFilter = (typeof ACTION_FILTERS)[number]

// ── Main page ──────────────────────────────────────────────────────────────────

export default function AuditLogPage() {
  const [actionFilter, setActionFilter] = useState<ActionFilter>('All')
  const [search, setSearch] = useState('')
  const [entityFilter, setEntityFilter] = useState('')
  const [userFilter, setUserFilter] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [expandedRows, setExpandedRows] = useState<string[]>([])
  const [exportJobId, setExportJobId] = useState<string | null>(null)

  const debouncedSearch = useDebounce(search, 500)

  const { data, isLoading, isError } = useAuditLogs({
    action: actionFilter !== 'All' ? actionFilter : undefined,
    search: debouncedSearch || undefined,
    entity: entityFilter || undefined,
    userId: userFilter || undefined,
    from: from || undefined,
    to: to || undefined,
  })

  const createExportMutation = useCreateAuditExport()
  const { data: exportJob } = useAuditExportJob(exportJobId || undefined)
  const { data: selectedEntry, isLoading: isLoadingEntry } = useAuditEntry(selectedId || undefined)

  const logs = data?.logs ?? []
  const total = data?.total ?? 0

  function toggleExpandedRow(id: string) {
    setExpandedRows((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Audit Log</h1>
          <p className="text-body-md text-gray-500 mt-0.5">Complete record of all system actions and changes</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/settings/gdpr"
            className="h-10 px-4 rounded-btn border border-gray-300 bg-white text-label-md font-medium text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center"
          >
            GDPR Controls
          </Link>
          <button
            type="button"
            onClick={async () => {
              const job = await createExportMutation.mutateAsync({
                format: 'csv',
                filters: {
                  action: actionFilter !== 'All' ? actionFilter : undefined,
                  search: debouncedSearch || undefined,
                  entity: entityFilter || undefined,
                  userId: userFilter || undefined,
                  from: from || undefined,
                  to: to || undefined,
                },
              })
              setExportJobId(job.id)
            }}
            className="h-10 px-4 rounded-btn border border-gray-300 bg-white text-label-md font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {(createExportMutation.isPending || exportJob) ? (
        <div className="rounded-card border border-gray-200 bg-white px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-body-md text-gray-700">
            Export status: <span className="font-semibold">{exportJob?.status ?? 'queued'}</span>
          </p>
          {exportJob?.status === 'completed' && exportJob.downloadUrl ? (
            <a href={exportJob.downloadUrl} className="text-label-md text-accent hover:underline">Download</a>
          ) : null}
        </div>
      ) : null}

      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actions, users, entities…"
            className="w-72 h-9 pl-9 pr-3 rounded-btn border border-gray-300 text-body-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          {ACTION_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setActionFilter(f)}
              className={[
                'h-8 px-3 rounded-btn text-label-md font-medium transition-colors',
                actionFilter === f
                  ? 'bg-accent text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50',
              ].join(' ')}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="sm:ml-auto">
          <button className="h-9 px-3 rounded-btn border border-gray-300 bg-white text-label-md text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Date Range
          </button>
        </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            value={entityFilter}
            onChange={(event) => setEntityFilter(event.target.value)}
            className="input-field"
            placeholder="Entity type (product/supplier...)"
          />
          <input
            value={userFilter}
            onChange={(event) => setUserFilter(event.target.value)}
            className="input-field"
            placeholder="User ID"
          />
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="input-field" />
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="input-field" />
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Timestamp</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Action</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Entity</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Entity ID</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Description</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Performed By</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">IP Address</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Changes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading
                ? Array.from({ length: 10 }).map((_, i) => <SkeletonRow key={i} />)
                : isError
                ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center">
                      <p className="text-body-md text-danger">Failed to load audit log. Please try again.</p>
                    </td>
                  </tr>
                )
                : logs.length === 0
                ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center">
                      <p className="text-body-md text-gray-500">No audit entries match your filters.</p>
                    </td>
                  </tr>
                )
                : logs.map((e: AuditLogResponse) => {
                  const isExpanded = expandedRows.includes(e.id)
                  return (
                    <Fragment key={e.id}>
                      <tr className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setSelectedId(e.id)}>
                        <td className="px-4 py-3 text-body-sm text-gray-500 tabular-nums whitespace-nowrap font-mono">
                          {formatTimestamp(e.timestamp)}
                        </td>
                        <td className="px-4 py-3"><ActionChip action={e.action} /></td>
                        <td className="px-4 py-3 text-body-sm text-gray-700">{e.entity ?? '—'}</td>
                        <td className="px-4 py-3 text-body-sm font-mono text-gray-500">{e.entityId ?? '—'}</td>
                        <td className="px-4 py-3 text-body-sm text-gray-900 max-w-sm">{e.description}</td>
                        <td className="px-4 py-3 text-body-sm text-gray-700">{e.performedBy}</td>
                        <td className="px-4 py-3 text-body-sm font-mono text-gray-500">{e.ipAddress ?? '—'}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              toggleExpandedRow(e.id)
                            }}
                            className="h-8 px-3 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors"
                          >
                            {isExpanded ? 'Hide' : 'View'}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr>
                          <td colSpan={8} className="px-4 py-4 bg-gray-50">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                              <div className="rounded-card border border-gray-200 bg-white">
                                <div className="px-3 py-2 border-b border-gray-100">
                                  <p className="text-label-md font-semibold text-gray-900">Before</p>
                                </div>
                                <pre className="p-3 text-label-sm text-gray-700 overflow-x-auto whitespace-pre-wrap break-words">
                                  {formatChangeSnapshot(e.changes?.before)}
                                </pre>
                              </div>
                              <div className="rounded-card border border-gray-200 bg-white">
                                <div className="px-3 py-2 border-b border-gray-100">
                                  <p className="text-label-md font-semibold text-gray-900">After</p>
                                </div>
                                <pre className="p-3 text-label-sm text-gray-700 overflow-x-auto whitespace-pre-wrap break-words">
                                  {formatChangeSnapshot(e.changes?.after)}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })
              }
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
          <p className="text-label-md text-gray-500">Showing {logs.length} of {total} entries</p>
          <div className="flex items-center gap-2">
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">← Prev</button>
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">Next →</button>
          </div>
        </div>
      </div>

      {selectedId ? (
        <div className="fixed inset-0 z-40 bg-black/20" onClick={() => setSelectedId(null)}>
          <div className="absolute right-0 top-0 h-full w-full max-w-lg bg-white shadow-level-2" onClick={(event) => event.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-heading-sm font-semibold text-gray-900">Audit Entry Detail</h3>
              <button type="button" onClick={() => setSelectedId(null)} className="h-8 px-3 rounded-btn border border-gray-300 text-label-md text-gray-700">Close</button>
            </div>
            <div className="p-5 space-y-3 overflow-y-auto h-[calc(100%-64px)]">
              {isLoadingEntry || !selectedEntry ? (
                <p className="text-body-md text-gray-500">Loading entry...</p>
              ) : (
                <>
                  <p className="text-label-md text-gray-500">Action</p>
                  <p className="text-body-md text-gray-900">{selectedEntry.action}</p>
                  <p className="text-label-md text-gray-500">Description</p>
                  <p className="text-body-md text-gray-900">{selectedEntry.description}</p>
                  <p className="text-label-md text-gray-500">Entity</p>
                  <p className="text-body-md text-gray-900">{selectedEntry.entity ?? '—'} / {selectedEntry.entityId ?? '—'}</p>
                  <p className="text-label-md text-gray-500">Performed By</p>
                  <p className="text-body-md text-gray-900">{selectedEntry.performedBy}</p>
                  <p className="text-label-md text-gray-500">Timestamp</p>
                  <p className="text-body-md text-gray-900">{formatTimestamp(selectedEntry.timestamp)}</p>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
