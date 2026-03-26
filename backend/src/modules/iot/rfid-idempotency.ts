import crypto from 'crypto'

export interface RfidIdempotencyInput {
  tenantId: string
  warehouseId: string
  epc: string
  scanTimestamp: string | Date
}

/**
 * Produces a deterministic key per tenant/warehouse/EPC/second to safely dedupe scan writes.
 */
export function generateRfidIdempotencyKey(input: RfidIdempotencyInput): string {
  const timestamp = new Date(input.scanTimestamp)
  const secondBucket = Math.floor(timestamp.getTime() / 1000)

  const payload = [
    input.tenantId.trim().toLowerCase(),
    input.warehouseId.trim().toLowerCase(),
    input.epc.trim().toUpperCase(),
    secondBucket.toString(),
  ].join(':')

  return crypto.createHash('sha256').update(payload).digest('hex')
}
