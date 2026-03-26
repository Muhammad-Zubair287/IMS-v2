import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Loader2, PackagePlus } from 'lucide-react'
import { useCreateStockIn } from '@/features/transactions/hooks/useTransactions'
import { useWarehousesSimple } from '@/features/warehouses/hooks/useWarehouses'
import type { Product } from '@/types/product.types'

const schema = z.object({
  warehouseId: z.string().min(1, 'Select a warehouse'),
  quantity: z.coerce.number({ invalid_type_error: 'Required' }).int().positive('Must be at least 1'),
  unitCost: z.coerce.number({ invalid_type_error: 'Required' }).int('Whole numbers only').min(0),
  reference: z.string().max(200).optional().or(z.literal('')),
  notes: z.string().max(1000).optional().or(z.literal('')),
})

type FormValues = z.infer<typeof schema>

interface RecordStockInModalProps {
  product: Product
  onClose: () => void
}

export function RecordStockInModal({ product, onClose }: RecordStockInModalProps) {
  const createStockIn = useCreateStockIn()
  const { data: warehouses = [] } = useWarehousesSimple()

  // Pre-pick the warehouse the product is already stocked in (first hit), else first warehouse
  const defaultWarehouseId =
    product.warehouseStock?.[0]?.warehouseId ?? warehouses[0]?.id ?? ''

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      warehouseId: defaultWarehouseId,
      quantity: product.reorderPoint > 0
        ? Math.max(1, product.reorderPoint - product.totalQuantity)
        : 1,
      unitCost: product.costPrice,
      reference: '',
      notes: '',
    },
  })

  const onSubmit = async (values: FormValues) => {
    await createStockIn.mutateAsync({
      productId: product.id,
      warehouseId: values.warehouseId,
      quantity: values.quantity,
      unitCost: values.unitCost,
      reference: values.reference || undefined,
      notes: values.notes || undefined,
    })
    onClose()
  }

  const isLowStock = product.totalQuantity > 0 && product.totalQuantity <= product.reorderPoint
  const isOutOfStock = product.totalQuantity === 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-card shadow-level-2 mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
              <PackagePlus className="w-5 h-5 text-success" />
            </div>
            <div>
              <h2 className="text-heading-sm font-semibold text-gray-900">Record Stock In</h2>
              <p className="text-label-sm text-gray-500 font-mono mt-0.5">{product.sku}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-btn text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stock level banner */}
        {(isLowStock || isOutOfStock) && (
          <div
            className={[
              'mx-6 mt-4 rounded-lg px-3 py-2 text-label-md flex items-center gap-2',
              isOutOfStock
                ? 'bg-red-50 border border-red-200 text-danger'
                : 'bg-amber-50 border border-amber-200 text-warning',
            ].join(' ')}
          >
            <span className="font-medium">{product.name}</span>
            {isOutOfStock
              ? ' is out of stock.'
              : ` is low — ${product.totalQuantity} units left (min ${product.reorderPoint}).`}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-4">
          {/* Warehouse */}
          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">
              Warehouse <span className="text-danger">*</span>
            </label>
            {warehouses.length === 0 ? (
              <p className="text-label-sm text-gray-400 italic">No warehouses available</p>
            ) : (
              <select {...register('warehouseId')} className="input-field">
                <option value="">Select warehouse…</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name}
                  </option>
                ))}
              </select>
            )}
            {errors.warehouseId && (
              <p className="mt-1 text-label-sm text-danger">{errors.warehouseId.message}</p>
            )}
          </div>

          {/* Quantity + Unit Cost */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">
                Quantity <span className="text-danger">*</span>
              </label>
              <input
                {...register('quantity')}
                type="number"
                min="1"
                step="1"
                className="input-field tabular-nums"
                placeholder="0"
              />
              {errors.quantity && (
                <p className="mt-1 text-label-sm text-danger">{errors.quantity.message}</p>
              )}
            </div>
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">
                Unit Cost (p) <span className="text-danger">*</span>
              </label>
              <input
                {...register('unitCost')}
                type="number"
                min="0"
                step="1"
                className="input-field tabular-nums"
                placeholder="0"
              />
              {errors.unitCost && (
                <p className="mt-1 text-label-sm text-danger">{errors.unitCost.message}</p>
              )}
            </div>
          </div>

          {/* Reference */}
          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">
              Reference <span className="text-gray-400 text-label-sm font-normal">(optional)</span>
            </label>
            <input
              {...register('reference')}
              className="input-field"
              placeholder="e.g. PO-2026-0042"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">
              Notes <span className="text-gray-400 text-label-sm font-normal">(optional)</span>
            </label>
            <textarea
              {...register('notes')}
              rows={2}
              className="input-field resize-none"
              placeholder="Any additional notes…"
            />
          </div>

          {/* Error banner */}
          {createStockIn.isError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-danger text-label-md">
              Failed to record stock-in. Please try again.
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-btn border border-gray-200 text-label-md text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || createStockIn.isPending}
              className="h-9 px-5 rounded-btn bg-success text-white text-label-md font-medium hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {(isSubmitting || createStockIn.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              Record Stock In
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
