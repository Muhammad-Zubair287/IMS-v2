import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useCreateProduct } from '../hooks/useProducts'
import { useWarehousesSimple } from '@/features/warehouses/hooks/useWarehouses'
import { DynamicCustomFieldsSection } from '@/features/custom-fields/components'
import { normalizeDynamicFieldValues } from '@/features/custom-fields/utils/customFieldValueMappers'
import type { DynamicCustomFieldValues } from '@/features/custom-fields/types'

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  sku: z.string().max(100).optional().or(z.literal('')),
  category: z.string().max(100).optional().or(z.literal('')),
  unitOfMeasure: z.string().max(50),
  costPrice: z.coerce.number({ invalid_type_error: 'Must be a number' }).int('Whole numbers only').min(0),
  sellingPrice: z.coerce.number().int().min(0).optional(),
  reorderPoint: z.coerce.number().int().min(0),
  initialQuantity: z.coerce.number().int().min(0),
  warehouseId: z.string().optional().or(z.literal('')),
  description: z.string().max(2000).optional().or(z.literal('')),
  barcode: z.string().max(100).optional().or(z.literal('')),
}).refine(
  (data) => data.initialQuantity === 0 || !!data.warehouseId,
  { message: 'Select a warehouse for the initial stock', path: ['warehouseId'] },
)

type FormValues = z.infer<typeof schema>

interface AddProductModalProps {
  onClose: () => void
}

export function AddProductModal({ onClose }: AddProductModalProps) {
  const createProduct = useCreateProduct()
  const { data: warehouses = [] } = useWarehousesSimple()
  const [customFieldValues, setCustomFieldValues] = useState<DynamicCustomFieldValues>({})

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      unitOfMeasure: 'each',
      reorderPoint: 0,
      initialQuantity: 0,
      warehouseId: '',
    },
  })

  const initialQuantity = useWatch({ control, name: 'initialQuantity' })

  const onSubmit = async (values: FormValues) => {
    await createProduct.mutateAsync({
      name: values.name,
      sku: values.sku || undefined,
      category: values.category || undefined,
      unitOfMeasure: values.unitOfMeasure || undefined,
      costPrice: values.costPrice,
      sellingPrice: values.sellingPrice,
      reorderPoint: values.reorderPoint,
      initialQuantity: values.initialQuantity,
      warehouseId: values.warehouseId || undefined,
      description: values.description || undefined,
      barcode: values.barcode || undefined,
      customFields: normalizeDynamicFieldValues(customFieldValues),
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="relative w-full max-w-lg bg-white rounded-card shadow-level-2 mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-heading-sm font-semibold text-gray-900">Add Product</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-btn text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">
              Product Name <span className="text-danger">*</span>
            </label>
            <input
              {...register('name')}
              className="input-field"
              placeholder="e.g. Widget Pro X200"
            />
            {errors.name && <p className="mt-1 text-label-sm text-danger">{errors.name.message}</p>}
          </div>

          {/* SKU + Category */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">SKU</label>
              <input
                {...register('sku')}
                className="input-field"
                placeholder="Auto-generated if blank"
              />
              {errors.sku && <p className="mt-1 text-label-sm text-danger">{errors.sku.message}</p>}
            </div>
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Category</label>
              <input
                {...register('category')}
                className="input-field"
                placeholder="e.g. Electronics"
              />
            </div>
          </div>

          {/* Cost Price + Selling Price */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">
                Cost Price (p) <span className="text-danger">*</span>
              </label>
              <input
                {...register('costPrice')}
                type="number"
                step="1"
                min="0"
                className="input-field tabular-nums"
                placeholder="e.g. 1500 = 15.00 (in cents/pence)"
              />
              {errors.costPrice && <p className="mt-1 text-label-sm text-danger">{errors.costPrice.message}</p>}
            </div>
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Selling Price (p)</label>
              <input
                {...register('sellingPrice')}
                type="number"
                step="1"
                min="0"
                className="input-field tabular-nums"
                placeholder="e.g. 2500 = 25.00 (in cents/pence)"
              />
            </div>
          </div>

          {/* Unit + Reorder Point + Initial Qty */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Unit</label>
              <input {...register('unitOfMeasure')} className="input-field" placeholder="each" />
            </div>
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Reorder At</label>
              <input
                {...register('reorderPoint')}
                type="number"
                step="1"
                min="0"
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Initial Qty</label>
              <input
                {...register('initialQuantity')}
                type="number"
                step="1"
                min="0"
                className="input-field tabular-nums"
              />
            </div>
          </div>

          {/* Warehouse — shown when initialQuantity > 0 */}
          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">
              Warehouse {Number(initialQuantity) > 0 && <span className="text-danger">*</span>}
            </label>
            <select {...register('warehouseId')} className="input-field">
              <option value="">— No warehouse (catalogue only) —</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            {errors.warehouseId && (
              <p className="mt-1 text-label-sm text-danger">{errors.warehouseId.message}</p>
            )}
            {Number(initialQuantity) > 0 && !warehouses.length && (
              <p className="mt-1 text-label-sm text-warning">
                No warehouses found. Create a warehouse first to track stock.
              </p>
            )}
          </div>

          <DynamicCustomFieldsSection
            entityType="product"
            values={customFieldValues}
            onChange={setCustomFieldValues}
            disabled={isSubmitting || createProduct.isPending}
          />

          {/* Error banner */}
          {createProduct.isError && (
            <div className="rounded-lg bg-danger-bg border border-danger/20 px-3 py-2 text-danger text-label-md">
              Failed to create product. Please try again.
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
              disabled={isSubmitting || createProduct.isPending}
              className="h-9 px-5 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {(isSubmitting || createProduct.isPending) && <Loader2 className="w-4 h-4 animate-spin" />}
              Add Product
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
