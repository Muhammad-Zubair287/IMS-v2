import mongoose, { Document, Schema } from 'mongoose'

// Enterprise feature only (Section 11 — IoT & RFID Integration)
// Represents a single physical IoT device (sensor, RFID reader, temperature probe, etc)
// Devices connect via AWS IoT Core → MQTT → SQS → Bull worker

export const IOT_DEVICE_STATUSES = {
  ACTIVE: 'active',           // device is online and receiving readings
  OFFLINE: 'offline',         // device disconnected (may auto-reconnect)
  PAUSED: 'paused',           // user-suspended for troubleshooting
  ERROR: 'error',             // certificate expired, auth failed, or malformed readings
  DECOMMISSIONED: 'decommissioned', // retired device
} as const

export const IOT_DEVICE_TYPES = {
  TEMPERATURE: 'temperature',       // temp/humidity sensor
  HUMIDITY: 'humidity',
  PRESSURE: 'pressure',
  LIGHT: 'light',
  MOTION: 'motion',
  RFID: 'rfid',                     // RFID reader
  BARCODE: 'barcode',               // barcode scanner
  SCALE: 'scale',                   // weight/load sensor
  CAMERA: 'camera',                 // security/inventory camera
  CUSTOM: 'custom',                 // any custom sensor via HTTP/MQTT
} as const

export const IOT_READING_UNITS = {
  CELSIUS: 'celsius',
  FAHRENHEIT: 'fahrenheit',
  PERCENTAGE: 'percent',
  PSI: 'psi',
  LUX: 'lux',
  GRAMS: 'grams',
  KILOGRAMS: 'kg',
  POUNDS: 'lbs',
  METERS: 'meters',
  NONE: 'none',
} as const

export interface IIoTDevice extends Document {
  tenantId: string
  warehouseId: string           // location of device

  // Identity
  deviceId: string              // globally unique across all tenants (MQTT client ID)
  name: string                  // human-friendly name (e.g. "Freezer A-7", "RFID Gate 3")
  description?: string
  deviceType: string            // temperature, humidity, rfid, barcode, etc
  status: string

  // Physical location metadata
  coordinates?: {
    latitude: number
    longitude: number
  }
  aisle?: string                // warehouse section
  bay?: string                  // specific location within aisle
  zone?: string                 // logical grouping

  // Sensor configuration
  sensorModel: string           // hardware model (e.g. "DHT22", "AS2000A")
  readingUnit: string           // unit of measurement (celsius, percent, grams, etc)
  readingInterval: number       // seconds between readings (default 300 = 5 min)
  readingThresholdMin?: number  // alert if reading < this
  readingThresholdMax?: number  // alert if reading > this

  // Auth & Connection
  certificateId: string         // AWS IoT Core certificate ARN for MQTT
  mqttTopic: string             // subscribed topic (e.g. "warehouse/floor-2/device-45/data")
  lastConnectedAt?: Date        // last successful MQTT connection
  lastDisconnectedAt?: Date
  connectionStatus: string      // online, offline, error

  // Alert configuration (Section 11.3 — Sustained Breach Detection)
  breachThresholdCount: number  // read X out-of-range before alert (default 3)
  breachThresholdSeconds: number // sustained for X seconds (default 300 = 5 min)
  alertsEnabled: boolean        // listening for thresholds (true = active monitoring)
  alertRecipients?: string[]    // email addresses to notify on breach

  // Reading statistics
  totalReadings: number         // cumulative count
  lastReadingAt?: Date          // most recent reading timestamp
  lastReadingValue?: number
  averageReadingValue?: number  // moving average over last 7 days

  // Metadata
  integrationPartner?: string   // vendor name (ThermoPro, NewLand, etc)
  firmwareVersion?: string
  customMetadata?: Record<string, unknown> // application-specific fields

  deletedAt?: Date              // soft delete
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

const IoTDeviceSchema = new Schema<IIoTDevice>(
  {
    tenantId: { type: String, required: true },
    warehouseId: { type: String, required: true },

    deviceId: {
      type: String,
      required: true,
      unique: true,             // globally unique (enforced across all tenants via index)
      trim: true,
      lowercase: true,
      match: /^[a-z0-9_-]+$/,   // alphanumeric, dash, underscore only
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    deviceType: {
      type: String,
      enum: Object.values(IOT_DEVICE_TYPES),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(IOT_DEVICE_STATUSES),
      required: true,
      default: IOT_DEVICE_STATUSES.OFFLINE,
    },

    coordinates: {
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 },
    },
    aisle: { type: String, trim: true },
    bay: { type: String, trim: true },
    zone: { type: String, trim: true },

    sensorModel: { type: String, required: true, trim: true },
    readingUnit: {
      type: String,
      enum: Object.values(IOT_READING_UNITS),
      required: true,
      default: IOT_READING_UNITS.NONE,
    },
    readingInterval: { type: Number, required: true, default: 300, min: 60, max: 86400 }, // 1min to 1day
    readingThresholdMin: { type: Number },
    readingThresholdMax: { type: Number },

    certificateId: { type: String, required: true, trim: true }, // AWS IoT cert ARN
    mqttTopic: { type: String, required: true, trim: true },
    lastConnectedAt: { type: Date },
    lastDisconnectedAt: { type: Date },
    connectionStatus: {
      type: String,
      enum: ['online', 'offline', 'error'],
      required: true,
      default: 'offline',
    },

    breachThresholdCount: { type: Number, required: true, default: 3, min: 1, max: 100 },
    breachThresholdSeconds: { type: Number, required: true, default: 300, min: 30, max: 86400 },
    alertsEnabled: { type: Boolean, required: true, default: true },
    alertRecipients: { type: [String] }, // email addresses

    totalReadings: { type: Number, required: true, default: 0, min: 0 },
    lastReadingAt: { type: Date },
    lastReadingValue: { type: Number },
    averageReadingValue: { type: Number },

    integrationPartner: { type: String, trim: true },
    firmwareVersion: { type: String, trim: true },
    customMetadata: { type: Schema.Types.Mixed },

    deletedAt: { type: Date },
    createdBy: { type: String, required: true },
  },
  {
    timestamps: true,
    collection: 'iot_devices',
  },
)

// Compound indexes for multi-tenant, efficient queries
IoTDeviceSchema.index({ tenantId: 1, warehouseId: 1 })        // devices per warehouse
IoTDeviceSchema.index({ tenantId: 1, deviceId: 1 })           // unique check
IoTDeviceSchema.index({ tenantId: 1, status: 1 })             // active/offline devices
IoTDeviceSchema.index({ tenantId: 1, deviceType: 1 })         // devices by type
IoTDeviceSchema.index({ tenantId: 1, deletedAt: 1 })          // soft-deleted devices
IoTDeviceSchema.index({
  tenantId: 1,
  alertsEnabled: 1,
  status: 1,
})                                                               // devices that need alert monitoring
IoTDeviceSchema.index(
  { tenantId: 1, lastReadingAt: -1 },
  { name: 'iot_devices_tenant_recent_readings' },
)                                                               // recent activity
IoTDeviceSchema.index(
  { tenantId: 1, warehouseId: 1, deletedAt: 1 },
  { name: 'iot_devices_warehouse_active' },
)

export const IoTDevice = mongoose.model<IIoTDevice>('IoTDevice', IoTDeviceSchema)
