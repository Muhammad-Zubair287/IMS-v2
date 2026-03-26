import { getRedisClient } from '@/config/redis'

const FREEZE_KEY_PREFIX = 'stockTake:freeze'

export function buildStockTakeFreezeKey(tenantId: string, warehouseId: string): string {
  return `${FREEZE_KEY_PREFIX}:${tenantId}:${warehouseId}`
}

export async function setWarehouseFreeze(
  tenantId: string,
  warehouseId: string,
  stockTakeId: string,
): Promise<void> {
  try {
    const redis = getRedisClient()
    const key = buildStockTakeFreezeKey(tenantId, warehouseId)
    await redis.set(key, stockTakeId)
  } catch {
    // Redis may be unavailable in local development; fail open for non-critical environments.
  }
}

export async function clearWarehouseFreeze(tenantId: string, warehouseId: string): Promise<void> {
  try {
    const redis = getRedisClient()
    const key = buildStockTakeFreezeKey(tenantId, warehouseId)
    await redis.del(key)
  } catch {
    // Redis may be unavailable in local development; fail open for non-critical environments.
  }
}

export async function isWarehouseFrozen(tenantId: string, warehouseId: string): Promise<boolean> {
  try {
    const redis = getRedisClient()
    const key = buildStockTakeFreezeKey(tenantId, warehouseId)
    const freezeValue = await redis.get(key)
    return Boolean(freezeValue)
  } catch {
    // Redis may be unavailable in local development; assume unfrozen.
    return false
  }
}
