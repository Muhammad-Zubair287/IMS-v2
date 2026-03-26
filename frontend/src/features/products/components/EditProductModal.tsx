import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Loader2 } from 'lucide-react'
import { useUpdateProduct } from '../hooks/useProducts'
import type { Product } from '@/types/product.types'

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  sku: z.string().max(100).optional().or(z.literal('')),
  category: z.string().max(100).optional().or(z.literal('')),
  unitOfMeasure: z.string().max(50),
  costPrice: z.coerce.number({ invalid_type_error: 'Must be a number' }).int('Whole numbers only').min(0),
  sellingPrice: z.coerce.number().int().min(0).optional(),
  reorderPoint: z.coerce.number().int().min(0),
  description: z.string().max(2000).optional().or(z.literal('')),
  barcode: z.string().max(100).optional().or(z.literal('')),
  status: z.enum(['active', 'inactive', 'discontinued']),
})

type FormValues = z.infer<typeof schema>

interface EditProductModalProps {
  product: Product
  onClose: () => void
}

export function EditProductModal({ product, onClose }: EditProductModalProps) {
  const updateProduct = useUpdateProduct()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: product.name,
      sku: product.sku ?? '',
      category: product.category ?? '',
      unitOfMeasure: product.unitOfMeasure,
      costPrice: product.costPrice,
      sellingPrice: product.sellingPrice,
      reorderPoint: product.reorderPoint,
      description: product.description ?? '',
      barcode: product.barcode ?? '',
      status: product.status as 'active' | 'inactive' | 'discontinued',
    },
  })

  const onSubmit = async (values: FormValues) => {
    await updateProduct.mutateAsync({
      id: product.id,
      body: {
        name: values.name,
        sku: values.sku || undefined,
        category: values.category || undefined,
        unitOfMeasure: values.unitOfMeasure || undefined,
        costPrice: values.costPrice,
        sellingPrice: values.sellingPrice,
        reorderPoint: values.reorderPoint,
        description: values.description || undefined,
        barcode: values.barcode || undefined,
        status: values.status,
      },
    })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-white rounded-card shadow-level-2 mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-heading-sm font-semibold text-gray-900">Edit Product</h2>
            <p className="text-label-sm text-gray-400 font-mono mt-0.5">{product.sku}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-btn text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="px-6 py-5 space-y-4 max-h-[75vh] overflow-y-auto"
        >
          {/* Name */}
          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">
              Product Name <span className="text-danger">*</span>
            </label>
            <input {...register('name')} className="input-field" placeholder="e.g. Widget Pro X200" />
            {errors.name && (
              <p className="mt-1 text-label-sm text-danger">{errors.name.message}</p>
            )}
          </div>

          {/* SKU + Category */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">SKU</label>
              <input
                {...register('sku')}
                className="input-field font-mono"
                placeholder="Auto-generated if blank"
              />
              {errors.sku && (
                <p className="mt-1 text-label-sm text-danger">{errors.sku.message}</p>
              )}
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

          {/* Status */}
          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">Status</label>
            <select {...register('status')} className="input-field">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="discontinued">Discontinued</option>
            </select>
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
                placeholder="e.g. 1500 = 15.00"
              />
              {errors.costPrice && (
                <p className="mt-1 text-label-sm text-danger">{errors.costPrice.message}</p>
              )}
            </div>
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">
                Selling Price (p)
              </label>
              <input
                {...register('sellingPrice')}
                type="number"
                step="1"
                min="0"
                className="input-field tabular-nums"
                placeholder="e.g. 2500 = 25.00"
              />
            </div>
          </div>

          {/* Unit + Reorder Point */}
          <div className="grid grid-cols-2 gap-3">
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
          </div>

          {/* Barcode */}
          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">Barcode</label>
            <input
              {...register('barcode')}
              className="input-field font-mono"
              placeholder="e.g. 4006381333931"
            />
          </div>

          {/* Error banner */}
          {updateProduct.isError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-danger text-label-md">
              Failed to update product. Please try again.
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
              disabled={isSubmitting || updateProduct.isPending}
              className="h-9 px-5 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {(isSubmitting || updateProduct.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
