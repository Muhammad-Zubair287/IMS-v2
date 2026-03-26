import type { FilterQuery } from 'mongoose'
import { BaseRepository } from '@/repositories/BaseRepository'
import { CustomFieldSchemaModel } from '@/models/CustomFieldSchema'
import type { ICustomFieldSchema } from '@/models/CustomFieldSchema'
import type { CustomFieldEntityType } from './customField.types'

export class CustomFieldRepository extends BaseRepository<ICustomFieldSchema> {
  constructor() {
    super(CustomFieldSchemaModel)
  }

  async listByEntityType(
    tenantId: string,
    entityType: CustomFieldEntityType,
    includeInactive = false,
  ): Promise<ICustomFieldSchema[]> {
    const filter: FilterQuery<ICustomFieldSchema> = {
      entityType,
      ...(includeInactive ? {} : { isActive: true }),
    }

    return this.find(tenantId, filter, { sort: { order: 1, createdAt: 1 } })
  }

  async countByEntityType(tenantId: string, entityType: CustomFieldEntityType): Promise<number> {
    return this.count(tenantId, { entityType } as FilterQuery<ICustomFieldSchema>)
  }

  async findByKey(
    tenantId: string,
    entityType: CustomFieldEntityType,
    key: string,
  ): Promise<ICustomFieldSchema | null> {
    return this.findOne(tenantId, { entityType, key } as FilterQuery<ICustomFieldSchema>)
  }

  async reorder(
    tenantId: string,
    entityType: CustomFieldEntityType,
    ids: string[],
  ): Promise<void> {
    const bulkOps = ids.map((id, index) => ({
      updateOne: {
        filter: { _id: id, tenantId, entityType },
        update: { $set: { order: index } },
      },
    }))

    if (bulkOps.length > 0) {
      await CustomFieldSchemaModel.bulkWrite(bulkOps)
    }
  }

  async softDeleteById(tenantId: string, id: string): Promise<ICustomFieldSchema | null> {
    return this.updateById(tenantId, id, { $set: { isActive: false } })
  }

  async reactivateById(tenantId: string, id: string): Promise<ICustomFieldSchema | null> {
    return this.updateById(tenantId, id, { $set: { isActive: true } })
  }
}

export const customFieldRepository = new CustomFieldRepository()
