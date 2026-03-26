import { z } from 'zod'

export const listDevicesSchema = z.object({
  warehouseId: z.string().optional(),
  deviceType: z.string().optional(),
  status: z.string().optional(),
})

export const deviceIdParamsSchema = z.object({
  id: z.string().min(1),
})

export const warehouseIdParamsSchema = z.object({
  warehouseId: z.string().min(1),
})

export const alertIdParamsSchema = z.object({
  id: z.string().min(1),
})

export const createDeviceSchema = z.object({
  warehouseId: z.string().min(1),
  deviceId: z.string().min(1),
  name: z.string().min(1).max(120),
  deviceType: z.string().min(1),
  sensorModel: z.string().min(1),
  readingUnit: z.string().min(1),
  readingInterval: z.number().int().min(60).max(86400).optional(),
  readingThresholdMin: z.number().optional(),
  readingThresholdMax: z.number().optional(),
  alertsEnabled: z.boolean().optional(),
  alertRecipients: z.array(z.string().email()).optional(),
  zone: z.string().optional(),
  aisle: z.string().optional(),
  bay: z.string().optional(),
  mqttTopic: z.string().min(1).optional(),
  certificateId: z.string().min(1).optional(),
})

export const updateDeviceSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  status: z.enum(['active', 'offline', 'paused', 'error', 'decommissioned']).optional(),
  readingInterval: z.number().int().min(60).max(86400).optional(),
  readingThresholdMin: z.number().optional(),
  readingThresholdMax: z.number().optional(),
  alertsEnabled: z.boolean().optional(),
  alertRecipients: z.array(z.string().email()).optional(),
  zone: z.string().optional(),
  aisle: z.string().optional(),
  bay: z.string().optional(),
})

export const setDeviceIntervalSchema = z.object({
  readingInterval: z.number().int().min(60).max(86400),
})

export const readingsQuerySchema = z.object({
  deviceId: z.string().min(1),
  limit: z.coerce.number().int().min(1).max(1000).optional().default(100),
})

export const latestReadingsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).optional().default(50),
})

export const warehouseReadingsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(1000).optional().default(100),
})

export const readingsHistoryQuerySchema = z.object({
  deviceId: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
})

export const createEpcMappingSchema = z.object({
  epc: z.string().min(1),
  productId: z.string().min(1),
  warehouseId: z.string().min(1),
  notes: z.string().max(500).optional(),
})

export const epcParamsSchema = z.object({
  epc: z.string().min(1),
})

export const acknowledgeAlertSchema = z.object({
  note: z.string().max(500).optional(),
})

export const alertsHistoryQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).optional().default(100),
})
