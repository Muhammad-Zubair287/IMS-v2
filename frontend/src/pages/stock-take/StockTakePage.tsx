import { useState } from 'react'
import { ClipboardList, Plus, Search, CheckCircle, Clock, AlertCircle, XCircle } from 'lucide-react'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useDebounce } from '@/hooks/useDebounce'
import { useStockTakes } from '@/features/stock-takes/hooks/useStockTakes'
import { StockTakeWizardModal } from '@/features/stock-takes/components/StockTakeWizardModal'
import type { StockTakeResponse } from '@/features/stock-takes/types'

// ── Types ──────────────────────────────────────────────────────────────────────

type SessionStatus = 'in-progress' | 'completed' | 'pending' | 'cancelled' | 'review'

interface StockTakeSession {
  id: string
  reference: string
  warehouse: string
  startedAt: string
  completedAt?: string
  itemsCount: number
  itemsCounted: number
  discrepancies: number
  performedBy: string
  status: SessionStatus
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso))
}

const STATUS_CONFIG: Record<SessionStatus, { label: string; cls: string; icon: React.ReactNode }> = {
  'in-progress': { label: 'In Progress', cls: 'bg-accent-tint text-accent',     icon: <Clock className="w-3.5 h-3.5" />        },
  completed:     { label: 'Completed',   cls: 'bg-success-bg text-success',     icon: <CheckCircle className="w-3.5 h-3.5" />   },
  pending:       { label: 'Scheduled',   cls: 'bg-warning-bg text-warning',     icon: <AlertCircle className="w-3.5 h-3.5" />   },
  review:        { label: 'In Review',   cls: 'bg-warning-bg text-warning',     icon: <AlertCircle className="w-3.5 h-3.5" />   },
  cancelled:     { label: 'Cancelled',   cls: 'bg-gray-100 text-gray-500',       icon: <XCircle className="w-3.5 h-3.5" />       },
}

function ProgressBar({ counted, total }: { counted: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((counted / total) * 100)
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full bg-accent rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-label-sm tabular-nums text-gray-700 font-medium w-8 text-right">{pct}%</span>
    </div>
  )
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: 8 }).map((_, i) => (
        <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded" /></td>
      ))}
    </tr>
  )
}

function mapStockTakeStatus(status: StockTakeResponse['status']): SessionStatus {
  if (status === 'completed') return 'completed'
  if (status === 'cancelled') return 'cancelled'
  if (status === 'review') return 'review'
  if (status === 'draft') return 'pending'
  return 'in-progress'
}

function toSession(stockTake: StockTakeResponse): StockTakeSession {
  const itemsCount = stockTake.summary?.productsExpected ?? stockTake.countLines.length
  const itemsCounted = stockTake.summary?.productsCounted ?? stockTake.countLines.filter((line) => line.countedQty !== undefined).length
  const discrepancies = stockTake.summary?.discrepancies ?? stockTake.countLines.filter((line) => line.status === 'discrepancy').length

  return {
    id: stockTake.id,
    reference: `ST-${stockTake.id.slice(-6).toUpperCase()}`,
    warehouse: stockTake.warehouseId,
    startedAt: stockTake.startedAt ?? stockTake.createdAt,
    completedAt: stockTake.completedAt,
    itemsCount,
    itemsCounted,
    discrepancies,
    performedBy: stockTake.createdBy,
    status: mapStockTakeStatus(stockTake.status),
  }
}

// ── Summary cards ──────────────────────────────────────────────────────────────

