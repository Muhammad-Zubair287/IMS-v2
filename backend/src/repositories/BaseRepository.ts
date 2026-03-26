import type { Model, Document, FilterQuery, UpdateQuery, QueryOptions } from 'mongoose'

/**
 * Abstract base repository that auto-injects tenantId into every query.
 * ALL repositories MUST extend this class.
 * Direct Mongoose queries bypassing this class are a code review violation.
 */
export abstract class BaseRepository<T extends Document> {
  constructor(protected readonly model: Model<T>) {}

  protected scopeToTenant(tenantId: string, filter: FilterQuery<T> = {}): FilterQuery<T> {
    // Force tenantId last so no caller-provided filter can override tenancy boundaries.
    return { ...filter, tenantId } as FilterQuery<T>
  }

  async findById(tenantId: string, id: string, projection?: Record<string, 0 | 1>): Promise<T | null> {
    return this.model.findOne(this.scopeToTenant(tenantId, { _id: id } as FilterQuery<T>), projection ?? {}).lean() as Promise<T | null>
  }

  async findOne(tenantId: string, filter: FilterQuery<T>, projection?: Record<string, 0 | 1>): Promise<T | null> {
    return this.model.findOne(this.scopeToTenant(tenantId, filter), projection ?? {}).lean() as Promise<T | null>
  }

  async find(
    tenantId: string,
    filter: FilterQuery<T> = {},
    options: QueryOptions = {},
    projection?: Record<string, 0 | 1>,
  ): Promise<T[]> {
    return this.model
      .find(this.scopeToTenant(tenantId, filter), projection ?? {}, options)
      .lean() as Promise<T[]>
  }

  async count(tenantId: string, filter: FilterQuery<T> = {}): Promise<number> {
    return this.model.countDocuments(this.scopeToTenant(tenantId, filter))
  }

  async create(data: Partial<T> & { tenantId: string }): Promise<T> {
    const doc = new this.model(data)
    return doc.save() as Promise<T>
  }

  async updateById(
    tenantId: string,
    id: string,
    update: UpdateQuery<T>,
    options: QueryOptions = { new: true },
  ): Promise<T | null> {
    return this.model
      .findOneAndUpdate(this.scopeToTenant(tenantId, { _id: id } as FilterQuery<T>), update, options)
      .lean() as Promise<T | null>
  }

  async softDelete(tenantId: string, id: string): Promise<T | null> {
    return this.updateById(tenantId, id, { $set: { status: 'inactive', deletedAt: new Date() } } as UpdateQuery<T>)
  }

  async hardDelete(tenantId: string, id: string): Promise<boolean> {
    const result = await this.model.deleteOne(this.scopeToTenant(tenantId, { _id: id } as FilterQuery<T>))
    return result.deletedCount === 1
  }
}
