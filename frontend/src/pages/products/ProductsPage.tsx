import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  Package, Plus, Search, AlertTriangle, TrendingDown, RefreshCw,
  Eye, Pencil, MoreVertical, Zap, Download, SlidersHorizontal, X,
  ChevronDown, ChevronUp, PackagePlus,
} from 'lucide-react'
import { useProducts, useDeleteProduct } from '@/features/products/hooks/useProducts'
import { AddProductModal, EditProductModal, RecordStockInModal } from '@/features/products/components'
import { useWarehousesSimple } from '@/features/warehouses/hooks/useWarehouses'
import type { Product } from '@/types/product.types'
import type { ProductListParams } from '@/features/products/types/types'
import { useAuthStore } from '@/store/authStore'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import { formatCurrency } from '@/lib/utils'
import { useDebounce } from '@/hooks/useDebounce'
import { useCustomFields } from '@/features/custom-fields/hooks/useCustomFields'

// ── Helpers ────────────────────────────────────────────────────────────────────

function useCurrency() {
  return useAuthStore((s) => s.user?.currency ?? 'USD')
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

// Generate a stable colour from a string (category dot)
const CAT_COLOURS = [
  'bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-amber-500',
  'bg-red-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500',
]
function categoryColour(cat: string) {
  let n = 0
  for (let i = 0; i < cat.length; i++) n += cat.charCodeAt(i)
  return CAT_COLOURS[n % CAT_COLOURS.length]
}

function StockStatusBadge({ qty, reorderPoint }: { qty: number; reorderPoint: number }) {
  if (qty === 0)
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-label-sm font-medium bg-red-50 text-danger">
        Out of Stock
      </span>
    )
  if (qty <= reorderPoint)
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-label-sm font-medium bg-amber-50 text-warning">
        Low Stock
      </span>
    )
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-label-sm font-medium bg-green-50 text-success">
      In Stock
    </span>
  )
}

// ── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="animate-pulse h-14">
      {Array.from({ length: 10 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-gray-100 rounded" />
        </td>
      ))}
    </tr>
  )
}

// ── Stat card ──────────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, variant = 'default' }: {
  icon: React.ReactNode
  label: string
  value: number | string
  variant?: 'default' | 'warning' | 'danger'
}) {
  const variantClass = variant === 'danger' ? 'text-danger' : variant === 'warning' ? 'text-warning' : 'text-gray-900'

  return (
    <div className="bg-white rounded-card shadow-level-1 px-5 py-4 flex items-center gap-4">
      <div className="flex-shrink-0">{icon}</div>
      <div>
        <p className="text-label-md font-semibold uppercase tracking-wide text-gray-500">{label}</p>
        <p className={`text-display-sm font-bold tabular-nums ${variantClass}`}>{value}</p>
      </div>
    </div>
  )
}

// ── Filter Drawer ─────────────────────────────────────────────────────────────

interface FilterDrawerProps {
  open: boolean
  onClose: () => void
  categories: string[]
  warehouses: { id: string; name: string }[]
  filterCategories: string[]
  filterStatuses: string[]
  filterWarehouseIds: string[]
  onCategoriesChange: (v: string[]) => void
  onStatusesChange: (v: string[]) => void
  onWarehousesChange: (v: string[]) => void
  resultCount: number
  onClearAll: () => void
}

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'discontinued', label: 'Discontinued' },
]

function AccordionSection({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="border-b border-gray-100 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className="w-full flex items-center justify-between px-4 py-3 text-label-md font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
      >
        {title}
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {open && <div className="px-4 pb-3 space-y-2">{children}</div>}
    </div>
  )
}

