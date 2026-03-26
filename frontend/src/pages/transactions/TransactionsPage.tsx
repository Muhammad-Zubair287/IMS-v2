import { useState } from 'react'
import { ArrowDownCircle, ArrowUpCircle, RefreshCw, ArrowLeftRight, Search, Filter, Download } from 'lucide-react'
import { useTransactions, useTransactionStats } from '@/features/transactions/hooks/useTransactions'
import { TransactionWizardModal } from '@/features/transactions/components/TransactionWizardModal'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/lib/utils'
import { useDebounce } from '@/hooks/useDebounce'
import type { TransactionResponse } from '@/features/transactions/types'

// ── Types ──────────────────────────────────────────────────────────────────────

type TxType = 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT' | 'TRANSFER' | 'RETURN'
type TxStatus = 'completed' | 'pending' | 'cancelled'

// ── Helpers ────────────────────────────────────────────────────────────────────

function useCurrency() {
  return useAuthStore((s) => s.user?.currency ?? 'USD')
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

function warehouseLabel(tx: TransactionResponse): string {
  if (tx.type === 'TRANSFER' && tx.toWarehouseName) {
    return `${tx.warehouseName} → ${tx.toWarehouseName}`
  }
  return tx.warehouseName
}

// ── Type chip ──────────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<TxType, { label: string; icon: React.ReactNode; cls: string }> = {
  STOCK_IN:   { label: 'Stock In',   icon: <ArrowDownCircle className="w-3.5 h-3.5" />,  cls: 'bg-success-bg text-success' },
  STOCK_OUT:  { label: 'Stock Out',  icon: <ArrowUpCircle className="w-3.5 h-3.5" />,    cls: 'bg-danger-bg text-danger'   },
  ADJUSTMENT: { label: 'Adjustment', icon: <RefreshCw className="w-3.5 h-3.5" />,         cls: 'bg-warning-bg text-warning' },
  TRANSFER:   { label: 'Transfer',   icon: <ArrowLeftRight className="w-3.5 h-3.5" />,   cls: 'bg-accent-tint text-accent' },
  RETURN:     { label: 'Return',     icon: <ArrowDownCircle className="w-3.5 h-3.5" />,  cls: 'bg-purple-50 text-purple-700' },
}

