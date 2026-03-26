import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { iotDeviceFormSchema, type IoTDeviceFormValues } from '../schema'
import type { IoTDevice } from '../types/types'

interface IotDeviceFormModalProps {
  isOpen: boolean
  mode: 'create' | 'edit'
  initialDevice?: IoTDevice
  isSubmitting: boolean
  submitError?: string
  onClose: () => void
  onSubmit: (values: IoTDeviceFormValues) => Promise<void>
}

function toDefaults(initialDevice?: IoTDevice): IoTDeviceFormValues {
  return {
    name: initialDevice?.name ?? '',
    deviceType: initialDevice?.deviceType ?? '',
    warehouseId: initialDevice?.warehouseId ?? '',
    zone: initialDevice?.zone ?? '',
    status:
      initialDevice?.status === 'maintenance' || initialDevice?.status === 'offline'
        ? initialDevice.status
        : 'online',
  }
}

export default function IotDeviceFormModal({
  isOpen,
  mode,
  initialDevice,
  isSubmitting,
  submitError,
  onClose,
  onSubmit,
}: IotDeviceFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IoTDeviceFormValues>({
    resolver: zodResolver(iotDeviceFormSchema),
    defaultValues: toDefaults(initialDevice),
  })

  useEffect(() => {
    reset(toDefaults(initialDevice))
  }, [initialDevice, reset])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40">
      <div className="w-full max-w-xl rounded-card bg-white shadow-level-2">
        <form onSubmit={handleSubmit(async (values) => onSubmit(values))}>
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-heading-sm font-semibold text-gray-900">
              {mode === 'create' ? 'Register IoT Device' : 'Edit IoT Device'}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3 rounded-btn border border-gray-300 bg-white text-label-sm text-gray-700 hover:bg-gray-50"
            >
              Close
            </button>
          </div>

          <div className="p-5 space-y-4">
            <label className="block">
              <span className="text-label-sm font-medium text-gray-700">Device Name</span>
              <input
                {...register('name')}
                placeholder="Warehouse A RFID Reader"
                className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900"
              />
              {errors.name ? <p className="text-label-sm text-danger mt-1">{errors.name.message}</p> : null}
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-label-sm font-medium text-gray-700">Device Type</span>
                <input
                  {...register('deviceType')}
                  placeholder="rfid_reader"
                  className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900"
                />
                {errors.deviceType ? <p className="text-label-sm text-danger mt-1">{errors.deviceType.message}</p> : null}
              </label>

              <label className="block">
                <span className="text-label-sm font-medium text-gray-700">Warehouse ID</span>
                <input
                  {...register('warehouseId')}
                  placeholder="wh_001"
                  className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900"
                />
                {errors.warehouseId ? <p className="text-label-sm text-danger mt-1">{errors.warehouseId.message}</p> : null}
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-label-sm font-medium text-gray-700">Zone</span>
                <input
                  {...register('zone')}
                  placeholder="Aisle 4"
                  className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900"
                />
                {errors.zone ? <p className="text-label-sm text-danger mt-1">{errors.zone.message}</p> : null}
              </label>

              <label className="block">
                <span className="text-label-sm font-medium text-gray-700">Status</span>
                <select
                  {...register('status')}
                  className="mt-1 h-10 w-full rounded-btn border border-gray-300 px-3 text-body-sm text-gray-900"
                >
                  <option value="online">online</option>
                  <option value="offline">offline</option>
                  <option value="maintenance">maintenance</option>
                </select>
              </label>
            </div>

            {submitError ? <p className="text-label-sm text-danger">{submitError}</p> : null}
          </div>

          <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-btn border border-gray-300 bg-white text-label-md font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : mode === 'create' ? 'Register Device' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
