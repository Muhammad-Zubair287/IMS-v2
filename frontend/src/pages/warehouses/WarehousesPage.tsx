import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Warehouse, Plus, Search, MapPin, Package, TrendingUp } from 'lucide-react'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useWarehouses } from '@/features/warehouses/hooks/useWarehouses'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/lib/utils'
import type { WarehouseResponse } from '@/features/warehouses/types'

// ── Helpers ────────────────────────────────────────────────────────────────────

function useCurrency() {
  return useAuthStore((s) => s.user?.currency ?? 'USD')
}

function capacityColour(pct: number) {
  if (pct >= 90) return 'bg-danger'
  if (pct >= 70) return 'bg-warning'
  return 'bg-success'
}

const TYPE_BADGE: Record<string, string> = {
  owned: 'bg-blue-50 text-blue-700',
  leased: 'bg-purple-50 text-purple-700',
  '3pl': 'bg-amber-50 text-amber-700',
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-card shadow-level-1 p-5 animate-pulse space-y-3">
      <div className="h-6 bg-gray-100 rounded w-2/3" />
      <div className="h-4 bg-gray-100 rounded w-1/2" />
      <div className="h-3 bg-gray-100 rounded-full w-full" />
      <div className="flex gap-4">
        <div className="h-4 bg-gray-100 rounded w-1/3" />
        <div className="h-4 bg-gray-100 rounded w-1/3" />
      </div>
    </div>
  )
}

// ── Warning banner for near-capacity ──────────────────────────────────────────

function CapacityBanner({ warehouses }: { warehouses: WarehouseResponse[] }) {
  const critical = warehouses.filter((w) => w.capacityUsed >= 90 && w.status === 'active')
  if (critical.length === 0) return null
  return (
    <div className="bg-danger-bg border border-danger/20 rounded-card px-4 py-3 flex items-center gap-3">
      <TrendingUp className="w-5 h-5 text-danger flex-shrink-0" />
      <p className="text-body-sm text-danger font-medium">
        {critical.length} warehouse{critical.length > 1 ? 's are' : ' is'} at or above 90% capacity:{' '}
        {critical.map((w) => w.name).join(', ')}. Consider expanding or redistributing stock.
      </p>
    </div>
  )
}

// ── Warehouse card (W2 grid item) ──────────────────────────────────────────────

function WarehouseCard({
  warehouse,
  onView,
  onEdit,
  canEdit,
}: {
  warehouse: WarehouseResponse
  onView: (id: string) => void
  onEdit: (id: string) => void
  canEdit: boolean
}) {
  const currency = useCurrency()
  const isInactive = warehouse.status === 'inactive'
  return (
    <div
      className={[
        'bg-white rounded-card shadow-level-1 p-5 flex flex-col gap-4 transition-shadow hover:shadow-level-2',
        isInactive ? 'opacity-60' : '',
      ].join(' ')}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="w-10 h-10 rounded-lg bg-accent-tint flex items-center justify-center flex-shrink-0">
          <Warehouse className="w-5 h-5 text-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-heading-sm font-semibold text-gray-900 truncate">{warehouse.name}</p>
          <p className="text-label-md text-gray-500 font-mono tabular-nums">{warehouse.code}</p>
        </div>
        <span
          className={[
            'flex-shrink-0 px-2 py-0.5 rounded-tag text-label-sm font-medium capitalize',
            TYPE_BADGE[warehouse.warehouseType] ?? 'bg-gray-100 text-gray-600',
          ].join(' ')}
        >
          {warehouse.warehouseType}
        </span>
      </div>

      {/* Location */}
      <div className="flex items-center gap-1.5 text-body-sm text-gray-500">
        <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
        <span>{warehouse.location}</span>
      </div>

      {/* Capacity bar */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-label-md text-gray-500">Capacity</span>
          <span
            className={[
              'text-label-md font-semibold tabular-nums',
              warehouse.capacityUsed >= 90
                ? 'text-danger'
                : warehouse.capacityUsed >= 70
                ? 'text-warning'
                : 'text-success',
            ].join(' ')}
          >
            {warehouse.capacityUsed}%
          </span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${capacityColour(warehouse.capacityUsed)}`}
            style={{ width: `${warehouse.capacityUsed}%` }}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4 pt-1 border-t border-gray-100">
        <div className="flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-label-md text-gray-600 tabular-nums">
            {warehouse.totalSKUs.toLocaleString()} SKUs
          </span>
        </div>
        <div className="text-label-md text-gray-600 tabular-nums">
          {formatCurrency(warehouse.totalValueCents, currency)}
        </div>
        <div className="ml-auto">
          <span
            className={[
              'px-2 py-0.5 rounded-chip text-label-sm font-medium',
              warehouse.status === 'active'
                ? 'bg-success-bg text-success'
                : 'bg-gray-100 text-gray-500',
            ].join(' ')}
          >
            {warehouse.status}
          </span>
        </div>
      </div>

      <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onView(warehouse.id)}
          className="h-8 px-3 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors"
        >
          View Warehouse
        </button>
        {canEdit ? (
          <button
            type="button"
            onClick={() => onEdit(warehouse.id)}
            className="h-8 px-3 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Edit
          </button>
        ) : null}
      </div>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function WarehousesPage() {
  const navigate = useNavigate()
  const canUseMultiWarehouse = useFeature(FEATURES.MULTI_WAREHOUSE)
  const [search, setSearch] = useState('')
  const user = useAuthStore((s) => s.user)
  const { data, isLoading, isError } = useWarehouses(search ? { search } : undefined)

  if (!canUseMultiWarehouse) {
    return (
      <LockedFeatureCard
        feature="Multi-Warehouse Management"
        requiredTier="growth"
        description="Manage multiple warehouse locations, track utilization, and redistribute stock between sites."
      />
    )
  }

  const warehouses = data?.warehouses ?? []
  const activeCount = warehouses.filter((w) => w.status === 'active').length
  const canEdit = user?.role === 'admin' || user?.role === 'manager'

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Warehouses</h1>
          <p className="text-body-md text-gray-500 mt-0.5">
            {activeCount} active location{activeCount !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => navigate({ to: '/warehouses/new' })}
          className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Warehouse
        </button>
      </div>

      {/* ── Capacity warnings ── */}
      <CapacityBanner warehouses={warehouses} />

      {/* ── Toolbar ── */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search warehouses…"
            className="w-full h-9 pl-9 pr-3 rounded-btn border border-gray-300 text-body-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
        </div>
      </div>

      {/* ── Grid ── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">Failed to load warehouses</p>
          <p className="text-body-md text-gray-500 mt-1">Check your connection and try again.</p>
        </div>
      ) : warehouses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
            <Warehouse className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-heading-md font-semibold text-gray-900 mb-1">No warehouses found</h3>
          <p className="text-body-md text-gray-500">
            {search ? 'Try adjusting your search.' : 'Add your first warehouse to get started.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {warehouses.map((w) => (
            <WarehouseCard
              key={w.id}
              warehouse={w}
              canEdit={canEdit}
              onView={(id) => navigate({ to: '/warehouses/:warehouseId', params: { warehouseId: id } })}
              onEdit={(id) => navigate({ to: '/warehouses/:warehouseId/edit', params: { warehouseId: id } })}
            />
          ))}
        </div>
      )}
    </div>
  )
}