function TypeChip({ type }: { type: TxType }) {
  const cfg = TYPE_CONFIG[type]
  if (!cfg) return <span className="text-gray-500 text-label-sm">{type}</span>
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-chip text-label-sm font-medium whitespace-nowrap ${cfg.cls}`}>
      {cfg.icon}
      {cfg.label}
    </span>
  )
}

const STATUS_CLS: Record<TxStatus, string> = {
  completed: 'bg-success-bg text-success',
  pending:   'bg-warning-bg text-warning',
  cancelled: 'bg-gray-100 text-gray-500',
}

// ── Skeleton row ───────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: 9 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-gray-100 rounded" />
        </td>
      ))}
    </tr>
  )
}

// ── Summary stats ──────────────────────────────────────────────────────────────

function SummaryCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-card shadow-level-1 px-5 py-4">
      <p className="text-label-md text-gray-500 uppercase tracking-wide">{label}</p>
      <p className="text-display-sm font-bold tabular-nums text-gray-900 mt-0.5">{value}</p>
      {sub && <p className="text-label-md text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

const TYPE_FILTERS = ['All', 'Stock In', 'Stock Out', 'Transfer', 'Adjustment', 'Return', 'Pending'] as const
type TypeFilter = (typeof TYPE_FILTERS)[number]

const FILTER_TO_API: Record<TypeFilter, { type?: string; status?: string }> = {
  All:          {},
  'Stock In':   { type: 'STOCK_IN' },
  'Stock Out':  { type: 'STOCK_OUT' },
  Transfer:     { type: 'TRANSFER' },
  Adjustment:   { type: 'ADJUSTMENT' },
  Return:       { type: 'RETURN' },
  Pending:      { status: 'pending_approval' },
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function TransactionsPage() {
  const currency = useCurrency()
  const [isWizardOpen, setIsWizardOpen] = useState(false)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All')
  const [search, setSearch] = useState('')
  const [cursor, setCursor] = useState<string | undefined>(undefined)
  const [cursorHistory, setCursorHistory] = useState<string[]>([])
  const debouncedSearch = useDebounce(search, 500)
  const apiFilter = FILTER_TO_API[typeFilter]
  const { data, isLoading, isError } = useTransactions({
    ...apiFilter,
    cursor,
    search: debouncedSearch || undefined,
    limit: 50,
  })
  const { data: stats, isLoading: isStatsLoading, isError: isStatsError } = useTransactionStats()

  const transactions = data?.transactions ?? []
  const total = data?.total ?? 0

  const nextCursor = data?.nextCursor
  const hasPreviousCursor = cursorHistory.length > 0

  function applyFilter(nextFilter: TypeFilter) {
    setTypeFilter(nextFilter)
    setCursor(undefined)
    setCursorHistory([])
  }

  function applySearch(nextSearch: string) {
    setSearch(nextSearch)
    setCursor(undefined)
    setCursorHistory([])
  }

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Transactions</h1>
          <p className="text-body-md text-gray-500 mt-0.5">Full audit trail of all inventory movements. Labels are historical snapshots from transaction-time data.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="h-10 px-4 rounded-btn border border-gray-300 bg-white text-label-md font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            type="button"
            onClick={() => setIsWizardOpen(true)}
            className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2"
          >
            + New Transaction
          </button>
        </div>
      </div>

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {isStatsLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-white rounded-card shadow-level-1 animate-pulse" />
          ))}

        {!isStatsLoading && isStatsError && (
          <div className="col-span-2 xl:col-span-4 bg-danger-bg border border-danger/20 rounded-card px-5 py-4">
            <p className="text-body-sm font-medium text-danger">Failed to load transaction stats. Table data is still available below.</p>
          </div>
        )}

        {!isStatsLoading && !isStatsError && (
          <>
            <SummaryCard label="Today's transactions" value={String(stats?.todayCount ?? '—')} sub={stats ? `${stats.pendingCount} pending approval` : undefined} />
            <SummaryCard label="Stock In value" value={stats ? formatCurrency(stats.todayStockInValueCents, currency) : '—'} sub="today" />
            <SummaryCard label="Stock Out value" value={stats ? formatCurrency(stats.todayStockOutValueCents, currency) : '—'} sub="today" />
            <SummaryCard label="Pending approval" value={String(stats?.pendingCount ?? '—')} sub="requires action" />
          </>
        )}
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => applySearch(e.target.value)}
            placeholder="Search reference, SKU, product…"
            className="w-72 h-9 pl-9 pr-3 rounded-btn border border-gray-300 text-body-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
        </div>

        {/* Type filters */}
        <div className="flex items-center gap-1 flex-wrap">
          {TYPE_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => applyFilter(f)}
              className={[
                'h-8 px-3 rounded-btn text-label-md font-medium transition-colors',
                typeFilter === f
                  ? 'bg-accent text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50',
              ].join(' ')}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="sm:ml-auto flex items-center gap-2">
          <button className="h-9 px-3 rounded-btn border border-gray-300 bg-white text-label-md text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Filters
          </button>
        </div>
      </div>

      <p className="text-label-md text-gray-500">
        Search and filters are applied server-side with cursor pagination for high-volume transaction history.
      </p>

      {/* ── Table ── */}
      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold whitespace-nowrap">Reference</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Type</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">SKU</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Product</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Warehouse</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold text-right">Qty</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold text-right">Total Cost</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Performed By</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Date</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
                : isError
                ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-16 text-center">
                      <p className="text-body-md text-danger">Failed to load transactions. Please try again.</p>
                    </td>
                  </tr>
                )
                : transactions.length === 0
                ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-16 text-center">
                      <p className="text-body-md text-gray-500">No transactions match your filters.</p>
                    </td>
                  </tr>
                )
                : transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-label-md font-mono text-accent whitespace-nowrap">{tx.reference ?? '—'}</td>
                    <td className="px-4 py-3"><TypeChip type={tx.type as TxType} /></td>
                    <td className="px-4 py-3 text-body-sm font-mono text-gray-700">{tx.sku}</td>
                    <td className="px-4 py-3 text-body-sm text-gray-900 max-w-xs truncate">{tx.productName}</td>
                    <td className="px-4 py-3 text-body-sm text-gray-600 whitespace-nowrap">{warehouseLabel(tx)}</td>
                    <td className="px-4 py-3 text-body-sm tabular-nums text-right font-semibold text-gray-900">
                      {tx.quantity > 0 ? '+' : ''}{tx.quantity.toLocaleString()}
                    </td>
                    <td className={`px-4 py-3 text-body-sm tabular-nums text-right font-semibold ${tx.totalCost < 0 ? 'text-danger' : 'text-gray-900'}`}>
                      {formatCurrency(tx.totalCost, currency)}
                    </td>
                    <td className="px-4 py-3 text-body-sm text-gray-600">{tx.performedBy}</td>
                    <td className="px-4 py-3 text-body-sm text-gray-500 whitespace-nowrap">{formatDate(tx.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-chip text-label-sm font-medium capitalize ${STATUS_CLS[tx.status as TxStatus] ?? 'bg-gray-100 text-gray-500'}`}>
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>

        {/* ── Pagination footer ── */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
          <p className="text-label-md text-gray-500">Showing {transactions.length} of {total} transactions</p>
          <div className="flex items-center gap-2">
            <button
              disabled={!hasPreviousCursor}
              className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed"
              onClick={() => {
                if (!hasPreviousCursor) return
                const previousCursor = cursorHistory[cursorHistory.length - 1]
                setCursor(previousCursor || undefined)
                setCursorHistory((prev) => prev.slice(0, prev.length - 1))
              }}
            >
              ← Prev
            </button>
            <button
              disabled={!nextCursor}
              className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed"
              onClick={() => {
                if (!nextCursor) return
                setCursorHistory((prev) => [...prev, cursor ?? ''])
                setCursor(nextCursor)
              }}
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {isWizardOpen && <TransactionWizardModal onClose={() => setIsWizardOpen(false)} />}
    </div>
  )
}
