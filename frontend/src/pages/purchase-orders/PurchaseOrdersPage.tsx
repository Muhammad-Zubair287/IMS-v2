import { FileText, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { FEATURES } from '@/constants/features'
import { useFeature } from '@/hooks/useFeature'
import { useDebounce } from '@/hooks/useDebounce'
import { useCreatePurchaseOrder, usePurchaseOrders } from '@/features/purchase-orders/hooks/usePurchaseOrders'
import { formatCurrency } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import {
  createPurchaseOrderSchema,
  type CreatePurchaseOrderForm,
} from '@/features/purchase-orders/schema'

export default function PurchaseOrdersPage() {
  const canUseSupplierFlow = useFeature(FEATURES.SUPPLIER_MANAGEMENT)
  const [search, setSearch] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const debouncedSearch = useDebounce(search, 500)
  const currency = useAuthStore((s) => s.user?.currency ?? 'USD')
  const createPurchaseOrderMutation = useCreatePurchaseOrder()

  const { data, isLoading, isError } = usePurchaseOrders(
    debouncedSearch ? { search: debouncedSearch, limit: 50 } : { limit: 50 },
  )

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatePurchaseOrderForm>({
    resolver: zodResolver(createPurchaseOrderSchema),
    defaultValues: {
      supplierId: '',
      warehouseId: '',
      expectedDeliveryDate: '',
      notes: '',
      lines: [{ productId: '', sku: '', quantity: 1, unitPrice: 0 }],
    },
  })

  const onCreatePurchaseOrder = handleSubmit(async (values) => {
    setSubmitError(null)

    const toIso = (value?: string) => (value ? new Date(value).toISOString() : undefined)

    try {
      await createPurchaseOrderMutation.mutateAsync({
        supplierId: values.supplierId,
        warehouseId: values.warehouseId,
        expectedDeliveryDate: new Date(values.expectedDeliveryDate).toISOString(),
        orderDate: toIso(values.orderDate),
        notes: values.notes || undefined,
        lines: values.lines.map((line) => ({
          productId: line.productId,
          sku: line.sku,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
        })),
      })

      reset({
        supplierId: '',
        warehouseId: '',
        expectedDeliveryDate: '',
        notes: '',
        lines: [{ productId: '', sku: '', quantity: 1, unitPrice: 0 }],
      })
      setIsCreateOpen(false)
    } catch {
      setSubmitError('Failed to create purchase order. Please verify all required IDs and values.')
    }
  })

  if (!canUseSupplierFlow) {
    return (
      <LockedFeatureCard
        feature="Supplier Management"
        requiredTier="growth"
        description="Create purchase orders, track receiving, and manage GRN lifecycle."
      />
    )
  }

  const rows = data?.purchaseOrders ?? []

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Purchase Orders</h1>
          <p className="text-body-md text-gray-500 mt-0.5">Manage PO lifecycle from draft to receiving</p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create PO
        </button>
      </div>

      {isCreateOpen && (
        <div className="bg-white rounded-card shadow-level-1 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-heading-sm font-semibold text-gray-900">Create Purchase Order</h2>
            <button
              type="button"
              onClick={() => {
                setIsCreateOpen(false)
                setSubmitError(null)
              }}
              className="h-8 px-3 rounded-btn border border-gray-200 text-label-md text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={onCreatePurchaseOrder} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-label-md text-gray-600 mb-1">Supplier ID</label>
              <input
                {...register('supplierId')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="sup_xxxx"
              />
              {errors.supplierId && <p className="text-label-sm text-danger mt-1">{errors.supplierId.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Warehouse ID</label>
              <input
                {...register('warehouseId')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="wh_xxxx"
              />
              {errors.warehouseId && <p className="text-label-sm text-danger mt-1">{errors.warehouseId.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Expected Delivery</label>
              <input
                type="datetime-local"
                {...register('expectedDeliveryDate')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              />
              {errors.expectedDeliveryDate && <p className="text-label-sm text-danger mt-1">{errors.expectedDeliveryDate.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Order Date (optional)</label>
              <input
                type="datetime-local"
                {...register('orderDate')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Product ID</label>
              <input
                {...register('lines.0.productId')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="prod_xxxx"
              />
              {errors.lines?.[0]?.productId && <p className="text-label-sm text-danger mt-1">{errors.lines[0].productId?.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">SKU</label>
              <input
                {...register('lines.0.sku')}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="SKU-001"
              />
              {errors.lines?.[0]?.sku && <p className="text-label-sm text-danger mt-1">{errors.lines[0].sku?.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Quantity</label>
              <input
                type="number"
                min={1}
                {...register('lines.0.quantity', { valueAsNumber: true })}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              />
              {errors.lines?.[0]?.quantity && <p className="text-label-sm text-danger mt-1">{errors.lines[0].quantity?.message}</p>}
            </div>

            <div>
              <label className="block text-label-md text-gray-600 mb-1">Unit Price (cents)</label>
              <input
                type="number"
                min={0}
                {...register('lines.0.unitPrice', { valueAsNumber: true })}
                className="w-full h-10 px-3 rounded-btn border border-gray-300 text-body-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              />
              {errors.lines?.[0]?.unitPrice && <p className="text-label-sm text-danger mt-1">{errors.lines[0].unitPrice?.message}</p>}
            </div>

            <div className="md:col-span-2">
              <label className="block text-label-md text-gray-600 mb-1">Notes</label>
              <textarea
                rows={3}
                {...register('notes')}
                className="w-full px-3 py-2 rounded-btn border border-gray-300 text-body-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                placeholder="Optional notes for receiving or supplier communication"
              />
              {errors.notes && <p className="text-label-sm text-danger mt-1">{errors.notes.message}</p>}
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
                }}
                className="h-10 px-4 rounded-btn border border-gray-200 text-label-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createPurchaseOrderMutation.isPending}
                className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60"
              >
                {createPurchaseOrderMutation.isPending ? 'Creating...' : 'Create Purchase Order'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search purchase orders..."
            className="w-full h-9 pl-9 pr-3 rounded-btn border border-gray-300 text-body-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
        </div>
      </div>

      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">PO Number</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Status</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold text-right">Total</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold text-right">Incoming Qty</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-body-md text-gray-500">Loading purchase orders...</td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-body-md text-danger">Failed to load purchase orders.</td>
                </tr>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-body-md text-gray-500">No purchase orders found.</td>
                </tr>
              )}
              {!isLoading && !isError && rows.map((po) => (
                <tr key={po.poId} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-label-md font-mono text-accent">{po.poNumber}</td>
                  <td className="px-4 py-3 text-body-sm text-gray-700 capitalize">{po.status.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 text-body-sm text-right tabular-nums text-gray-900 font-semibold">{formatCurrency(po.totalCents, currency)}</td>
                  <td className="px-4 py-3 text-body-sm text-right tabular-nums text-gray-700">{po.incomingQty}</td>
                  <td className="px-4 py-3 text-body-sm text-gray-600">{new Date(po.createdAt).toLocaleDateString('en-GB')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-label-md text-gray-500 flex items-center gap-2">
        <FileText className="w-4 h-4" />
        Section 06 baseline view is live; detail, create form, and receive flow follow in next steps.
      </div>
    </div>
  )
}
