import mongoose, { Document, Schema } from 'mongoose'

// Enterprise feature — Time Series collection for sensor readings (Section 11.2)
// ONE document per reading (can be 1000s per device per day)
// MongoDB Time Series collection for efficient storage and querying
// Documents expire after 90 days (retention policy)

export interface IIoTReading extends Document {
  tenantId: string              // partition key
  deviceId: string              // ref to IoTDevice.deviceId (NOT _id, use string deviceId)

  // Time Series metadata (required for MongoDB Time Series)
  timestamp: Date               // timeField — when reading was taken
  metadata?: {
    warehouseId?: string
    sensorModel?: string
    [key: string]: unknown
  }

  // Measured value
  value: number                 // the actual sensor reading
  unit: string                  // unit of measurement (celsius, percent, grams, etc)

  // Quality/status
  isAnomaly: boolean           // true if violates thresholds or is outlier
  isInRange: boolean           // true if within thresholdMin/Max
  isOutOfRange: boolean        // true if violates threshold (inverse of isInRange)

  // Breach tracking context (populated by breach detection worker)
  breachStartedAt?: Date       // when this breach period started
  breachDurationSeconds?: number // seconds into sustained breach
  breachCount?: number         // N consecutive out-of-range readings

  // Source metadata
  sourceType: string           // 'mqtt' | 'api' | 'batch_import'
  sourceId?: string            // correlation/trace ID for debugging
  rawPayload?: Record<string, unknown> // original MQTT message if needed for audit

  createdAt: Date              // auto-set by MongoDB
}

// Note: This schema is designed for MongoDB Time Series collections
// The actual creation must happen via db.createCollection() with timeseries config
// See: createIoTReadingsTimeSeries() utility in backend/src/utils/databases.ts
const IoTReadingSchema = new Schema<IIoTReading>(
  {
    tenantId: { type: String, required: true },
    deviceId: { type: String, required: true },

    // Time Series metadata
    timestamp: {
      type: Date,
      required: true,
      // Note: This becomes timeField when creating time series collection
    },
    metadata: {
      type: Schema.Types.Mixed,
      // Note: This becomes metaField when creating time series collection
    },

    // Measured value
    value: { type: Number, required: true },
    unit: { type: String, required: true, trim: true },

    // Quality/anomaly detection
    isAnomaly: { type: Boolean, required: true, default: false },
    isInRange: { type: Boolean, required: true, default: true },
    isOutOfRange: { type: Boolean, required: true, default: false },

    // Breach tracking
    breachStartedAt: { type: Date },
    breachDurationSeconds: { type: Number },
    breachCount: { type: Number },

    // Source metadata
    sourceType: {
      type: String,
      enum: ['mqtt', 'api', 'batch_import'],
      required: true,
      default: 'mqtt',
    },
    sourceId: { type: String, trim: true },
    rawPayload: { type: Schema.Types.Mixed },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: false }, // only createdAt, no updatedAt
    collection: 'iot_readings',
  },
)

// Indexes for Time Series queries
// Note: Time Series collections have limited index support
IoTReadingSchema.index({ tenantId: 1, deviceId: 1, timestamp: -1 }) // queries per device
IoTReadingSchema.index({ tenantId: 1, timestamp: -1 })               // all readings per tenant
IoTReadingSchema.index({ tenantId: 1, deviceId: 1, isOutOfRange: 1 }) // find anomalies
IoTReadingSchema.index({ tenantId: 1, breachStartedAt: 1 })          // active breaches

// TTL index — delete readings older than 90 days
IoTReadingSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 7776000 }, // 90 days = 90 * 24 * 60 * 60
)

export const IoTReading = mongoose.model<IIoTReading>('IoTReading', IoTReadingSchema)

// --- Time Series Collection Setup ---
/**
 * This function must be called during app initialization to ensure the Time Series collection exists.
 * MongoDB Time Series collections have special behavior:
 * - They can only be created via db.createCollection() with timeseries config
 * - Cannot be created via Mongoose model.collection.createIndex()
 * - Once created, documents must have: timestamp field (timeField), optional metadata (metaField)
 * - Cannot be sharded
 * - Cannot be converted to/from regular collections
 *
 * Usage in backend/src/server.ts (after Mongoose connects):
 *   await createIoTReadingsTimeSeries()
 *
 * Or in a migration script:
 *   const db = mongoose.connection.getClient().db('ims_v2')
 *   await createIoTReadingsTimeSeries(db)
 */
export async function createIoTReadingsTimeSeries(mongooseConnection?: typeof mongoose.connection) {
  try {
    const conn = mongooseConnection || mongoose.connection
    const db = conn.getClient().db(conn.name)

    // Check if collection already exists
    const collections = await db.listCollections({ name: 'iot_readings' }).toArray()
    if (collections.length > 0) {
      console.log('[IoT] iot_readings Time Series collection already exists')
      return
    }

    // Create Time Series collection
    await db.createCollection('iot_readings', {
      timeseries: {
        timeField: 'timestamp',       // field containing the timestamp
        metaField: 'metadata',        // field containing metadata (optional)
        granularity: 'seconds',       // data granularity (seconds, minutes, hours)
      },
      expireAfterSeconds: 7776000,    // TTL: 90 days
    })

    console.log('[IoT] Time Series collection iot_readings created successfully')

    // Create indexes
    const collection = db.collection('iot_readings')
    await collection.createIndex({ 'metadata.tenantId': 1, 'metadata.deviceId': 1, timestamp: -1 })
    await collection.createIndex({ 'metadata.tenantId': 1, timestamp: -1 })
    await collection.createIndex({
      'metadata.tenantId': 1,
      'metadata.deviceId': 1,
      isOutOfRange: 1,
    })

    console.log('[IoT] Indexes created on iot_readings')
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes('already exists')) {
      console.log('[IoT] iot_readings collection already exists (expected)')
    } else {
      console.error('[IoT] Error creating iot_readings Time Series collection:', error)
      throw error
    }
  }
}
