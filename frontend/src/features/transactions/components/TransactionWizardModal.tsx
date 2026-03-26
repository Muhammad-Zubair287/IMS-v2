import { useMemo, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Loader2, ArrowLeftRight, ArrowDownCircle, ArrowUpCircle, RefreshCw } from 'lucide-react'
import { useProducts } from '@/features/products/hooks/useProducts'
import { useWarehousesSimple } from '@/features/warehouses/hooks/useWarehouses'
import {
  useCreateAdjustment,
  useCreateStockIn,
  useCreateStockOut,
  useCreateTransfer,
} from '@/features/transactions/hooks/useTransactions'
import { useToast } from '@/hooks'
import {
  transactionWizardSchema,
  type TransactionWizardValues,
  TRANSACTION_WIZARD_TYPES,
} from '@/features/transactions/schema'

type WizardStep = 1 | 2 | 3
type WizardTransactionType = (typeof TRANSACTION_WIZARD_TYPES)[number]

interface TransactionWizardModalProps {
  onClose: () => void
}

const TYPE_OPTIONS: Array<{
  id: WizardTransactionType
  label: string
  description: string
  icon: ReactNode
  chipClass: string
}> = [
  {
    id: 'STOCK_IN',
    label: 'Stock In',
    description: 'Receive inventory into a warehouse.',
    icon: <ArrowDownCircle className="w-4 h-4" />,
    chipClass: 'bg-success-bg text-success',
  },
  {
    id: 'STOCK_OUT',
    label: 'Stock Out',
    description: 'Dispatch inventory from a warehouse.',
    icon: <ArrowUpCircle className="w-4 h-4" />,
    chipClass: 'bg-danger-bg text-danger',
  },
  {
    id: 'TRANSFER',
    label: 'Transfer',
    description: 'Move inventory between warehouses.',
    icon: <ArrowLeftRight className="w-4 h-4" />,
    chipClass: 'bg-accent-tint text-accent',
  },
  {
    id: 'ADJUSTMENT',
    label: 'Adjustment',
    description: 'Correct inventory with a reason.',
    icon: <RefreshCw className="w-4 h-4" />,
    chipClass: 'bg-warning-bg text-warning',
  },
]

const STEP_LABELS: Record<WizardStep, string> = {
  1: 'Type',
  2: 'Details',
  3: 'Review',
}

