import { useState } from 'react'
import { Truck, Plus, Search, Star, Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { useCreateSupplier, useSuppliers } from '@/features/suppliers/hooks/useSuppliers'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/lib/utils'
import type { SupplierResponse } from '@/features/suppliers/types'
import { createSupplierSchema, type CreateSupplierForm } from '@/features/suppliers/schema'
import { useDebounce } from '@/hooks/useDebounce'
import { DynamicCustomFieldsSection } from '@/features/custom-fields/components'
import { normalizeDynamicFieldValues } from '@/features/custom-fields/utils/customFieldValueMappers'
import type { DynamicCustomFieldValues } from '@/features/custom-fields/types'

type SupplierStatus = 'active' | 'inactive' | 'on-hold'

// ── Helpers ────────────────────────────────────────────────────────────────────

function useCurrency() {
  return useAuthStore((s) => s.user?.currency ?? 'USD')
}

function MiniProgress({ value, variant }: { value: number; variant: 'success' | 'warning' | 'danger' }) {
  const barCls = variant === 'success' ? 'bg-success' : variant === 'warning' ? 'bg-warning' : 'bg-danger'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${barCls}`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-label-sm tabular-nums w-9 text-right text-gray-700 font-medium">{value}%</span>
    </div>
  )
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`w-3.5 h-3.5 ${i < rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
      ))}
    </div>
  )
}

