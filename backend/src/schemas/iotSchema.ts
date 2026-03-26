import { z } from 'zod'

// --- Device Management Schemas ---

export const IoTDeviceCreateSchema = z.object({
  warehouseId: z.string().min(1, 'Warehouse ID required'),
  name: z.string().min(1).max(255, 'Device name must be <= 255 chars'),
  description: z.string().max(1024).optional(),
  deviceId: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9_-]+$/, 'Device ID must be alphanumeric, dash, underscore only'),
  deviceType: z.enum([
    'temperature',
    'humidity',
    'pressure',
    'light',
    'motion',
    'rfid',
    'barcode',
    'scale',
    'camera',
    'custom',
  ]),
  sensorModel: z.string().min(1).max(255),
  readingUnit: z.enum([
    'celsius',
    'fahrenheit',
    'percent',
    'psi',
    'lux',
    'grams',
    'kg',
    'lbs',
    'meters',
    'none',
  ]),
  readingInterval: z.number().int().min(60).max(86400).optional().default(300),

  // Alert thresholds
  readingThresholdMin: z.number().optional(),
  readingThresholdMax: z.number().optional(),
  breachThresholdCount: z.number().int().min(1).max(100).optional().default(3),
  breachThresholdSeconds: z.number().int().min(30).max(86400).optional().default(300),
  alertsEnabled: z.boolean().optional().default(true),
  alertRecipients: z.array(z.string().email()).optional(),

  // Location metadata
  aisle: z.string().max(50).optional(),
  bay: z.string().max(50).optional(),
  zone: z.string().max(50).optional(),
  coordinates: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }).optional(),

  // Auth & connection
  certificateId: z.string().min(1),
  mqttTopic: z.string().min(1).regex(/^[a-zA-Z0-9_/+-]+$/, 'Invalid MQTT topic'),

  // Optional metadata
  integrationPartner: z.string().max(100).optional(),
  firmwareVersion: z.string().max(50).optional(),
  customMetadata: z.record(z.unknown()).optional(),
})

export const IoTDeviceUpdateSchema = IoTDeviceCreateSchema.partial()

export const IoTDeviceFilterSchema = z.object({
  status: z.enum(['active', 'offline', 'paused', 'error', 'decommissioned']).optional(),
  deviceType: z.string().optional(),
  warehouseId: z.string().optional(),
  zone: z.string().optional(),
  connectionStatus: z.enum(['online', 'offline', 'error']).optional(),
})

// --- Reading Schemas ---

export const IoTReadingCreateSchema = z.object({
  deviceId: z.string().min(1),
  value: z.number(),
  unit: z.string().min(1),
  timestamp: z.date().optional(), // defaults to now
  isAnomaly: z.boolean().optional().default(false),
  isInRange: z.boolean().optional().default(true),
  isOutOfRange: z.boolean().optional().default(false),
  sourceType: z.enum(['mqtt', 'api', 'batch_import']).optional().default('mqtt'),
  sourceId: z.string().optional(),
  breachStartedAt: z.date().optional(),
  breachDurationSeconds: z.number().optional(),
  breachCount: z.number().optional(),
  rawPayload: z.record(z.unknown()).optional(),
})

export const IoTReadingBatchCreateSchema = z.object({
  readings: z.array(IoTReadingCreateSchema).min(1).max(1000),
})

// --- Alert Thresholds Schemas ---

export const IoTAlertThresholdsUpdateSchema = z.object({
  readingThresholdMin: z.number().optional(),
  readingThresholdMax: z.number().optional(),
  breachThresholdCount: z.number().int().min(1).max(100),
  breachThresholdSeconds: z.number().int().min(30).max(86400),
  alertsEnabled: z.boolean(),
  alertRecipients: z.array(z.string().email()).optional(),
})

// --- Status Update Schemas ---

export const IoTDeviceStatusUpdateSchema = z.object({
  status: z.enum(['active', 'offline', 'paused', 'error', 'decommissioned']),
  connectionStatus: z.enum(['online', 'offline', 'error']).optional(),
  lastConnectedAt: z.date().optional(),
})

// --- Query Parameter Schemas ---

export const IoTReadingQuerySchema = z.object({
  deviceId: z.string(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(100),
  skip: z.coerce.number().int().min(0).default(0),
})

export const IoTDeviceMetricsQuerySchema = z.object({
  deviceId: z.string(),
  hoursBack: z.coerce.number().int().min(1).max(720).default(24),
})

// --- Breach Detection Schemas ---

export const IoTBreadthAlertSchema = z.object({
  deviceId: z.string(),
  value: z.number(),
  threshold: z.number(),
  direction: z.enum(['above', 'below']),
  duration: z.number().int().min(0),
  count: z.number().int().min(1),
})

// --- Certificate Management (future) ---

export const IoTCertificateUploadSchema = z.object({
  certificatePem: z.string().min(100),
  privateKeyPem: z.string().min(100),
  deviceId: z.string(),
})

// Types for TypeScript
export type IoTDeviceCreate = z.infer<typeof IoTDeviceCreateSchema>
export type IoTDeviceUpdate = z.infer<typeof IoTDeviceUpdateSchema>
export type IoTDeviceFilter = z.infer<typeof IoTDeviceFilterSchema>
export type IoTReadingCreate = z.infer<typeof IoTReadingCreateSchema>
export type IoTReadingBatchCreate = z.infer<typeof IoTReadingBatchCreateSchema>
export type IoTAlertThresholdsUpdate = z.infer<typeof IoTAlertThresholdsUpdateSchema>
export type IoTDeviceStatusUpdate = z.infer<typeof IoTDeviceStatusUpdateSchema>
export type IoTReadingQuery = z.infer<typeof IoTReadingQuerySchema>
export type IoTDeviceMetricsQuery = z.infer<typeof IoTDeviceMetricsQuerySchema>
export type IoTBreachAlert = z.infer<typeof IoTBreadthAlertSchema>
export type IoTCertificateUpload = z.infer<typeof IoTCertificateUploadSchema>
