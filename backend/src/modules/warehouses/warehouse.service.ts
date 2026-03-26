import mongoose from 'mongoose'
import { WarehouseRepository } from './warehouse.repository'
import { NotFoundError } from '@/utils/errors'
import { Product } from '@/models'
import { webhookService } from '@/modules/webhooks/webhook.service'
import type { IWarehouse } from '@/models/Warehouse'
import type { WarehouseResponse } from './warehouse.types'
import type { CreateWarehouseInput, UpdateWarehouseInput, ListWarehousesInput } from './warehouse.schema'

const repo = new WarehouseRepository()

interface WarehouseStockStats {
  warehouseId: string
  totalSKUs: number
  totalValueCents: number
  totalUnits: number
}

async function getStockStats(tenantId: string, warehouseIds: string[]): Promise<Map<string, WarehouseStockStats>> {
  if (warehouseIds.length === 0) return new Map()

  // Single aggregation: unwind warehouseStock, filter to our tenant + warehouseIds, group by warehouseId
  const results = await (Product as mongoose.Model<any>).aggregate([
    { $match: { tenantId, deletedAt: null } },
    { $unwind: '$warehouseStock' },
    { $match: { 'warehouseStock.warehouseId': { $in: warehouseIds } } },
    {
      $group: {
        _id: '$warehouseStock.warehouseId',
        totalSKUs: { $sum: 1 },
        totalValueCents: {
          $sum: { $multiply: ['$warehouseStock.quantity', '$costPrice'] },
        },
        totalUnits: { $sum: '$warehouseStock.quantity' },
      },
    },
  ])

  const map = new Map<string, WarehouseStockStats>()
  for (const r of results) {
    map.set(r._id, {
      warehouseId: r._id,
      totalSKUs: r.totalSKUs,
      totalValueCents: r.totalValueCents,
      totalUnits: r.totalUnits,
    })
  }
  return map
}

function toWarehouseResponse(
  warehouse: IWarehouse,
  stats: WarehouseStockStats | undefined,
): WarehouseResponse {
  const totalUnits = stats?.totalUnits ?? 0
  const capacityUnits = warehouse.capacityUnits ?? 0
  const capacityUsed = capacityUnits > 0 ? Math.min(100, Math.round((totalUnits / capacityUnits) * 100)) : 0

  return {
    id: String(warehouse._id),
    tenantId: warehouse.tenantId,
    name: warehouse.name,
    code: warehouse.code,
    status: warehouse.status,
    warehouseType: warehouse.warehouseType ?? 'owned',
    location: [warehouse.address?.city, warehouse.address?.country].filter(Boolean).join(', '),
    address: warehouse.address,
    capacityUnits: warehouse.capacityUnits,
    capacityUsed,
    totalSKUs: stats?.totalSKUs ?? 0,
    totalValueCents: stats?.totalValueCents ?? 0,
    zones: warehouse.zones ?? [],
    managerId: warehouse.managerId,
    isDefault: warehouse.isDefault,
    iotEnabled: warehouse.iotEnabled,
    createdBy: warehouse.createdBy,
    createdAt: warehouse.createdAt.toISOString(),
    updatedAt: warehouse.updatedAt.toISOString(),
  }
}

export const warehouseService = {
  async list(
    tenantId: string,
    query: ListWarehousesInput,
  ): Promise<{ warehouses: WarehouseResponse[]; nextCursor: string | undefined; total: number }> {
    const { warehouses, nextCursor, total } = await repo.listWithCursor(tenantId, query)
    const warehouseIds = warehouses.map((w) => String(w._id))
    const statsMap = await getStockStats(tenantId, warehouseIds)

    return {
      warehouses: warehouses.map((w) => toWarehouseResponse(w, statsMap.get(String(w._id)))),
      nextCursor,
      total,
    }
  },

  async listSimple(tenantId: string): Promise<Pick<WarehouseResponse, 'id' | 'name' | 'code'>[]> {
    const warehouses = await repo.findAll(tenantId)
    return warehouses.map((w) => ({ id: String(w._id), name: w.name, code: w.code }))
  },

  async getById(tenantId: string, warehouseId: string): Promise<WarehouseResponse> {
    const warehouse = await repo.findById(tenantId, warehouseId)
    if (!warehouse) throw new NotFoundError('Warehouse')
    const statsMap = await getStockStats(tenantId, [warehouseId])
    return toWarehouseResponse(warehouse, statsMap.get(warehouseId))
  },

  async create(tenantId: string, userId: string, body: CreateWarehouseInput): Promise<WarehouseResponse> {
    const existing = await repo.findByCode(tenantId, body.code)
    if (existing) {
      const err = new Error('A warehouse with this code already exists') as Error & { statusCode: number; code: string }
      err.statusCode = 409
      err.code = 'DUPLICATE_ENTITY'
      throw err
    }

    const warehouse = await repo.create({
      tenantId,
      name: body.name,
      code: body.code.toUpperCase(),
      warehouseType: body.warehouseType ?? 'owned',
      status: 'active',
      address: body.address,
      capacityUnits: body.capacityUnits,
      managerId: body.managerId,
      isDefault: body.isDefault ?? false,
      iotEnabled: false,
      zones: [],
      createdBy: userId,
    })

    void webhookService.emitWebhookEvent(tenantId, 'warehouse.created', {
      id: String(warehouse._id),
      name: warehouse.name,
      code: warehouse.code,
      status: warehouse.status,
    })

    return toWarehouseResponse(warehouse, undefined)
  },

  async update(
    tenantId: string,
    userId: string,
    warehouseId: string,
    body: UpdateWarehouseInput,
  ): Promise<WarehouseResponse> {
    const warehouse = await repo.updateById(tenantId, warehouseId, {
      $set: { ...body, updatedBy: userId },
    })
    if (!warehouse) throw new NotFoundError('Warehouse')
    void webhookService.emitWebhookEvent(tenantId, 'warehouse.updated', {
      id: String(warehouse._id),
      name: warehouse.name,
      code: warehouse.code,
      status: warehouse.status,
    })
    const statsMap = await getStockStats(tenantId, [warehouseId])
    return toWarehouseResponse(warehouse, statsMap.get(warehouseId))
  },
}