function FilterDrawer({
  open, onClose, categories, warehouses,
  filterCategories, filterStatuses, filterWarehouseIds,
  onCategoriesChange, onStatusesChange, onWarehousesChange,
  resultCount, onClearAll,
}: FilterDrawerProps) {
  function toggleItem(list: string[], item: string, setList: (v: string[]) => void) {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item])
  }

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/20" onClick={onClose} />}
      <div
        className={[
          'fixed top-0 right-0 h-screen w-96 z-40 bg-white shadow-level-2 flex flex-col transition-transform duration-300',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h3 className="text-heading-sm font-semibold text-gray-900">Filters</h3>
          <div className="flex items-center gap-2">
            <button onClick={onClearAll} className="text-label-md text-accent hover:underline">
              Clear all
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded text-gray-400 hover:bg-gray-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Accordion sections */}
        <div className="flex-1 overflow-y-auto">
          {categories.length > 0 && (
            <AccordionSection title="Category">
              {categories.map((cat) => (
                <label key={cat} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filterCategories.includes(cat)}
                    onChange={() => toggleItem(filterCategories, cat, onCategoriesChange)}
                    className="w-4 h-4 rounded border-gray-300 text-accent focus:ring-accent"
                  />
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${categoryColour(cat)}`} />
                  <span className="text-label-md text-gray-700">{cat}</span>
                </label>
              ))}
            </AccordionSection>
          )}

          <AccordionSection title="Status">
            {STATUS_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterStatuses.includes(opt.value)}
                  onChange={() => toggleItem(filterStatuses, opt.value, onStatusesChange)}
                  className="w-4 h-4 rounded border-gray-300 text-accent focus:ring-accent"
                />
                <span className="text-label-md text-gray-700">{opt.label}</span>
              </label>
            ))}
          </AccordionSection>

          {warehouses.length > 0 && (
            <AccordionSection title="Warehouse">
              {warehouses.map((wh) => (
                <label key={wh.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filterWarehouseIds.includes(wh.id)}
                    onChange={() => toggleItem(filterWarehouseIds, wh.id, onWarehousesChange)}
                    className="w-4 h-4 rounded border-gray-300 text-accent focus:ring-accent"
                  />
                  <span className="text-label-md text-gray-700">{wh.name}</span>
                </label>
              ))}
            </AccordionSection>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full h-10 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors"
          >
            Show {resultCount.toLocaleString()} result{resultCount !== 1 ? 's' : ''}
          </button>
        </div>
      </div>
    </>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function ProductsPage() {
  const navigate = useNavigate()
  const currency = useCurrency()
  const user = useAuthStore((s) => s.user)
  const canUseCustomFields = useFeature(FEATURES.CUSTOM_FIELDS)

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Modals
  const [showModal, setShowModal] = useState(false)
  const [editProduct, setEditProduct] = useState<Product | null>(null)
  const [stockInProduct, setStockInProduct] = useState<Product | null>(null)
  const [openMoreId, setOpenMoreId] = useState<string | null>(null)
  const moreMenuRef = useRef<HTMLDivElement | null>(null)

  // Filters
  const [showFilterDrawer, setShowFilterDrawer] = useState(false)
  const [search, setSearch] = useState('')
  const [filterStatuses, setFilterStatuses] = useState<string[]>([])
  const [filterCategories, setFilterCategories] = useState<string[]>([])
  const [filterWarehouseIds, setFilterWarehouseIds] = useState<string[]>([])
  const [cursor, setCursor] = useState<string | undefined>(undefined)

  const debouncedSearch = useDebounce(search, 500)

  const params: ProductListParams = {
    search: debouncedSearch || undefined,
    status: (filterStatuses[0] as ProductListParams['status']) || undefined,
    sort: 'createdAt',
    order: 'desc',
    limit: 50,
    cursor,
  }

  const { data, isLoading, isError, refetch, isFetching } = useProducts(params)
  const { data: simpleWarehouses = [] } = useWarehousesSimple()
  const { data: productCustomFieldSchema = [] } = useCustomFields(
    { entityType: 'product', includeInactive: false },
    canUseCustomFields,
  )
  const deleteProduct = useDeleteProduct()

  // Warehouse id → name map
  const warehouseNameMap = useMemo<Record<string, string>>(() => {
    const map: Record<string, string> = {}
    simpleWarehouses.forEach((w) => { map[w.id] = w.name })
    return map
  }, [simpleWarehouses])

  const allProducts: Product[] = data?.products ?? []
  const total = data?.meta?.total ?? 0
  const nextCursor = data?.meta?.cursor

  // Client-side filter by category + warehouse (status goes to API)
  const products = useMemo(() => {
    let result = allProducts
    if (filterCategories.length > 0) {
      result = result.filter((p) => p.category != null && filterCategories.includes(p.category))
    }
    if (filterWarehouseIds.length > 0) {
      result = result.filter((p) =>
        p.warehouseStock?.some((ws) => filterWarehouseIds.includes(ws.warehouseId)),
      )
    }
    return result
  }, [allProducts, filterCategories, filterWarehouseIds])

  // Unique categories from loaded products (for filter drawer)
  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>()
    allProducts.forEach((p) => { if (p.category) cats.add(p.category) })
    return Array.from(cats).sort()
  }, [allProducts])

  const lowStockCount = products.filter(
    (p) => p.totalQuantity > 0 && p.totalQuantity <= p.reorderPoint,
  ).length

  const outOfStockCount = products.filter((p) => p.totalQuantity === 0).length

  const activeFiltersCount = filterStatuses.length + filterCategories.length + filterWarehouseIds.length
  const showInListCustomFields = useMemo(
    () => productCustomFieldSchema.filter((field) => field.isActive && field.showInList),
    [productCustomFieldSchema],
  )

  // Selection helpers
  const allSelected = products.length > 0 && products.every((p) => selectedIds.has(p.id))
  const someSelected = selectedIds.size > 0

  function toggleAll() {
    if (allSelected) setSelectedIds(new Set())
    else setSelectedIds(new Set(products.map((p) => p.id)))
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function clearFilters() {
    setFilterStatuses([])
    setFilterCategories([])
    setFilterWarehouseIds([])
    setCursor(undefined)
  }

  // Active chip entries for toolbar
  const activeChips: { key: string; label: string; onRemove: () => void }[] = [
    ...filterStatuses.map((s) => ({
      key: `status-${s}`,
      label: `Status: ${s.charAt(0).toUpperCase() + s.slice(1)}`,
      onRemove: () => setFilterStatuses((prev) => prev.filter((x) => x !== s)),
    })),
    ...filterCategories.map((c) => ({
      key: `cat-${c}`,
      label: `Category: ${c}`,
      onRemove: () => setFilterCategories((prev) => prev.filter((x) => x !== c)),
    })),
    ...filterWarehouseIds.map((id) => ({
      key: `wh-${id}`,
      label: `Warehouse: ${warehouseNameMap[id] ?? id}`,
      onRemove: () => setFilterWarehouseIds((prev) => prev.filter((x) => x !== id)),
    })),
  ]

  const handleDelete = useCallback(
    async (id: string, name: string) => {
      if (!confirm(`Delete "${name}"? This will permanently remove it and cannot be undone.`)) return
      await deleteProduct.mutateAsync(id)
    },
    [deleteProduct],
  )

  useEffect(() => {
    if (!openMoreId) return
    function handleOutside(e: MouseEvent) {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setOpenMoreId(null)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [openMoreId])

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    setCursor(undefined)
  }

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Products</h1>
          <p className="text-body-md text-gray-500 mt-0.5">
            {total.toLocaleString()} product{total !== 1 ? 's' : ''} in your catalogue
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="h-10 px-4 rounded-btn border border-gray-300 bg-white text-label-md font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2">
            Import CSV
          </button>
          <button
            onClick={() => navigate({ to: '/products/new' })}
            className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={<Package className="w-8 h-8 text-accent" />}
          label="Total Products"
          value={total.toLocaleString()}
        />
        <StatCard
          icon={<Package className="w-8 h-8 text-success" />}
          label="Active"
          value={products.filter((p) => p.status === 'active').length.toLocaleString()}
        />
        <StatCard
          icon={<AlertTriangle className="w-8 h-8 text-warning" />}
          label="Low Stock"
          value={lowStockCount}
          variant="warning"
        />
        <StatCard
          icon={<TrendingDown className="w-8 h-8 text-danger" />}
          label="Out of Stock"
          value={outOfStockCount}
          variant="danger"
        />
      </div>

      {/* ── Table toolbar ── */}
      <div className="bg-white rounded-card shadow-level-1 px-4 py-3 space-y-3">
        {/* Top row */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search 280px */}
          <div className="flex items-center gap-2 border border-gray-200 rounded-btn px-3 h-9 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/30 transition-colors min-w-0">
            <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search by name, SKU, barcode..."
              className="flex-1 bg-transparent outline-none text-body-md text-gray-900 placeholder:text-gray-400"
            />
          </div>

          {/* Filters button */}
          <button
            onClick={() => setShowFilterDrawer(true)}
            className="h-9 px-3 rounded-btn border border-gray-200 text-label-md font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-1.5"
          >
            <Zap className="w-4 h-4 text-amber-500" />
            Filters
            {activeFiltersCount > 0 && (
              <span className="ml-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-accent text-white text-xs font-bold">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {/* Right controls */}
          <div className="ml-auto flex items-center gap-2">
            <button className="h-9 px-3 rounded-btn border border-gray-200 text-label-md text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-1.5">
              <Download className="w-4 h-4" />
              Export
            </button>
            <button
              className="h-9 w-9 flex items-center justify-center rounded-btn border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
              aria-label="Toggle columns"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="h-9 w-9 flex items-center justify-center rounded-btn border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors disabled:opacity-50"
              aria-label="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Active filter chips row */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-accent text-label-sm font-medium"
              >
                {chip.label}
                <button
                  onClick={chip.onRemove}
                  className="ml-0.5 rounded-full hover:bg-blue-100 transition-colors p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button
              onClick={clearFilters}
              className="text-label-sm text-gray-500 hover:text-gray-700 hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* ── Bulk action bar ── */}
      {someSelected && (
        <div className="bg-blue-50 border border-accent/20 rounded-card px-4 py-2.5 flex items-center gap-4 text-label-md">
          <span className="font-medium text-accent">
            {selectedIds.size} product{selectedIds.size !== 1 ? 's' : ''} selected
          </span>
          <span className="text-gray-300">·</span>
          <button className="text-gray-700 hover:text-gray-900 hover:underline transition-colors">Export</button>
          <span className="text-gray-300">·</span>
          <button className="text-gray-700 hover:text-gray-900 hover:underline transition-colors">Update Category</button>
          <span className="text-gray-300">·</span>
          <button
            onClick={() => setSelectedIds(new Set())}
            className="text-gray-500 hover:text-gray-700 hover:underline transition-colors"
          >
            Deselect all
          </button>
        </div>
      )}

      {/* ── Table ── */}
      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="w-10 px-3 py-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="w-4 h-4 rounded border-gray-300 text-accent focus:ring-accent"
                  />
                </th>
                <th className="px-4 py-3 text-label-sm font-semibold text-gray-500">Product</th>
                <th className="px-4 py-3 text-label-sm font-semibold text-gray-500">Category</th>
                <th className="px-4 py-3 text-label-sm font-semibold text-gray-500">Warehouse</th>
                <th className="px-4 py-3 text-label-sm font-semibold text-gray-500 text-right">Stock</th>
                <th className="px-4 py-3 text-label-sm font-semibold text-gray-500 text-right">Min Level</th>
                <th className="px-4 py-3 text-label-sm font-semibold text-gray-500 text-right">Value</th>
                <th className="px-4 py-3 text-label-sm font-semibold text-gray-500">Status</th>
                <th className="px-4 py-3 text-label-sm font-semibold text-gray-500">Updated</th>
                <th className="px-4 py-3 text-label-sm font-semibold text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* Loading skeleton */}
              {isLoading &&
                Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}

              {/* Error state */}
              {isError && (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-danger">
                      <AlertTriangle className="w-8 h-8" />
                      <p className="text-body-md font-medium">Failed to load products</p>
                      <button
                        onClick={() => refetch()}
                        className="mt-1 text-label-md text-accent hover:underline"
                      >
                        Try again
                      </button>
                    </div>
                  </td>
                </tr>
              )}

              {/* Empty state */}
              {!isLoading && !isError && products.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center">
                        <Package className="w-7 h-7 text-gray-400" />
                      </div>
                      <p className="text-heading-sm font-semibold text-gray-900">No products found</p>
                      <p className="text-body-md text-gray-500">
                        {search || activeFiltersCount > 0
                          ? 'Try adjusting your search or filters.'
                          : 'Add your first product to get started.'}
                      </p>
                      {!search && activeFiltersCount === 0 && (
                        <button
                          onClick={() => navigate({ to: '/products/new' })}
                          className="mt-1 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          Add Product
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}

              {/* Data rows */}
              {!isLoading &&
                !isError &&
                products.map((product) => {
                  const isLowStock =
                    product.totalQuantity > 0 && product.totalQuantity <= product.reorderPoint
                  const isOutOfStock = product.totalQuantity === 0
                  const stockValue = product.costPrice * product.totalQuantity
                  const warehousesForProduct = product.warehouseStock ?? []
                  const primaryWarehouseName = warehousesForProduct[0]
                    ? (warehouseNameMap[warehousesForProduct[0].warehouseId] ?? 'Warehouse')
                    : null
                  const extraWarehouseCount = warehousesForProduct.length - 1
                  const canEdit = user?.role === 'admin' || user?.role === 'manager'
                  const canDelete = user?.role === 'admin'
                  const isMoreOpen = openMoreId === product.id
                  const isSelected = selectedIds.has(product.id)

                  return (
                    <tr
                      key={product.id ?? product.sku}
                      className={[
                        'group border-b border-gray-100 last:border-0 transition-colors h-14',
                        isSelected
                          ? 'bg-blue-50 border-l-2 border-l-accent'
                          : 'hover:bg-gray-50',
                      ].join(' ')}
                    >
                      {/* Checkbox */}
                      <td className="w-10 px-3 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(product.id)}
                          className="w-4 h-4 rounded border-gray-300 text-accent focus:ring-accent"
                        />
                      </td>

                      {/* Product: Name + SKU */}
                      <td className="px-4 py-3">
                        <p className="text-label-md font-semibold text-gray-900 max-w-xs truncate">
                          {product.name}
                        </p>
                        <p className="text-label-sm font-mono text-gray-500 mt-0.5">{product.sku}</p>
                        {showInListCustomFields.length > 0 ? (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {showInListCustomFields
                              .map((field) => ({
                                key: field.key,
                                label: field.label,
                                value: product.customFields?.[field.key],
                              }))
                              .filter((item) => item.value !== undefined && item.value !== null && String(item.value) !== '')
                              .slice(0, 2)
                              .map((item) => (
                                <span
                                  key={item.key}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-tag bg-gray-100 text-gray-600 text-label-sm"
                                >
                                  <span className="text-gray-500">{item.label}:</span>
                                  <span className="text-gray-700">{String(item.value)}</span>
                                </span>
                              ))}
                          </div>
                        ) : null}
                      </td>

                      {/* Category with colour dot */}
                      <td className="px-4 py-3">
                        {product.category ? (
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${categoryColour(product.category)}`} />
                            <span className="text-label-md text-gray-600 truncate max-w-xs">{product.category}</span>
                          </div>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>

                      {/* Warehouse: first name + "+N" */}
                      <td className="px-4 py-3 text-label-md text-gray-600">
                        {primaryWarehouseName == null ? (
                          <span className="text-gray-300">—</span>
                        ) : extraWarehouseCount > 0 ? (
                          <span
                            title={warehousesForProduct
                              .map((ws) => warehouseNameMap[ws.warehouseId] ?? ws.warehouseId)
                              .join(', ')}
                          >
                            {primaryWarehouseName}{' '}
                            <span className="text-gray-400">+{extraWarehouseCount}</span>
                          </span>
                        ) : (
                          primaryWarehouseName
                        )}
                      </td>

                      {/* Stock */}
                      <td className="px-4 py-3 text-right">
                        <span
                          className={[
                            'text-label-md font-semibold tabular-nums',
                            isOutOfStock ? 'text-danger' : isLowStock ? 'text-warning' : 'text-success',
                          ].join(' ')}
                        >
                          {product.totalQuantity.toLocaleString()}
                        </span>
                      </td>

                      {/* Min Level */}
                      <td className="px-4 py-3 text-right">
                        <span className="text-label-md text-gray-500 tabular-nums">
                          {product.reorderPoint.toLocaleString()}
                        </span>
                      </td>

                      {/* Value */}
                      <td className="px-4 py-3 text-right">
                        <span className="text-label-md text-gray-700 tabular-nums font-mono">
                          {formatCurrency(stockValue, currency)}
                        </span>
                      </td>

                      {/* Status (stock level) */}
                      <td className="px-4 py-3">
                        <StockStatusBadge
                          qty={product.totalQuantity}
                          reorderPoint={product.reorderPoint}
                        />
                      </td>

                      {/* Last Updated */}
                      <td className="px-4 py-3">
                        <span className="text-label-sm text-gray-400">
                          {formatRelativeTime(product.updatedAt)}
                        </span>
                      </td>

                      {/* Actions — hidden at rest, visible on hover */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {/* View */}
                          <button
                            title="View"
                            onClick={() => navigate({ to: '/products/:productId', params: { productId: product.id } })}
                            className="w-7 h-7 flex items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit */}
                          {canEdit && (
                            <button
                              title="Edit"
                              onClick={() => setEditProduct(product)}
                              className="w-7 h-7 flex items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-accent transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}

                          {/* Stock In — always visible, highlighted when low/out */}
                          {canEdit && (
                            <button
                              title="Record Stock In"
                              onClick={() => setStockInProduct(product)}
                              className={[
                                'w-7 h-7 flex items-center justify-center rounded transition-colors',
                                isLowStock || isOutOfStock
                                  ? 'text-success bg-green-50 hover:bg-green-100'
                                  : 'text-gray-400 hover:bg-gray-100 hover:text-success',
                              ].join(' ')}
                            >
                              <PackagePlus className="w-4 h-4" />
                            </button>
                          )}

                          {/* More */}
                          {canDelete && (
                            <div className="relative" ref={isMoreOpen ? moreMenuRef : null}>
                              <button
                                title="More"
                                onClick={() =>
                                  setOpenMoreId(isMoreOpen ? null : product.id)
                                }
                                className="w-7 h-7 flex items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                              {isMoreOpen && (
                                <div className="absolute right-0 top-8 z-20 w-44 bg-white border border-gray-200 rounded-lg shadow-level-2 py-1">
                                  <button
                                    onClick={() => {
                                      setOpenMoreId(null)
                                      setStockInProduct(product)
                                    }}
                                    className="w-full text-left px-3 py-2 text-label-md text-success hover:bg-green-50 transition-colors flex items-center gap-2"
                                  >
                                    <PackagePlus className="w-4 h-4" />
                                    Record Stock In
                                  </button>
                                  <button
                                    onClick={() => {
                                      setOpenMoreId(null)
                                      handleDelete(product.id, product.name)
                                    }}
                                    className="w-full text-left px-3 py-2 text-label-md text-danger hover:bg-red-50 transition-colors"
                                  >
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        {!isLoading && products.length > 0 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-body-md text-gray-500">
            <span>
              Showing {products.length.toLocaleString()} of {total.toLocaleString()}
            </span>
            {nextCursor && (
              <button
                onClick={() => setCursor(nextCursor)}
                disabled={isFetching}
                className="h-8 px-4 rounded-btn border border-gray-200 text-label-md text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Load more
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Filter Drawer ── */}
      <FilterDrawer
        open={showFilterDrawer}
        onClose={() => setShowFilterDrawer(false)}
        categories={uniqueCategories}
        warehouses={simpleWarehouses}
        filterCategories={filterCategories}
        filterStatuses={filterStatuses}
        filterWarehouseIds={filterWarehouseIds}
        onCategoriesChange={setFilterCategories}
        onStatusesChange={(v) => { setFilterStatuses(v); setCursor(undefined) }}
        onWarehousesChange={setFilterWarehouseIds}
        resultCount={products.length}
        onClearAll={() => { clearFilters(); setShowFilterDrawer(false) }}
      />

      {/* ── Add Product Modal ── */}
      {showModal && <AddProductModal onClose={() => setShowModal(false)} />}

      {/* ── Edit Product Modal ── */}
      {editProduct && (
        <EditProductModal product={editProduct} onClose={() => setEditProduct(null)} />
      )}

      {/* ── Record Stock In Modal ── */}
      {stockInProduct && (
        <RecordStockInModal product={stockInProduct} onClose={() => setStockInProduct(null)} />
      )}
    </div>
  )
}
