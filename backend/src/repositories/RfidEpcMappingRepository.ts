import { BaseRepository } from './BaseRepository'
import type { IRfidEpcMapping } from '../models'
import { RfidEpcMapping } from '../models'

export class RfidEpcMappingRepository extends BaseRepository<IRfidEpcMapping> {
  constructor() {
    super(RfidEpcMapping)
  }

  async findByEpc(tenantId: string, epc: string) {
    return this.findOne(tenantId, {
      epc: epc.toUpperCase(),
      deletedAt: { $exists: false },
    })
  }

  async listByWarehouse(tenantId: string, warehouseId: string) {
    return this.find(tenantId, {
      warehouseId,
      deletedAt: { $exists: false },
    })
  }

  async listAll(tenantId: string) {
    return this.find(tenantId, { deletedAt: { $exists: false } }, { sort: { createdAt: -1 } })
  }

  async softDeleteByEpc(tenantId: string, epc: string) {
    const existing = await this.findByEpc(tenantId, epc)
    if (!existing) return null

    return this.updateById(tenantId, String(existing._id), {
      $set: { deletedAt: new Date() },
    })
  }
}

export const rfidEpcMappingRepository = new RfidEpcMappingRepository()
