import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useCreateWarehouse } from '../hooks/useWarehouses'
import { DynamicCustomFieldsSection } from '@/features/custom-fields/components'
import { normalizeDynamicFieldValues } from '@/features/custom-fields/utils/customFieldValueMappers'
import type { DynamicCustomFieldValues } from '@/features/custom-fields/types'

// ── Zod schema — mirrors backend createWarehouseSchema ─────────────────────────

const schema = z.object({
  name: z.string().min(1, 'Warehouse name is required').max(100),
  code: z.string().min(1, 'Code is required').max(20, 'Max 20 characters'),
  warehouseType: z.enum(['owned', 'leased', '3pl']),
  addressLine1: z.string().min(1, 'Address is required'),
  addressLine2: z.string().optional().or(z.literal('')),
  city: z.string().min(1, 'City is required'),
  state: z.string().optional().or(z.literal('')),
  postalCode: z.string().optional().or(z.literal('')),
  country: z
    .string()
    .length(2, 'Must be a 2-letter ISO country code (e.g. US, GB)')
    .toUpperCase(),
  capacityUnits: z
    .union([z.coerce.number().int().positive('Must be a positive whole number'), z.literal('')])
    .optional(),
  isDefault: z.boolean().optional(),
})

type FormValues = z.infer<typeof schema>

// ── Props ──────────────────────────────────────────────────────────────────────

interface CreateWarehouseModalProps {
  onClose: () => void
}

// ── Component ──────────────────────────────────────────────────────────────────

export function CreateWarehouseModal({ onClose }: CreateWarehouseModalProps) {
  const createWarehouse = useCreateWarehouse()
  const [customFieldValues, setCustomFieldValues] = useState<DynamicCustomFieldValues>({})

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      warehouseType: 'owned',
      country: 'US',
      isDefault: false,
    },
  })

  const onSubmit = async (values: FormValues) => {
    await createWarehouse.mutateAsync({
      name: values.name,
      code: values.code.toUpperCase(),
      warehouseType: values.warehouseType,
      address: {
        line1: values.addressLine1,
        line2: values.addressLine2 || undefined,
        city: values.city,
        state: values.state || undefined,
        postalCode: values.postalCode || undefined,
        country: values.country.toUpperCase(),
      },
      capacityUnits: values.capacityUnits !== '' && values.capacityUnits != null
        ? Number(values.capacityUnits)
        : undefined,
      isDefault: values.isDefault ?? false,
      customFields: normalizeDynamicFieldValues(customFieldValues),
    })
    onClose()
  }

  const inputCls = 'w-full h-9 px-3 rounded-btn border border-gray-300 text-body-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-colors'
  const labelCls = 'block text-label-md font-medium text-gray-700 mb-1'
  const errorCls = 'mt-1 text-label-sm text-danger'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-white rounded-card shadow-level-2 mx-4 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-heading-sm font-semibold text-gray-900">Add Warehouse</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-btn text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Form ── */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="px-6 py-5 space-y-4 overflow-y-auto flex-1"
        >
          {/* Name */}
          <div>
            <label className={labelCls}>
              Warehouse Name <span className="text-danger">*</span>
            </label>
            <input
              {...register('name')}
              className={inputCls}
              placeholder="e.g. Main Distribution Centre"
            />
            {errors.name && <p className={errorCls}>{errors.name.message}</p>}
          </div>

          {/* Code + Type */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>
                Code <span className="text-danger">*</span>
              </label>
              <input
                {...register('code')}
                className={inputCls}
                placeholder="e.g. WH-001"
                style={{ textTransform: 'uppercase' }}
              />
              {errors.code && <p className={errorCls}>{errors.code.message}</p>}
            </div>
            <div>
              <label className={labelCls}>
                Type <span className="text-danger">*</span>
              </label>
              <select {...register('warehouseType')} className={inputCls}>
                <option value="owned">Owned</option>
                <option value="leased">Leased</option>
                <option value="3pl">3PL</option>
              </select>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-3">
            <p className="text-label-md font-semibold text-gray-700">Address</p>
            <div>
              <label className={labelCls}>
                Street Address <span className="text-danger">*</span>
              </label>
              <input
                {...register('addressLine1')}
                className={inputCls}
                placeholder="123 Warehouse Street"
              />
              {errors.addressLine1 && <p className={errorCls}>{errors.addressLine1.message}</p>}
            </div>
            <div>
              <label className={labelCls}>Address Line 2</label>
              <input
                {...register('addressLine2')}
                className={inputCls}
                placeholder="Unit, building, floor (optional)"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>
                  City <span className="text-danger">*</span>
                </label>
                <input {...register('city')} className={inputCls} placeholder="London" />
                {errors.city && <p className={errorCls}>{errors.city.message}</p>}
              </div>
              <div>
                <label className={labelCls}>State / Province</label>
                <input {...register('state')} className={inputCls} placeholder="optional" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Postal Code</label>
                <input {...register('postalCode')} className={inputCls} placeholder="optional" />
              </div>
              <div>
                <label className={labelCls}>
                  Country (ISO) <span className="text-danger">*</span>
                </label>
                <input
                  {...register('country')}
                  className={inputCls}
                  placeholder="US"
                  maxLength={2}
                  style={{ textTransform: 'uppercase' }}
                />
                {errors.country && <p className={errorCls}>{errors.country.message}</p>}
              </div>
            </div>
          </div>

          {/* Capacity */}
          <div>
            <label className={labelCls}>Capacity (units)</label>
            <input
              {...register('capacityUnits')}
              type="number"
              min="1"
              step="1"
              className={`${inputCls} tabular-nums`}
              placeholder="e.g. 10000 (optional)"
            />
            {errors.capacityUnits && (
              <p className={errorCls}>{errors.capacityUnits.message as string}</p>
            )}
            <p className="mt-1 text-label-sm text-gray-400">
              Leave blank if capacity is unlimited / not tracked.
            </p>
          </div>

          {/* Default checkbox */}
          <div className="flex items-center gap-2">
            <input
              {...register('isDefault')}
              id="isDefault"
              type="checkbox"
              className="w-4 h-4 rounded border-gray-300 text-accent focus:ring-accent"
            />
            <label
              htmlFor="isDefault"
              className="text-body-sm text-gray-700 select-none cursor-pointer"
            >
              Set as default warehouse
            </label>
          </div>

          <DynamicCustomFieldsSection
            entityType="warehouse"
            values={customFieldValues}
            onChange={setCustomFieldValues}
            disabled={isSubmitting || createWarehouse.isPending}
          />

          {/* Error banner */}
          {createWarehouse.isError && (
            <div className="rounded-lg bg-danger-bg border border-danger/20 px-3 py-2 text-danger text-label-md">
              Failed to create warehouse. The code may already be in use.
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
              disabled={isSubmitting || createWarehouse.isPending}
              className="h-9 px-5 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {(isSubmitting || createWarehouse.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              Create Warehouse
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
