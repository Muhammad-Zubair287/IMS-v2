import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Plus, Search } from 'lucide-react'
import { useTenantList } from '@/features/tenants/hooks/useTenants'
import { TenantTable } from '@/features/tenants/components/TenantTable'

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'Trial', value: 'trial' },
  { label: 'Suspended', value: 'suspended' },
]

const TIER_FILTERS = [
  { label: 'All Plans', value: '' },
  { label: 'Starter', value: 'starter' },
  { label: 'Growth', value: 'growth' },
  { label: 'Enterprise', value: 'enterprise' },
]

export default function TenantListPage() {
  const [statusFilter, setStatusFilter] = useState('')
  const [tierFilter, setTierFilter] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  // Debounce search input
  const handleSearchChange = (value: string) => {
    setSearch(value)
    clearTimeout((window as Window & { _searchDebounce?: number })._searchDebounce)
    ;(window as Window & { _searchDebounce?: number })._searchDebounce = window.setTimeout(() => {
      setDebouncedSearch(value)
    }, 500)
  }

  const { data, isLoading } = useTenantList({
    status: statusFilter || undefined,
    tier: tierFilter || undefined,
    search: debouncedSearch || undefined,
  })

  const tenants = data?.tenants ?? []
  const total = data?.meta?.total ?? 0

  return (
    <div className="space-y-5 max-w-screen-xl mx-auto">
      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Tenants</h1>
          <p className="text-sm text-gray-500 mt-0.5 tabular-nums">
            {isLoading ? '…' : `${total.toLocaleString()} total tenants`}
          </p>
        </div>
        <Link
          to="/tenants/new"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          Create Tenant
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            placeholder="Search tenants…"
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent w-60"
          />
        </div>

        {/* Status chips */}
        <div className="flex gap-1.5">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                statusFilter === f.value
                  ? 'bg-accent text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-accent hover:text-accent'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Tier chips */}
        <div className="flex gap-1.5">
          {TIER_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setTierFilter(f.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                tierFilter === f.value
                  ? 'bg-accent text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-accent hover:text-accent'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <TenantTable tenants={tenants} isLoading={isLoading} />
    </div>
  )
}
