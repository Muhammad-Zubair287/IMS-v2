import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Loader2, ClipboardCheck } from 'lucide-react'
import { useWarehousesSimple } from '@/features/warehouses/hooks/useWarehouses'
import { createStockTakeSchema, type CreateStockTakeInput } from '@/features/stock-takes/schema'
import { useCreateStockTake } from '@/features/stock-takes/hooks/useStockTakes'
import { useToast } from '@/hooks'

type WizardStep = 1 | 2 | 3

interface StockTakeWizardModalProps {
  onClose: () => void
}

const TYPE_OPTIONS: Array<{ id: CreateStockTakeInput['type']; label: string; description: string }> = [
  { id: 'full', label: 'Full Count', description: 'Count all products in selected warehouse.' },
  { id: 'partial', label: 'Partial Count', description: 'Count a subset of products or zones.' },
  { id: 'cycle_count', label: 'Cycle Count', description: 'Recurring count for high-value inventory.' },
  { id: 'spot_check', label: 'Spot Check', description: 'Quick verification of a specific area.' },
  { id: 'blind', label: 'Blind Count', description: 'Hide expected quantity during counting.' },
]

const STEP_LABELS: Record<WizardStep, string> = {
  1: 'Basics',
  2: 'Scope & Schedule',
  3: 'Review',
}

function toDateTimeLocalValue(value?: string) {
  if (!value) return ''
  const d = new Date(value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function toIsoOrUndefined(value?: string) {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString()
}

export function StockTakeWizardModal({ onClose }: StockTakeWizardModalProps) {
  const [step, setStep] = useState<WizardStep>(1)
  const { success, error } = useToast()
  const { data: warehouses = [], isLoading: isWarehousesLoading } = useWarehousesSimple()
  const createStockTake = useCreateStockTake()

  const {
    register,
    watch,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateStockTakeInput>({
    resolver: zodResolver(createStockTakeSchema) as Resolver<CreateStockTakeInput>,
    defaultValues: {
      name: '',
      type: 'full',
      warehouseId: '',
      isBlind: false,
      scheduledAt: '',
    },
  })

  const name = watch('name')
  const type = watch('type')
  const warehouseId = watch('warehouseId')
  const isBlind = watch('isBlind') ?? false
  const scheduledAt = watch('scheduledAt')

  const selectedWarehouse = warehouses.find((w) => w.id === warehouseId)
  const selectedType = TYPE_OPTIONS.find((option) => option.id === type)

  async function moveNext() {
    if (step === 1) {
      const ok = await trigger(['name', 'type', 'warehouseId'])
      if (ok) setStep(2)
      return
    }

    if (step === 2) {
      const ok = await trigger(['isBlind', 'scheduledAt'])
      if (ok) setStep(3)
    }
  }

  function moveBack() {
    if (step === 1) return
    setStep((prev) => (prev === 3 ? 2 : 1))
  }

  async function onSubmit(values: CreateStockTakeInput) {
    try {
      await createStockTake.mutateAsync({
        name: values.name,
        type: values.type,
        warehouseId: values.warehouseId,
        isBlind: values.isBlind,
        scheduledAt: toIsoOrUndefined(values.scheduledAt),
      })

      success('Stock take session created')
      onClose()
    } catch {
      error('Failed to create stock take session')
    }
  }

  const isPending = createStockTake.isPending || isSubmitting

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="relative w-full max-w-2xl max-h-screen overflow-y-auto bg-white rounded-card shadow-level-2 mx-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent-tint flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h2 className="text-heading-sm font-semibold text-gray-900">New Stock Take Session</h2>
              <p className="text-label-sm text-gray-500">Step {step} of 3: {STEP_LABELS[step]}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-btn text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-label-md font-medium text-gray-700 mb-1">Session Name <span className="text-danger">*</span></label>
                <input
                  {...register('name')}
                  className="input-field"
                  placeholder="e.g. Q1 Main Warehouse Count"
                />
                {errors.name && <p className="mt-1 text-label-sm text-danger">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-label-md font-medium text-gray-700 mb-2">Stock Take Type <span className="text-danger">*</span></label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {TYPE_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setValue('type', option.id, { shouldValidate: true })}
                      className={[
                        'text-left rounded-card border px-4 py-3 transition-colors',
                        type === option.id ? 'border-accent bg-accent-tint' : 'border-gray-200 hover:border-gray-300',
                      ].join(' ')}
                    >
                      <p className="text-label-md font-semibold text-gray-900">{option.label}</p>
                      <p className="text-body-sm text-gray-600 mt-1">{option.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-label-md font-medium text-gray-700 mb-1">Warehouse <span className="text-danger">*</span></label>
                <select {...register('warehouseId')} className="input-field" disabled={isWarehousesLoading}>
                  <option value="">{isWarehousesLoading ? 'Loading warehouses...' : 'Select warehouse...'}</option>
                  {warehouses.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>{warehouse.name} ({warehouse.code})</option>
                  ))}
                </select>
                {errors.warehouseId && <p className="mt-1 text-label-sm text-danger">{errors.warehouseId.message}</p>}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-card border border-gray-200 bg-gray-50 p-4">
                <label className="inline-flex items-center gap-2 text-label-md text-gray-700">
                  <input {...register('isBlind')} type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                  Enable blind count mode
                </label>
                <p className="text-label-sm text-gray-500 mt-1">When enabled, expected quantities are hidden during counting.</p>
              </div>

              <div>
                <label className="block text-label-md font-medium text-gray-700 mb-1">Schedule (optional)</label>
                <input
                  type="datetime-local"
                  value={toDateTimeLocalValue(scheduledAt)}
                  onChange={(event) => setValue('scheduledAt', event.target.value ? new Date(event.target.value).toISOString() : undefined, { shouldValidate: true })}
                  className="input-field"
                />
                <p className="mt-1 text-label-sm text-gray-500">Leave empty to start as draft immediately.</p>
                {errors.scheduledAt && <p className="mt-1 text-label-sm text-danger">{errors.scheduledAt.message}</p>}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="rounded-card border border-gray-200 bg-gray-50 p-4 space-y-3">
              <p className="text-label-md text-gray-500 uppercase tracking-wide">Review</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-4">
                <p className="text-body-sm text-gray-600">Name</p>
                <p className="text-body-sm font-medium text-gray-900">{name}</p>

                <p className="text-body-sm text-gray-600">Type</p>
                <p className="text-body-sm font-medium text-gray-900">{selectedType?.label ?? type}</p>

                <p className="text-body-sm text-gray-600">Warehouse</p>
                <p className="text-body-sm font-medium text-gray-900">{selectedWarehouse?.name ?? 'Not selected'}</p>

                <p className="text-body-sm text-gray-600">Blind Count</p>
                <p className="text-body-sm font-medium text-gray-900">{isBlind ? 'Enabled' : 'Disabled'}</p>

                <p className="text-body-sm text-gray-600">Scheduled</p>
                <p className="text-body-sm font-medium text-gray-900">{scheduledAt ? new Date(scheduledAt).toLocaleString() : 'Not scheduled'}</p>
              </div>

              {createStockTake.isError && (
                <div className="rounded-card border border-danger/20 bg-danger-bg px-4 py-3">
                  <p className="text-body-sm font-medium text-danger">Could not create stock take session. Please retry.</p>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={moveBack}
              disabled={step === 1 || isPending}
              className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Back
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isPending}
                className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={moveNext}
                  className="h-9 px-5 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors"
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-9 px-5 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60 flex items-center gap-2"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Session
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
