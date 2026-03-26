import { iotDeviceRepository, iotReadingRepository, rfidEpcMappingRepository } from '@/repositories'

export const iotRepository = {
  listDevices: (tenantId: string) => iotDeviceRepository.findByTenant(tenantId),
  listDevicesFiltered: (tenantId: string, filter: Record<string, unknown>) =>
    iotDeviceRepository.find(tenantId, filter),
  listDevicesByWarehouse: (tenantId: string, warehouseId: string) =>
    iotDeviceRepository.findByWarehouse(tenantId, warehouseId),
  getDeviceById: (tenantId: string, id: string) => iotDeviceRepository.findById(tenantId, id),
  getDeviceByDeviceId: (tenantId: string, deviceId: string) => iotDeviceRepository.findOne(tenantId, { deviceId }),
  createDevice: (payload: Record<string, unknown>) => iotDeviceRepository.create(payload as never),
  updateDevice: (tenantId: string, id: string, payload: Record<string, unknown>) =>
    iotDeviceRepository.updateById(tenantId, id, { $set: payload }),
  decommissionDevice: (tenantId: string, deviceId: string) =>
    iotDeviceRepository.decommissionDevice(tenantId, deviceId),

  getRecentReadings: (tenantId: string, deviceId: string, limit: number) =>
    iotReadingRepository.getRecentReadings(tenantId, deviceId, limit),
  getReadingsByDateRange: (tenantId: string, deviceId: string, from: Date, to: Date) =>
    iotReadingRepository.getReadingsByDateRange(tenantId, deviceId, from, to),
  getDeviceAnomalies: (tenantId: string, deviceId: string, limit: number) =>
    iotReadingRepository.findAnomalies(tenantId, deviceId, limit),
  getActiveBreaches: (tenantId: string) => iotReadingRepository.findActiveBreaches(tenantId),

  createEpcMapping: (payload: Record<string, unknown>) => rfidEpcMappingRepository.create(payload as never),
  getEpcMapping: (tenantId: string, epc: string) => rfidEpcMappingRepository.findByEpc(tenantId, epc),
  listEpcMappings: (tenantId: string) => rfidEpcMappingRepository.listAll(tenantId),
  deleteEpcMapping: (tenantId: string, epc: string) => rfidEpcMappingRepository.softDeleteByEpc(tenantId, epc),
}