function SummaryCards({ sessions }: { sessions: StockTakeSession[] }) {
  const total = sessions.length
  const completed = sessions.filter((s) => s.status === 'completed').length
  const inProgress = sessions.filter((s) => s.status === 'in-progress').length
  const totalDiscrepancies = sessions.reduce((acc, s) => acc + s.discrepancies, 0)
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      {[
        { label: 'Total Sessions',     value: String(total),             sub: 'all time' },
        { label: 'Completed',          value: String(completed),         sub: 'sessions' },
        { label: 'In Progress',        value: String(inProgress),        sub: 'active now' },
        { label: 'Total Discrepancies',value: String(totalDiscrepancies), sub: 'items needing review' },
      ].map((s) => (
        <div key={s.label} className="bg-white rounded-card shadow-level-1 px-5 py-4">
          <p className="text-label-md text-gray-500 uppercase tracking-wide">{s.label}</p>
          <p className="text-display-sm font-bold tabular-nums text-gray-900 mt-0.5">{s.value}</p>
          <p className="text-label-md text-gray-400 mt-0.5">{s.sub}</p>
        </div>
      ))}
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function StockTakePage() {
  const canUseStockTake = useFeature(FEATURES.STOCK_TAKES)
  const [isWizardOpen, setIsWizardOpen] = useState(false)
  const [showActiveOnly, setShowActiveOnly] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 500)
  const { data, isLoading, isError } = useStockTakes({ limit: 50 })

  const allSessions = (data?.stockTakes ?? []).map(toSession)
  const activeSessions = allSessions.filter((session) => session.status === 'in-progress' || session.status === 'review')

  if (!canUseStockTake) {
    return (
      <LockedFeatureCard
        feature="Stock Take"
        requiredTier="growth"
        description="Run full or partial stock counts, track discrepancies, and reconcile inventory against system records."
      />
    )
  }

  const sessions = allSessions.filter(
    (s) =>
      (!showActiveOnly || s.status === 'in-progress' || s.status === 'review') &&
      (
        debouncedSearch === '' ||
        s.reference.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        s.warehouse.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        s.performedBy.toLowerCase().includes(debouncedSearch.toLowerCase())
      ),
  )

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Stock Take</h1>
          <p className="text-body-md text-gray-500 mt-0.5">Schedule and manage inventory count sessions</p>
        </div>
        <button
          type="button"
          onClick={() => setIsWizardOpen(true)}
          className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          New Session
        </button>
      </div>

      {activeSessions.length > 0 && (
        <div className="rounded-card border border-warning/30 bg-warning-bg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-label-md font-semibold text-gray-900">
              {activeSessions.length} active stock take session{activeSessions.length !== 1 ? 's' : ''}
            </p>
            <p className="text-body-sm text-gray-700">
              Track in-progress counts and push sessions to review before final completion.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowActiveOnly((prev) => !prev)}
            className="h-9 px-4 rounded-btn border border-gray-300 bg-white text-label-md text-gray-700 hover:bg-gray-50 transition-colors"
          >
            {showActiveOnly ? 'Show All Sessions' : 'Show Active Only'}
          </button>
        </div>
      )}

      {/* ── Summary ── */}
      {isLoading ? (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-white rounded-card shadow-level-1 animate-pulse" />
          ))}
        </div>
      ) : (
        <SummaryCards sessions={allSessions} />
      )}

      {/* ── Toolbar ── */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sessions…"
            className="w-full h-9 pl-9 pr-3 rounded-btn border border-gray-300 text-body-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Reference</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Warehouse</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Started</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Completed</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold w-40">Progress</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold text-right">Discrepancies</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Performed By</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
                : isError
                ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center">
                      <p className="text-body-md text-danger">Failed to load stock take sessions. Please try again.</p>
                    </td>
                  </tr>
                )
                : sessions.length === 0
                ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <ClipboardList className="w-10 h-10 text-gray-300" />
                        <p className="text-body-md text-gray-500">No sessions found. Schedule your first stock take.</p>
                      </div>
                    </td>
                  </tr>
                )
                : sessions.map((s) => {
                  const cfg = STATUS_CONFIG[s.status]
                  return (
                    <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-label-md font-mono text-accent">{s.reference}</td>
                      <td className="px-4 py-3 text-body-sm text-gray-900">{s.warehouse}</td>
                      <td className="px-4 py-3 text-body-sm text-gray-600">{formatDate(s.startedAt)}</td>
                      <td className="px-4 py-3 text-body-sm text-gray-600">{s.completedAt ? formatDate(s.completedAt) : '—'}</td>
                      <td className="px-4 py-3">
                        <ProgressBar counted={s.itemsCounted} total={s.itemsCount} />
                        <p className="text-label-sm text-gray-400 mt-0.5 tabular-nums">
                          {s.itemsCounted.toLocaleString()} / {s.itemsCount.toLocaleString()} items
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`text-body-sm font-semibold tabular-nums ${s.discrepancies > 0 ? 'text-danger' : 'text-success'}`}>
                          {s.discrepancies}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-body-sm text-gray-600">{s.performedBy}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-chip text-label-sm font-medium ${cfg.cls}`}>
                          {cfg.icon}
                          {cfg.label}
                        </span>
                      </td>
                    </tr>
                  )
                })
              }
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
          <p className="text-label-md text-gray-500">Showing {sessions.length} of {allSessions.length} sessions</p>
          <div className="flex items-center gap-2">
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">← Prev</button>
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">Next →</button>
          </div>
        </div>
      </div>

      {isWizardOpen && <StockTakeWizardModal onClose={() => setIsWizardOpen(false)} />}
    </div>
  )
}