export function TransactionWizardModal({ onClose }: TransactionWizardModalProps) {
  const [step, setStep] = useState<WizardStep>(1)
  const { success, error } = useToast()

  const { data: productData, isLoading: isProductsLoading } = useProducts({ limit: 100 })
  const { data: warehouses = [], isLoading: isWarehousesLoading } = useWarehousesSimple()

  const createStockIn = useCreateStockIn()
  const createStockOut = useCreateStockOut()
  const createTransfer = useCreateTransfer()
  const createAdjustment = useCreateAdjustment()

  const products = productData?.products ?? []

  const {
    register,
    watch,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TransactionWizardValues>({
    resolver: zodResolver(transactionWizardSchema) as Resolver<TransactionWizardValues>,
    defaultValues: {
      transactionType: 'STOCK_IN',
      productId: '',
      warehouseId: '',
      toWarehouseId: '',
      quantity: 1,
      unitCost: 0,
      reference: '',
      notes: '',
      requiresApproval: false,
      adjustmentDirection: 'increase',
    },
  })

  const txType = watch('transactionType')
  const productId = watch('productId')
  const warehouseId = watch('warehouseId')
  const toWarehouseId = watch('toWarehouseId')
  const quantity = watch('quantity')
  const unitCost = watch('unitCost')
  const reference = watch('reference')
  const notes = watch('notes')
  const adjustmentDirection = watch('adjustmentDirection') ?? 'increase'
  const requiresApproval = watch('requiresApproval') ?? false

  const selectedProduct = useMemo(() => products.find((p) => p.id === productId), [products, productId])
  const selectedWarehouse = useMemo(() => warehouses.find((w) => w.id === warehouseId), [warehouses, warehouseId])
  const selectedToWarehouse = useMemo(() => warehouses.find((w) => w.id === toWarehouseId), [warehouses, toWarehouseId])

  const totalValue = Math.max(0, (quantity || 0) * (unitCost || 0))

  const isMutating = createStockIn.isPending || createStockOut.isPending || createTransfer.isPending || createAdjustment.isPending

  async function moveNext() {
    if (step === 1) {
      setStep(2)
      return
    }

    if (step === 2) {
      const fields: Array<keyof TransactionWizardValues> = ['productId', 'warehouseId', 'quantity', 'unitCost', 'notes', 'toWarehouseId']
      const ok = await trigger(fields)
      if (ok) setStep(3)
    }
  }

  function moveBack() {
    if (step === 1) return
    setStep((prev) => (prev === 3 ? 2 : 1))
  }

  async function onSubmit(values: TransactionWizardValues) {
    try {
      if (values.transactionType === 'STOCK_IN') {
        await createStockIn.mutateAsync({
          productId: values.productId,
          warehouseId: values.warehouseId,
          quantity: values.quantity,
          unitCost: values.unitCost,
          reference: values.reference || undefined,
          notes: values.notes || undefined,
          requiresApproval: values.requiresApproval ?? false,
        })
      } else if (values.transactionType === 'STOCK_OUT') {
        await createStockOut.mutateAsync({
          productId: values.productId,
          warehouseId: values.warehouseId,
          quantity: values.quantity,
          unitCost: values.unitCost,
          reference: values.reference || undefined,
          notes: values.notes || undefined,
          requiresApproval: values.requiresApproval ?? false,
        })
      } else if (values.transactionType === 'TRANSFER') {
        await createTransfer.mutateAsync({
          productId: values.productId,
          fromWarehouseId: values.warehouseId,
          toWarehouseId: values.toWarehouseId ?? '',
          quantity: values.quantity,
          unitCost: values.unitCost,
          reference: values.reference || undefined,
          notes: values.notes || undefined,
          requiresApproval: values.requiresApproval ?? false,
        })
      } else {
        const signedQuantity = (values.adjustmentDirection ?? 'increase') === 'decrease' ? values.quantity * -1 : values.quantity
        await createAdjustment.mutateAsync({
          productId: values.productId,
          warehouseId: values.warehouseId,
          quantity: signedQuantity,
          unitCost: values.unitCost,
          reference: values.reference || undefined,
          notes: values.notes?.trim() ?? '',
        })
      }

      success('Transaction recorded successfully')
      onClose()
    } catch {
      error('Failed to create transaction. Please review fields and try again.')
    }
  }

  const pendingLabel = txType === 'TRANSFER'
    ? 'Create Transfer'
    : txType === 'STOCK_OUT'
    ? 'Create Stock Out'
    : txType === 'ADJUSTMENT'
    ? 'Create Adjustment'
    : 'Create Stock In'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="relative w-full max-w-3xl max-h-screen overflow-y-auto bg-white rounded-card shadow-level-2 mx-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-heading-sm font-semibold text-gray-900">New Transaction</h2>
            <p className="text-label-sm text-gray-500 mt-0.5">Step {step} of 3: {STEP_LABELS[step]}</p>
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
            <div className="space-y-3">
              <p className="text-body-sm text-gray-600">Choose the transaction type.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {TYPE_OPTIONS.map((option) => {
                  const selected = txType === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setValue('transactionType', option.id, { shouldValidate: true })}
                      className={[
                        'text-left rounded-card border px-4 py-3 transition-colors',
                        selected ? 'border-accent bg-accent-tint' : 'border-gray-200 hover:border-gray-300',
                      ].join(' ')}
                    >
                      <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-chip text-label-sm font-medium ${option.chipClass}`}>
                        {option.icon}
                        {option.label}
                      </div>
                      <p className="text-body-sm text-gray-600 mt-2">{option.description}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Product <span className="text-danger">*</span></label>
                  <select {...register('productId')} className="input-field" disabled={isProductsLoading}>
                    <option value="">{isProductsLoading ? 'Loading products...' : 'Select product...'}</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>{product.sku} • {product.name}</option>
                    ))}
                  </select>
                  {errors.productId && <p className="mt-1 text-label-sm text-danger">{errors.productId.message}</p>}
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

              {txType === 'TRANSFER' && (
                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Destination Warehouse <span className="text-danger">*</span></label>
                  <select {...register('toWarehouseId')} className="input-field" disabled={isWarehousesLoading}>
                    <option value="">Select destination warehouse...</option>
                    {warehouses
                      .filter((warehouse) => warehouse.id !== warehouseId)
                      .map((warehouse) => (
                        <option key={warehouse.id} value={warehouse.id}>{warehouse.name} ({warehouse.code})</option>
                      ))}
                  </select>
                  {errors.toWarehouseId && <p className="mt-1 text-label-sm text-danger">{errors.toWarehouseId.message}</p>}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Quantity <span className="text-danger">*</span></label>
                  <input {...register('quantity')} type="number" min="1" step="1" className="input-field tabular-nums" />
                  {errors.quantity && <p className="mt-1 text-label-sm text-danger">{errors.quantity.message}</p>}
                </div>

                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Unit Cost (cents) <span className="text-danger">*</span></label>
                  <input {...register('unitCost')} type="number" min="0" step="1" className="input-field tabular-nums" />
                  {errors.unitCost && <p className="mt-1 text-label-sm text-danger">{errors.unitCost.message}</p>}
                </div>
              </div>

              {txType === 'ADJUSTMENT' && (
                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Adjustment Direction</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setValue('adjustmentDirection', 'increase', { shouldValidate: true })}
                      className={[
                        'h-9 px-3 rounded-btn text-label-md border transition-colors',
                        adjustmentDirection === 'increase' ? 'bg-success-bg border-success/30 text-success' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50',
                      ].join(' ')}
                    >
                      Increase
                    </button>
                    <button
                      type="button"
                      onClick={() => setValue('adjustmentDirection', 'decrease', { shouldValidate: true })}
                      className={[
                        'h-9 px-3 rounded-btn text-label-md border transition-colors',
                        adjustmentDirection === 'decrease' ? 'bg-danger-bg border-danger/30 text-danger' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50',
                      ].join(' ')}
                    >
                      Decrease
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-label-md font-medium text-gray-700 mb-1">Reference</label>
                  <input {...register('reference')} className="input-field" placeholder="e.g. PO-2026-0019" />
                </div>

                {txType !== 'ADJUSTMENT' && (
                  <div className="pt-6">
                    <label className="inline-flex items-center gap-2 text-label-md text-gray-700">
                      <input {...register('requiresApproval')} type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                      Requires manager approval
                    </label>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-label-md font-medium text-gray-700 mb-1">
                  {txType === 'ADJUSTMENT' ? 'Reason' : 'Notes'}
                  {txType === 'ADJUSTMENT' ? <span className="text-danger"> *</span> : null}
                </label>
                <textarea {...register('notes')} rows={3} className="input-field resize-none" placeholder={txType === 'ADJUSTMENT' ? 'Reason for inventory correction...' : 'Optional note...'} />
                {errors.notes && <p className="mt-1 text-label-sm text-danger">{errors.notes.message}</p>}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-card border border-gray-200 bg-gray-50 p-4 space-y-2">
                <p className="text-label-md text-gray-500 uppercase tracking-wide">Review</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-4">
                  <p className="text-body-sm text-gray-600">Type</p>
                  <p className="text-body-sm font-medium text-gray-900">{TYPE_OPTIONS.find((o) => o.id === txType)?.label ?? txType}</p>

                  <p className="text-body-sm text-gray-600">Product</p>
                  <p className="text-body-sm font-medium text-gray-900">{selectedProduct ? `${selectedProduct.sku} • ${selectedProduct.name}` : 'Not selected'}</p>

                  <p className="text-body-sm text-gray-600">Warehouse</p>
                  <p className="text-body-sm font-medium text-gray-900">{selectedWarehouse?.name ?? 'Not selected'}</p>

                  {txType === 'TRANSFER' && (
                    <>
                      <p className="text-body-sm text-gray-600">Destination</p>
                      <p className="text-body-sm font-medium text-gray-900">{selectedToWarehouse?.name ?? 'Not selected'}</p>
                    </>
                  )}

                  <p className="text-body-sm text-gray-600">Quantity</p>
                  <p className="text-body-sm font-medium text-gray-900 tabular-nums">
                    {txType === 'ADJUSTMENT' && adjustmentDirection === 'decrease' ? '-' : ''}
                    {quantity || 0}
                  </p>

                  <p className="text-body-sm text-gray-600">Unit Cost</p>
                  <p className="text-body-sm font-medium text-gray-900 tabular-nums">{(unitCost || 0).toLocaleString()}</p>

                  <p className="text-body-sm text-gray-600">Total Value</p>
                  <p className="text-body-sm font-semibold text-gray-900 tabular-nums">{totalValue.toLocaleString()}</p>

                  <p className="text-body-sm text-gray-600">Reference</p>
                  <p className="text-body-sm font-medium text-gray-900">{reference || '—'}</p>

                  {txType !== 'ADJUSTMENT' && (
                    <>
                      <p className="text-body-sm text-gray-600">Requires Approval</p>
                      <p className="text-body-sm font-medium text-gray-900">{requiresApproval ? 'Yes' : 'No'}</p>
                    </>
                  )}

                  <p className="text-body-sm text-gray-600">Notes</p>
                  <p className="text-body-sm font-medium text-gray-900">{notes || '—'}</p>
                </div>
              </div>

              {(createStockIn.isError || createStockOut.isError || createTransfer.isError || createAdjustment.isError) && (
                <div className="rounded-card border border-danger/20 bg-danger-bg px-4 py-3">
                  <p className="text-body-sm font-medium text-danger">Transaction submission failed. Please retry.</p>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={moveBack}
              disabled={step === 1 || isMutating}
              className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Back
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isMutating}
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
                  disabled={isSubmitting || isMutating}
                  className="h-9 px-5 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-60 flex items-center gap-2"
                >
                  {(isSubmitting || isMutating) && <Loader2 className="w-4 h-4 animate-spin" />}
                  {pendingLabel}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
