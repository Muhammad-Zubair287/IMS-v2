import mongoose, { Document, Schema } from 'mongoose'

// Enterprise feature only (Section 13 — API Keys & Custom Integrations)
// Allows programmatic access to IMS platform via HTTP Bearer tokens
// Every API key has quota limits, scope restrictions, and audit trail

export const API_KEY_SCOPES = {
  // Read-only scopes
  INVENTORY_READ: 'inventory:read',           // GET /products, /warehouses, /stock
  TRANSACTIONS_READ: 'transactions:read',     // GET /transactions
  SUPPLIERS_READ: 'suppliers:read',           // GET /suppliers
  REPORTS_READ: 'reports:read',               // GET /reports, /analytics
  WEBHOOKS_READ: 'webhooks:read',             // GET /webhooks, /deliveries

  // Write/manage scopes
  INVENTORY_WRITE: 'inventory:write',         // POST/PUT /products, stock adjustments
  TRANSACTIONS_WRITE: 'transactions:write',   // POST /transactions
  WEBHOOKS_WRITE: 'webhooks:write',           // POST/PUT/DELETE /webhooks
  API_KEYS_MANAGE: 'api_keys:manage',         // POST /api-keys (self-service key rotation)
  INTEGRATIONS_MANAGE: 'integrations:manage', // Manage external integration connections
} as const

export const API_KEY_STATUSES = {
  ACTIVE: 'active',             // can be used for auth
  INACTIVE: 'inactive',         // user-disabled
  REVOKED: 'revoked',           // permanently disabled (cannot be re-enabled)
  EXPIRED: 'expired',           // past expiryDate, auto-disabled
} as const

export interface IApiKey extends Document {
  tenantId: string
  createdBy: string             // user ID of creator

  // Identity
  name: string                  // human-friendly (e.g. "Shopify Sync", "Third-party Analytics")
  description?: string
  keyHash: string               // SHA256(raw key), stored for verification
  status: string

  // Permissions
  scopes: string[]              // array of API_KEY_SCOPES (e.g. ['inventory:read', 'transactions:read'])
  restrictedIps?: string[]      // optional CIDR blocks allowed to use this key (e.g. '203.0.113.0/24')

  // Quotas (optional, required for non-admin keys)
  rateLimitPerMinute?: number   // requests per minute (default 60)
  rateLimitPerDay?: number      // requests per day (default 10,000)
  maxMonthlyRequests?: number   // cap per calendar month

  // Expiry & Rotation
  expiryDate?: Date             // key auto-revokes on this date (optional, default 2 years)
  lastUsedAt?: Date             // last successful auth attempt
  lastUsedIp?: string           // client IP from last request

  // Audit trail
  createdAt: Date
  updatedAt: Date
  deletedAt?: Date              // soft delete on revocation

  // Stats
  totalRequests: number         // cumulative requests made with this key
  failedAuthAttempts: number    // failed auth attempts
  lastFailedAttemptAt?: Date
}

const ApiKeySchema = new Schema<IApiKey>(
  {
    tenantId: { type: String, required: true },
    createdBy: { type: String, required: true }, // user ID

    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    keyHash: {
      type: String,
      required: true,
      unique: true,             // globally unique
    },
    status: {
      type: String,
      enum: Object.values(API_KEY_STATUSES),
      required: true,
      default: API_KEY_STATUSES.ACTIVE,
    },

    scopes: {
      type: [String],
      required: true,
      enum: Object.values(API_KEY_SCOPES),
      validate: {
        validator: (v: string[]) => v.length > 0,
        message: 'At least one scope must be specified',
      },
    },
    restrictedIps: { type: [String] }, // CIDR notation (e.g. '192.168.0.0/16', '203.0.113.5/32')

    rateLimitPerMinute: { type: Number, default: 60, min: 1, max: 1000 },
    rateLimitPerDay: { type: Number, default: 10000, min: 100, max: 1000000 },
    maxMonthlyRequests: { type: Number, min: 1000 },

    expiryDate: {
      type: Date,
      // Default to 2 years from now
      default: () => {
        const d = new Date()
        d.setFullYear(d.getFullYear() + 2)
        return d
      },
    },
    lastUsedAt: { type: Date },
    lastUsedIp: { type: String, trim: true },

    totalRequests: { type: Number, required: true, default: 0, min: 0 },
    failedAuthAttempts: { type: Number, required: true, default: 0, min: 0 },
    lastFailedAttemptAt: { type: Date },

    deletedAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'api_keys',
  },
)

// Compound indexes
ApiKeySchema.index({ tenantId: 1, status: 1 })                  // find active keys per tenant
ApiKeySchema.index({ tenantId: 1, createdBy: 1, status: 1 })    // find user's keys
ApiKeySchema.index({ keyHash: 1 })                              // lookup on auth
ApiKeySchema.index({ tenantId: 1, expiryDate: 1 })              // find expired keys (for cleanup job)
ApiKeySchema.index({ tenantId: 1, deletedAt: 1 })               // soft-deleted keys
ApiKeySchema.index({ tenantId: 1, createdAt: -1 })              // recent keys

// Text search indexes
ApiKeySchema.index({ tenantId: 1, name: 'text', description: 'text' }) // search by name/description

// TTL index — automatically delete soft-deleted keys after 90 days of deletion
ApiKeySchema.index({ deletedAt: 1 }, { expireAfterSeconds: 7776000, sparse: true })

export const ApiKey = mongoose.model<IApiKey>('ApiKey', ApiKeySchema)