const STATUS_CLS: Record<SupplierStatus, string> = {
  active: 'bg-success-bg text-success',
  inactive: 'bg-gray-100 text-gray-500',
  'on-hold': 'bg-warning-bg text-warning',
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

// ── Performance summary banner ─────────────────────────────────────────────────

function PerformanceBanner({ suppliers }: { suppliers: SupplierResponse[] }) {
  const active = suppliers.filter((s) => s.status === 'active')
  const avgOnTime = Math.round(active.reduce((acc, s) => acc + s.onTimeRate, 0) / (active.length || 1))
  const avgFill   = Math.round(active.reduce((acc, s) => acc + s.fillRate, 0)   / (active.length || 1))
  const atRisk = suppliers.filter((s) => s.onTimeRate < 70 && s.status === 'active').length
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      {[
        { label: 'Active Suppliers',  value: String(active.length), sub: `${suppliers.length} total` },
        { label: 'Avg On-Time Rate',  value: `${avgOnTime}%`,       sub: 'across active suppliers' },
        { label: 'Avg Fill Rate',     value: `${avgFill}%`,         sub: 'across active suppliers' },
        { label: 'At-Risk Suppliers', value: String(atRisk),        sub: 'on-time rate < 70%' },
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

export default function SuppliersPage() {
  const currency = useCurrency()
  const canUseSuppliers = useFeature(FEATURES.SUPPLIER_MANAGEMENT)
  const [search, setSearch] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [customFieldValues, setCustomFieldValues] = useState<DynamicCustomFieldValues>({})
  const debouncedSearch = useDebounce(search, 500)
  const { data, isLoading, isError } = useSuppliers(debouncedSearch ? { search: debouncedSearch } : undefined)
  const createSupplierMutation = useCreateSupplier()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateSupplierForm>({
    resolver: zodResolver(createSupplierSchema),
    defaultValues: {
      name: '',
      code: '',
      contactName: '',
      contactEmail: '',
      contactPhone: '',
      country: '',
      currency: currency,
      paymentTerms: '',
      notes: '',
    },
  })

  const onCreateSupplier = handleSubmit(async (values) => {
    setSubmitError(null)

    try {
      await createSupplierMutation.mutateAsync({
        name: values.name,
        code: values.code,
        contactName: values.contactName || undefined,
        contactEmail: values.contactEmail || undefined,
        contactPhone: values.contactPhone || undefined,
        address: values.country ? { country: values.country } : undefined,
        paymentTerms: values.paymentTerms || undefined,
        currency: values.currency || undefined,
        leadTimeDays: values.leadTimeDays,
        notes: values.notes || undefined,
        customFields: normalizeDynamicFieldValues(customFieldValues),
      })

      reset({
        name: '',
        code: '',
        contactName: '',
        contactEmail: '',
        contactPhone: '',
        country: '',
        currency,
        paymentTerms: '',
        notes: '',
      })
      setIsCreateOpen(false)
      setCustomFieldValues({})
    } catch {
      setSubmitError('Failed to create supplier. Please review inputs and try again.')
    }
  })

  if (!canUseSuppliers) {
    return (
      <LockedFeatureCard
        feature="Supplier Management"
        requiredTier="growth"
        description="Track supplier performance, on-time delivery rates, fill rates, and manage procurement contacts."
      />
    )
  }

  const suppliers = data?.suppliers ?? []
  const total = data?.total ?? 0
  const activeCount = suppliers.filter((s) => s.status === 'active').length

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Suppliers</h1>
          <p className="text-body-md text-gray-500 mt-0.5">
            {activeCount} active supplier relationship{activeCount !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2"
          type="button"
        >
          <Plus className="w-4 h-4" />
          Add Supplier
        </button>
      </div>

      {isCreateOpen && (
        <div className="bg-white rounded-card shadow-level-1 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-heading-sm font-semibold text-gray-900">Create Supplier</h2>
            <button
              type="button"
              onClick={() => {
                setIsCreateOpen(false)
                setSubmitError(null)
                setCustomFieldValues({})
              }}
              className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={onCreateSupplier} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-label-md text-gray-600 mb-1">Supplier Name</label>
              <input
                {...register('name')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="Acme Supplies"
              />
              {errors.name && <p className="text-label-sm text-danger mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Supplier Code</label>
              <input
                {...register('code')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="SUP-001"
              />
              {errors.code && <p className="text-label-sm text-danger mt-1">{errors.code.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Contact Name</label>
              <input
                {...register('contactName')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="Jane Doe"
              />
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Contact Email</label>
              <input
                type="email"
                {...register('contactEmail')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="buyer@supplier.com"
              />
              {errors.contactEmail && <p className="text-label-sm text-danger mt-1">{errors.contactEmail.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Contact Phone</label>
              <input
                {...register('contactPhone')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="+1 555 0100"
              />
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Country (ISO-2)</label>
              <input
                {...register('country')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm uppercase focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="US"
              />
              {errors.country && <p className="text-label-sm text-danger mt-1">{errors.country.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Lead Time (days)</label>
              <input
                type="number"
                min={1}
                {...register('leadTimeDays', { valueAsNumber: true })}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="14"
              />
              {errors.leadTimeDays && <p className="text-label-sm text-danger mt-1">{errors.leadTimeDays.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Currency</label>
              <input
                {...register('currency')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm uppercase focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="USD"
              />
              {errors.currency && <p className="text-label-sm text-danger mt-1">{errors.currency.message}</p>}
            </div>

            <div className="md:col-span-2">
              <label className="block text-label-md text-gray-600 mb-1">Payment Terms</label>
              <input
                {...register('paymentTerms')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="Net 30"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-label-md text-gray-600 mb-1">Notes</label>
              <textarea
                {...register('notes')}
                rows={3}
                className="w-full px-3 py-2 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="Optional notes for procurement team"
              />
              {errors.notes && <p className="text-label-sm text-danger mt-1">{errors.notes.message}</p>}
            </div>

            <div className="md:col-span-2">
              <DynamicCustomFieldsSection
                entityType="supplier"
                values={customFieldValues}
                onChange={setCustomFieldValues}
                disabled={createSupplierMutation.isPending}
              />
            </div>

            {submitError && (
              <div className="md:col-span-2 rounded-btn bg-danger-bg text-danger px-3 py-2 text-body-sm">
                {submitError}
              </div>
            )}

            <div className="md:col-span-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsCreateOpen(false)
                  setSubmitError(null)
                  setCustomFieldValues({})
                }}
                className="h-10 px-4 rounded-btn border border-gray-200 text-label-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createSupplierMutation.isPending}
                className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60"
              >
                {createSupplierMutation.isPending ? 'Creating...' : 'Create Supplier'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Performance banner ── */}
      <PerformanceBanner suppliers={suppliers} />

      {/* ── Toolbar ── */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search suppliers…"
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
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Supplier</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Contact</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Country</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold w-36">On-Time Rate</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold w-32">Fill Rate</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold text-right">Lead Time</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold text-right">Total Spend</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Rating</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
                : isError
                ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-16 text-center">
                      <p className="text-body-md text-danger">Failed to load suppliers. Please try again.</p>
                    </td>
                  </tr>
                )
                : suppliers.length === 0
                ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-16 text-center">
                      <p className="text-body-md text-gray-500">No suppliers found.</p>
                    </td>
                  </tr>
                )
                : suppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-accent-tint flex items-center justify-center flex-shrink-0">
                          <Truck className="w-4 h-4 text-accent" />
                        </div>
                        <div>
                          <p className="text-body-sm font-semibold text-gray-900">{s.name}</p>
                          <p className="text-label-md font-mono text-gray-400">{s.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-body-sm text-gray-900">{s.contactName ?? '—'}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Mail className="w-3 h-3 text-gray-400 flex-shrink-0" />
                        <span className="text-label-md text-gray-500 truncate max-w-xs">{s.contactEmail ?? '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-body-sm text-gray-600">{s.country ?? '—'}</td>
                    <td className="px-4 py-3">
                      <MiniProgress
                        value={s.onTimeRate}
                        variant={s.onTimeRate >= 85 ? 'success' : s.onTimeRate >= 70 ? 'warning' : 'danger'}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <MiniProgress
                        value={s.fillRate}
                        variant={s.fillRate >= 90 ? 'success' : s.fillRate >= 75 ? 'warning' : 'danger'}
                      />
                    </td>
                    <td className="px-4 py-3 text-body-sm tabular-nums text-right text-gray-700">
                      {s.avgLeadDays}d
                    </td>
                    <td className="px-4 py-3 text-body-sm tabular-nums text-right font-semibold text-gray-900">
                      {formatCurrency(s.totalValueCents, currency)}
                    </td>
                    <td className="px-4 py-3"><RatingStars rating={s.rating} /></td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-chip text-label-sm font-medium capitalize ${STATUS_CLS[s.status as SupplierStatus] ?? 'bg-gray-100 text-gray-500'}`}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
          <p className="text-label-md text-gray-500">Showing {suppliers.length} of {total} suppliers</p>
          <div className="flex items-center gap-2">
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">← Prev</button>
            <button disabled className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-400 disabled:cursor-not-allowed">Next →</button>
          </div>
        </div>
      </div>
    </div>
  )
}
