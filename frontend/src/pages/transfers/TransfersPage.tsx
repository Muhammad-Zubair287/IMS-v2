import { useMemo, useState } from 'react'
import { ArrowLeftRight, Plus, Search, Calendar, X } from 'lucide-react'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import { useDebounce } from '@/hooks/useDebounce'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useTransactions, useCreateTransfer } from '@/features/transactions/hooks/useTransactions'
import { useProducts } from '@/features/products/hooks/useProducts'
import { useWarehousesSimple } from '@/features/warehouses/hooks/useWarehouses'
import { useAuthStore } from '@/store/authStore'
import type { TransactionResponse } from '@/features/transactions/types'

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso))
}

type TransferStatus = 'pending' | 'in-transit' | 'completed' | 'cancelled'

function mapStatus(status: string): TransferStatus {
  const s = (status || '').toLowerCase()
  if (s === 'cancelled' || s === 'rejected') return 'cancelled'
  if (s === 'completed' || s === 'approved') return 'completed'
  if (s === 'pending_approval' || s === 'pending') return 'pending'
  return 'in-transit'
}

const STATUS_CONFIG: Record<TransferStatus, { label: string; cls: string; icon: React.ReactNode }> = {
  pending: { label: 'Pending', cls: 'bg-warning-bg text-warning', icon: <Calendar className="w-3.5 h-3.5" /> },
  'in-transit': { label: 'In Transit', cls: 'bg-accent-tint text-accent', icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
  completed: { label: 'Completed', cls: 'bg-success-bg text-success', icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
  cancelled: { label: 'Cancelled', cls: 'bg-gray-100 text-gray-500', icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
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

interface NewTransferModalProps {
  open: boolean
  onClose: () => void
}

function NewTransferModal({ open, onClose }: NewTransferModalProps) {
  const productsQuery = useProducts({ limit: 100, status: 'active' })
  const warehousesQuery = useWarehousesSimple()
  const createTransfer = useCreateTransfer()
  const user = useAuthStore((s) => s.user)

  const [productId, setProductId] = useState('')
  const [fromWarehouseId, setFromWarehouseId] = useState('')
  const [toWarehouseId, setToWarehouseId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')

  if (!open) return null

  const products = productsQuery.data?.products ?? []
  const warehouses = warehousesQuery.data ?? []
  const selectedProduct = products.find((p) => p.id === productId)

  async function submit() {
    if (!productId || !fromWarehouseId || !toWarehouseId || !quantity) return
    if (fromWarehouseId === toWarehouseId) return
    await createTransfer.mutateAsync({
      productId,
      fromWarehouseId,
      toWarehouseId,
      quantity: Number(quantity),
      unitCost: selectedProduct?.costPrice ?? 0,
      reference: reference || undefined,
      notes: notes || undefined,
      requiresApproval: user?.role === 'staff',
    })
    onClose()
    setProductId('')
    setFromWarehouseId('')
    setToWarehouseId('')
    setQuantity('')
    setReference('')
    setNotes('')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-xl rounded-card bg-white shadow-level-2">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-heading-sm font-semibold text-gray-900">New Transfer</h2>
          <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 px-5 py-4">
          <label className="text-label-md text-gray-700">
            Product
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent">
              <option value="">Select product</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
            </select>
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-label-md text-gray-700">
              From warehouse
              <select value={fromWarehouseId} onChange={(e) => setFromWarehouseId(e.target.value)} className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent">
                <option value="">Select source</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </label>

            <label className="text-label-md text-gray-700">
              To warehouse
              <select value={toWarehouseId} onChange={(e) => setToWarehouseId(e.target.value)} className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent">
                <option value="">Select destination</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-label-md text-gray-700">
              Quantity
              <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent" />
            </label>
            <label className="text-label-md text-gray-700">
              Reference (optional)
              <input value={reference} onChange={(e) => setReference(e.target.value)} className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent" />
            </label>
          </div>

          <label className="text-label-md text-gray-700">
            Notes (optional)
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="mt-1 w-full rounded-btn border border-gray-300 px-3 py-2 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent" />
          </label>

          {(fromWarehouseId && toWarehouseId && fromWarehouseId === toWarehouseId) && (
            <p className="text-label-sm text-danger">Source and destination warehouse must be different.</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-4">
          <button onClick={onClose} className="h-9 rounded-btn border border-gray-300 px-4 text-label-md text-gray-700 hover:bg-gray-50">Cancel</button>
          <button
            onClick={() => void submit()}
            disabled={createTransfer.isPending || !productId || !fromWarehouseId || !toWarehouseId || !quantity || fromWarehouseId === toWarehouseId}
            className="h-9 rounded-btn bg-accent px-4 text-label-md font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {createTransfer.isPending ? 'Creating...' : 'Create Transfer'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function TransfersPage() {
  const canUseMultiWarehouse = useFeature(FEATURES.MULTI_WAREHOUSE)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const debouncedSearch = useDebounce(search, 500)

  const { data, isLoading, isError } = useTransactions({
    type: 'TRANSFER',
    search: debouncedSearch || undefined,
    limit: 100,
  })

  if (!canUseMultiWarehouse) {
    return (
      <LockedFeatureCard
        feature="Inter-Warehouse Transfers"
        requiredTier="growth"
        description="Move inventory between your warehouses with full audit trail and status tracking."
      />
    )
  }

  const transfers = data?.transactions ?? []
  const total = data?.total ?? 0

  const stats = useMemo(() => {
    const active = transfers.filter((t) => {
      const s = mapStatus(t.status)
      return s === 'pending' || s === 'in-transit'
    }).length
    const completed = transfers.filter((t) => mapStatus(t.status) === 'completed').length
    const totalItems = transfers.reduce((acc, t) => acc + Math.abs(t.quantity), 0)
    const pending = transfers.filter((t) => mapStatus(t.status) === 'pending').length
    return { active, completed, totalItems, pending }
  }, [transfers])

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      <NewTransferModal open={showModal} onClose={() => setShowModal(false)} />

      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Transfers</h1>
          <p className="text-body-md text-gray-500 mt-0.5">Move inventory between warehouses</p>
        </div>
        <button onClick={() => setShowModal(true)} className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2">
          <Plus className="w-4 h-4" />
          New Transfer
        </button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Active Transfers', value: String(stats.active) },
          { label: 'Completed', value: String(stats.completed) },
          { label: 'Total Items', value: String(stats.totalItems) },
          { label: 'Pending Review', value: String(stats.pending) },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-card shadow-level-1 px-5 py-4">
            <p className="text-label-md text-gray-500 uppercase tracking-wide">{s.label}</p>
            <p className="text-display-sm font-bold tabular-nums text-gray-900 mt-0.5">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transfers…"
            className="w-full h-9 pl-9 pr-3 rounded-btn border border-gray-300 text-body-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
        </div>
      </div>

      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Reference</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">From</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">To</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold text-right">Items</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Initiated</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Initiated By</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
                : isError
                ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center">
                      <p className="text-body-md text-danger">Failed to load transfers. Please try again.</p>
                    </td>
                  </tr>
                )
                : transfers.length === 0
                ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center">
                      <p className="text-body-md text-gray-500">No transfers found. Create your first inter-warehouse transfer.</p>
                    </td>
                  </tr>
                )
                : transfers.map((t: TransactionResponse) => {
                  const status = mapStatus(t.status)
                  const cfg = STATUS_CONFIG[status]
                  return (
                    <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-label-md font-mono text-accent">{t.reference ?? '—'}</td>
                      <td className="px-4 py-3 text-body-sm text-gray-900">{t.warehouseName}</td>
                      <td className="px-4 py-3 text-body-sm text-gray-900">{t.toWarehouseName ?? '—'}</td>
                      <td className="px-4 py-3 text-body-sm text-right font-semibold text-gray-900">{Math.abs(t.quantity)}</td>
                      <td className="px-4 py-3 text-body-sm text-gray-600">{formatDate(t.createdAt)}</td>
                      <td className="px-4 py-3 text-body-sm text-gray-600">{t.performedBy}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-chip text-label-sm font-medium ${cfg.cls}`}>
                          {cfg.icon}
                          {cfg.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
          <p className="text-label-md text-gray-500">Showing {transfers.length} of {total} transfers</p>
          <div className="flex items-center gap-2">
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">← Prev</button>
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">Next →</button>
          </div>
        </div>
      </div>
    </div>
  )
}
