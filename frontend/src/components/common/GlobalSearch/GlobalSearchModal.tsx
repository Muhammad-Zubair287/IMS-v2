import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, Package, Warehouse, Truck, X, ArrowRight, Loader2 } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { fetchProducts } from '@/features/products/api/products.api'
import { warehouseApi } from '@/features/warehouses/api/warehouseApi'
import { supplierApi } from '@/features/suppliers/api/supplierApi'
import type { Product } from '@/types/product.types'
import type { WarehouseResponse } from '@/features/warehouses/types'
import type { SupplierResponse } from '@/features/suppliers/types'

// ── Types ──────────────────────────────────────────────────────────────────────

interface SearchResult {
  id: string
  label: string
  sublabel: string
  category: 'Products' | 'Warehouses' | 'Suppliers'
  icon: React.ReactNode
  href: string
}

interface GlobalSearchModalProps {
  onClose: () => void
}

// ── Hook: debounced value ──────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ── Component ──────────────────────────────────────────────────────────────────

export function GlobalSearchModal({ onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 500)
  const enabled = debouncedQuery.trim().length >= 2
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const [activeIndex, setActiveIndex] = useState(0)

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Close on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  // ── Queries ────────────────────────────────────────────────────────────────

  const { data: productsData, isFetching: fetchingProducts } = useQuery({
    queryKey: ['global-search', 'products', debouncedQuery],
    queryFn: () => fetchProducts({ search: debouncedQuery, limit: 6 }),
    enabled,
    staleTime: 30_000,
  })

  const { data: warehousesData, isFetching: fetchingWarehouses } = useQuery({
    queryKey: ['global-search', 'warehouses', debouncedQuery],
    queryFn: () => warehouseApi.list({ search: debouncedQuery, limit: 6 }),
    enabled,
    staleTime: 30_000,
  })

  const { data: suppliersData, isFetching: fetchingSuppliers } = useQuery({
    queryKey: ['global-search', 'suppliers', debouncedQuery],
    queryFn: () => supplierApi.list({ search: debouncedQuery, limit: 6 }),
    enabled,
    staleTime: 30_000,
  })

  const isLoading = fetchingProducts || fetchingWarehouses || fetchingSuppliers

  // ── Build result list ──────────────────────────────────────────────────────

  const results: SearchResult[] = []

  if (productsData?.products) {
    for (const p of productsData.products as Product[]) {
      results.push({
        id: p.id,
        label: p.name,
        sublabel: p.sku ? `SKU: ${p.sku}` : (p.category ?? 'Product'),
        category: 'Products',
        icon: <Package className="w-4 h-4 text-accent" />,
        href: '/products',
      })
    }
  }

  if (warehousesData?.warehouses) {
    for (const w of warehousesData.warehouses as WarehouseResponse[]) {
      results.push({
        id: w.id,
        label: w.name,
        sublabel: w.location || w.code,
        category: 'Warehouses',
        icon: <Warehouse className="w-4 h-4 text-purple-600" />,
        href: '/warehouses',
      })
    }
  }

  if (suppliersData?.suppliers) {
    for (const s of suppliersData.suppliers as SupplierResponse[]) {
      results.push({
        id: s.id,
        label: s.name,
        sublabel: s.contactEmail || s.country || s.code,
        category: 'Suppliers',
        icon: <Truck className="w-4 h-4 text-amber-600" />,
        href: '/suppliers',
      })
    }
  }

  // Reset active index when results change
  useEffect(() => {
    setActiveIndex(0)
  }, [results.length])

  // ── Keyboard navigation ────────────────────────────────────────────────────

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((i) => Math.min(i + 1, results.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((i) => Math.max(i - 1, 0))
      } else if (e.key === 'Enter' && results[activeIndex]) {
        navigate({ to: results[activeIndex].href as any })
        onClose()
      }
    },
    [results, activeIndex, navigate, onClose],
  )

  const handleResultClick = (href: string) => {
    navigate({ to: href as any })
    onClose()
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const showEmpty = enabled && !isLoading && results.length === 0
  const showHint = !enabled && query.length === 0

  // Group results by category for display
  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    if (!acc[r.category]) acc[r.category] = []
    acc[r.category].push(r)
    return acc
  }, {})

  let flatIndex = 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-card shadow-level-2 mx-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
          <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search products, warehouses, suppliers…"
            className="flex-1 text-body-md text-gray-900 placeholder:text-gray-400 outline-none bg-transparent"
            autoComplete="off"
            spellCheck={false}
          />
          {isLoading && <Loader2 className="w-4 h-4 text-gray-400 animate-spin flex-shrink-0" />}
          {!isLoading && query && (
            <button
              onClick={() => setQuery('')}
              className="w-5 h-5 flex items-center justify-center rounded-full bg-gray-200 text-gray-500 hover:bg-gray-300 transition-colors"
              aria-label="Clear search"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-[10px] font-medium text-gray-400 flex-shrink-0">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto py-2">
          {showHint && (
            <div className="px-4 py-8 text-center">
              <p className="text-body-sm text-gray-400">
                Type at least 2 characters to search across products, warehouses, and suppliers.
              </p>
            </div>
          )}

          {query.length > 0 && query.length < 2 && (
            <div className="px-4 py-8 text-center">
              <p className="text-body-sm text-gray-400">Keep typing…</p>
            </div>
          )}

          {showEmpty && (
            <div className="px-4 py-8 text-center">
              <p className="text-body-sm text-gray-500 font-medium">No results for "{debouncedQuery}"</p>
              <p className="text-label-md text-gray-400 mt-1">Try a different search term.</p>
            </div>
          )}

          {Object.entries(grouped).map(([category, items]) => (
            <div key={category} className="mb-1">
              <p className="px-4 py-1.5 text-label-sm font-semibold text-gray-400 uppercase tracking-wide">
                {category}
              </p>
              {items.map((item) => {
                const idx = flatIndex++
                const isActive = idx === activeIndex
                return (
                  <button
                    key={item.id}
                    onClick={() => handleResultClick(item.href)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={[
                      'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                      isActive ? 'bg-accent/5' : 'hover:bg-gray-50',
                    ].join(' ')}
                  >
                    <span className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                      {item.icon}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-body-sm font-medium text-gray-900 truncate">{item.label}</span>
                      <span className="block text-label-sm text-gray-400 truncate">{item.sublabel}</span>
                    </span>
                    {isActive && <ArrowRight className="w-4 h-4 text-gray-300 flex-shrink-0" />}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        {/* Footer */}
        {results.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-2 flex items-center gap-4 text-label-sm text-gray-400">
            <span><kbd className="px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-[10px] font-medium">↑↓</kbd> Navigate</span>
            <span><kbd className="px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-[10px] font-medium">↵</kbd> Go to section</span>
            <span><kbd className="px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-[10px] font-medium">ESC</kbd> Close</span>
          </div>
        )}
      </div>
    </div>
  )
}
