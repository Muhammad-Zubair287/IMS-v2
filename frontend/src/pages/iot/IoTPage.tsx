import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { useFeature } from '@/hooks/useFeature'
import { FEATURES } from '@/constants/features'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import {
  useCreateIotDevice,
  useIotAlerts,
  useIotDeviceDetail,
  useIotDevices,
  useIotReadings,
  useUpdateIotDevice,
} from '@/features/iot/hooks/useIot'
import IotDeviceFormModal from '@/features/iot/components/IotDeviceFormModal'
import type { IoTDeviceFormValues } from '@/features/iot/schema'
import { useIoTRealtime } from '@/features/iot/hooks/useIoTRealtime'


function formatDateTime(iso?: string): string {
  if (!iso) return 'N/A'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function IoTPage() {
  const canUse = useFeature(FEATURES.IOT)
  const [selectedDeviceId, setSelectedDeviceId] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [submitError, setSubmitError] = useState<string | undefined>(undefined)
  const createMutation = useCreateIotDevice()
  const updateMutation = useUpdateIotDevice()

  const {
    data: devices = [],
    isLoading: devicesLoading,
    isError: devicesError,
    refetch: refetchDevices,
  } = useIotDevices({}, canUse)
  const {
    data: alerts = [],
    isLoading: alertsLoading,
    isError: alertsError,
    refetch: refetchAlerts,
  } = useIotAlerts(canUse)
  useIoTRealtime({
    enabled: canUse,
    onAlert: () => void refetchAlerts(),
    onStatusChange: () => void refetchDevices(),
    onRfidScan: () => void refetchDevices(),
  })


  const selectedDevice = useMemo(
    () => devices.find((device) => device.id === selectedDeviceId) ?? devices[0],
    [devices, selectedDeviceId],
  )

  const {
    data: selectedDeviceDetail,
    isLoading: detailLoading,
    isError: detailError,
  } = useIotDeviceDetail(selectedDevice?.id ?? '', canUse && !!selectedDevice?.id)

  const {
    data: readings = [],
    isLoading: readingsLoading,
    isError: readingsError,
  } = useIotReadings(selectedDevice?.id ?? '', canUse && !!selectedDevice?.id)

  if (!canUse) {
    return (
      <LockedFeatureCard
        feature="IoT & RFID"
        requiredTier="enterprise"
        description="Connect IoT sensors and RFID readers for automated, real-time inventory tracking across your warehouses."
      />
    )
  }

  if (devicesLoading || alertsLoading) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto space-y-5">
        <div className="h-10 rounded-card skeleton" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-24 rounded-card skeleton" />
          <div className="h-24 rounded-card skeleton" />
          <div className="h-24 rounded-card skeleton" />
        </div>
        <div className="h-64 rounded-card skeleton" />
      </div>
    )
  }

  if (devicesError || alertsError) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-card shadow-level-1 p-6 text-center">
          <p className="text-heading-sm font-semibold text-gray-900">Unable to load IoT data</p>
          <p className="text-body-md text-gray-500 mt-1">Please try again. If the issue persists, contact support.</p>
          <button
            type="button"
            onClick={() => {
              void refetchDevices()
              void refetchAlerts()
            }}
            className="mt-4 h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const onlineCount = devices.filter((device) => device.status === 'online').length
  const activeAlerts = alerts.filter((a) => a.status === 'active').length
  const resolvedAlerts = alerts.filter((alert) => alert.status === 'resolved').length

  function openCreateForm() {
    setSubmitError(undefined)
    setFormMode('create')
    setIsFormOpen(true)
  }

  function openEditForm() {
    if (!selectedDevice) return
    setSubmitError(undefined)
    setFormMode('edit')
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
    setSubmitError(undefined)
  }

  async function handleSubmitDevice(values: IoTDeviceFormValues) {
    setSubmitError(undefined)
    try {
      if (formMode === 'create') {
        const created = await createMutation.mutateAsync({
          name: values.name,
          deviceType: values.deviceType,
          warehouseId: values.warehouseId,
          zone: values.zone || undefined,
          status: values.status,
        })
        setSelectedDeviceId(created.id)
      } else if (selectedDevice) {
        await updateMutation.mutateAsync({
          id: selectedDevice.id,
          body: {
            name: values.name,
            deviceType: values.deviceType,
            warehouseId: values.warehouseId,
            zone: values.zone || undefined,
            status: values.status,
          },
        })
      }
      closeForm()
    } catch {
      setSubmitError('Unable to save device configuration. Please review inputs and retry.')
    }
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <h1 className="text-display-sm font-bold text-gray-900">IoT & RFID</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openEditForm}
            disabled={!selectedDevice}
            className="h-10 px-4 rounded-btn border border-gray-300 bg-white text-label-md font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            Edit Device
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Register Device
          </button>
        </div>
      </div>
      <p className="text-body-md text-gray-500 -mt-4">Automated inventory tracking via connected devices</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-card shadow-level-1 p-4">
          <p className="text-label-md text-gray-500 uppercase tracking-wide">Devices</p>
          <p className="text-display-sm font-bold text-gray-900 tabular-nums mt-0.5">{devices.length}</p>
        </div>
        <div className="bg-white rounded-card shadow-level-1 p-4">
          <p className="text-label-md text-gray-500 uppercase tracking-wide">Online</p>
          <p className="text-display-sm font-bold text-success tabular-nums mt-0.5">{onlineCount}</p>
        </div>
        <div className="bg-white rounded-card shadow-level-1 p-4">
          <p className="text-label-md text-gray-500 uppercase tracking-wide">Active Alerts</p>
          <p className="text-display-sm font-bold text-danger tabular-nums mt-0.5">{activeAlerts}</p>
        </div>
      </div>

      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-heading-sm font-semibold text-gray-900">Connected Devices</h2>
        </div>

        {devices.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-heading-sm font-semibold text-gray-900">No IoT devices connected</p>
            <p className="text-body-md text-gray-500 mt-1">Register your first sensor or RFID reader to start live tracking.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {devices.map((device) => (
              <div
                key={device.id}
                className={[
                  'px-5 py-4 flex items-center justify-between gap-4 cursor-pointer transition-colors',
                  selectedDevice?.id === device.id ? 'bg-accent-soft' : 'hover:bg-gray-50',
                ].join(' ')}
                onClick={() => setSelectedDeviceId(device.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setSelectedDeviceId(device.id)
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <div className="min-w-0">
                  <p className="text-body-md font-semibold text-gray-900 truncate">{device.name}</p>
                  <p className="text-label-md text-gray-500 mt-0.5">{device.deviceType} • Warehouse {device.warehouseId}</p>
                </div>
                <span className={[
                  'px-2 py-0.5 rounded-chip text-label-sm font-medium',
                  device.status === 'online' ? 'bg-success-bg text-success' :
                  device.status === 'offline' ? 'bg-gray-100 text-gray-600' :
                  'bg-danger-bg text-danger',
                ].join(' ')}>
                  {device.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-heading-sm font-semibold text-gray-900">Device Detail</h2>
            {selectedDevice ? <span className="text-label-sm text-gray-500">{selectedDevice.id}</span> : null}
          </div>

          {!selectedDevice ? (
            <div className="px-5 py-12 text-center">
              <p className="text-body-md text-gray-500">Select a device to inspect recent telemetry.</p>
            </div>
          ) : detailLoading || readingsLoading ? (
            <div className="px-5 py-5 space-y-3">
              <div className="h-5 rounded-card skeleton" />
              <div className="h-5 rounded-card skeleton" />
              <div className="h-5 rounded-card skeleton" />
              <div className="h-20 rounded-card skeleton" />
            </div>
          ) : detailError || readingsError ? (
            <div className="px-5 py-12 text-center">
              <p className="text-body-md text-danger">Unable to load selected device details.</p>
            </div>
          ) : (
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-label-sm text-gray-500 uppercase tracking-wide">Type</p>
                  <p className="text-body-md font-semibold text-gray-900 mt-0.5">{selectedDeviceDetail?.deviceType ?? selectedDevice.deviceType}</p>
                </div>
                <div>
                  <p className="text-label-sm text-gray-500 uppercase tracking-wide">Zone</p>
                  <p className="text-body-md font-semibold text-gray-900 mt-0.5">{selectedDeviceDetail?.zone ?? selectedDevice.zone ?? 'Not assigned'}</p>
                </div>
                <div>
                  <p className="text-label-sm text-gray-500 uppercase tracking-wide">Last Seen</p>
                  <p className="text-body-md font-semibold text-gray-900 mt-0.5">{formatDateTime(selectedDeviceDetail?.lastSeenAt ?? selectedDevice.lastSeenAt)}</p>
                </div>
                <div>
                  <p className="text-label-sm text-gray-500 uppercase tracking-wide">Status</p>
                  <p className="text-body-md font-semibold text-gray-900 mt-0.5 capitalize">{selectedDeviceDetail?.status ?? selectedDevice.status}</p>
                </div>
              </div>

              <div>
                <p className="text-label-sm text-gray-500 uppercase tracking-wide mb-2">Latest Readings</p>
                {readings.length === 0 ? (
                  <p className="text-body-sm text-gray-500">No recent readings available for this device.</p>
                ) : (
                  <div className="space-y-2">
                    {readings.slice(0, 6).map((reading) => (
                      <div key={reading.id} className="border border-gray-100 rounded-btn px-3 py-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-body-sm font-medium text-gray-900 truncate">{reading.readingType}</p>
                          <p className="text-label-sm text-gray-500">{formatDateTime(reading.recordedAt)}</p>
                        </div>
                        <p className="text-body-sm font-semibold tabular-nums text-gray-900">
                          {reading.value}
                          {reading.unit ? ` ${reading.unit}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-heading-sm font-semibold text-gray-900">Alerts</h2>
            <div className="flex items-center gap-2 text-label-sm">
              <span className="px-2 py-0.5 rounded-chip bg-danger-bg text-danger font-medium">Active {activeAlerts}</span>
              <span className="px-2 py-0.5 rounded-chip bg-success-bg text-success font-medium">Resolved {resolvedAlerts}</span>
            </div>
          </div>

          {alerts.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-body-md text-gray-500">No alerts to review.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {alerts.slice(0, 12).map((alert) => (
                <div key={alert.id} className="px-5 py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-body-sm font-semibold text-gray-900 truncate">{alert.message}</p>
                    <p className="text-label-sm text-gray-500 mt-0.5">
                      Device {alert.deviceId} • Triggered {formatDateTime(alert.triggeredAt)}
                    </p>
                    {alert.resolvedAt ? (
                      <p className="text-label-sm text-gray-500">Resolved {formatDateTime(alert.resolvedAt)}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={[
                        'px-2 py-0.5 rounded-chip text-label-sm font-medium capitalize',
                        alert.severity === 'critical'
                          ? 'bg-danger-bg text-danger'
                          : alert.severity === 'warning'
                            ? 'bg-warning-bg text-warning'
                            : 'bg-accent-soft text-accent',
                      ].join(' ')}
                    >
                      {alert.severity}
                    </span>
                    <span
                      className={[
                        'px-2 py-0.5 rounded-chip text-label-sm font-medium capitalize',
                        alert.status === 'active' ? 'bg-danger-bg text-danger' : 'bg-success-bg text-success',
                      ].join(' ')}
                    >
                      {alert.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <IotDeviceFormModal
        isOpen={isFormOpen}
        mode={formMode}
        initialDevice={formMode === 'edit' ? selectedDevice : undefined}
        isSubmitting={isSubmitting}
        submitError={submitError}
        onClose={closeForm}
        onSubmit={handleSubmitDevice}
      />
    </div>
  )
}