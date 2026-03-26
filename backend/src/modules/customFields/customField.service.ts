import { AppError, ValidationError } from '@/utils/errors'
import type { Feature } from '@/constants'
import { FEATURES } from '@/constants'
import { assertFeatureEnabled } from '@/utils/featureAccess'
import { customFieldSearchQueue } from '@/queues'
import { customFieldRepository } from './customField.repository'
import type {
  CreateCustomFieldInput,
  CustomFieldType,
  ListCustomFieldsQuery,
  ReorderCustomFieldsInput,
  UpdateCustomFieldInput,
} from './customField.types'

const MAX_FIELDS_PER_ENTITY_TYPE = 50
const OPTION_BASED_TYPES: CustomFieldType[] = ['select', 'multi_select']

type RequesterContext = {
  features: Partial<Record<Feature, boolean>>
  tier: string
}

async function queueSearchMappingUpdate(
  tenantId: string,
  entityType: string,
  fieldKey: string,
  searchable: boolean,
): Promise<void> {
  if (!customFieldSearchQueue) return

  try {
    await customFieldSearchQueue.add({
      tenantId,
      entityType,
      fieldKey,
      searchable,
    })
  } catch {
    // best-effort queue dispatch
  }
}

function validateFieldOptions(type: CustomFieldType, options?: Array<{ label: string; value: string }>): void {
  if (OPTION_BASED_TYPES.includes(type) && (!options || options.length === 0)) {
    throw new ValidationError('Options are required for select and multi_select fields')
  }

  if (!OPTION_BASED_TYPES.includes(type) && options && options.length > 0) {
    throw new ValidationError('Options are only allowed for select and multi_select fields')
  }
}

export const customFieldService = {
  async listCustomFields(
    tenantId: string,
    query: ListCustomFieldsQuery,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_FIELDS, requester.tier)

    return customFieldRepository.listByEntityType(
      tenantId,
      query.entityType,
      query.includeInactive ?? false,
    )
  },

  async createCustomField(
    tenantId: string,
    input: CreateCustomFieldInput,
    createdBy: string,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_FIELDS, requester.tier)

    const totalForEntity = await customFieldRepository.countByEntityType(tenantId, input.entityType)
    if (totalForEntity >= MAX_FIELDS_PER_ENTITY_TYPE) {
      throw new AppError(
        409,
        'LIMIT_EXCEEDED',
        `Maximum ${MAX_FIELDS_PER_ENTITY_TYPE} custom fields allowed per entity type`,
      )
    }

    const existing = await customFieldRepository.findByKey(tenantId, input.entityType, input.key)
    if (existing) {
      throw new AppError(409, 'DUPLICATE_ENTITY', 'Custom field key already exists for this entity type')
    }

    validateFieldOptions(input.type, input.options)

    const order = input.order ?? totalForEntity

    const created = await customFieldRepository.create({
      tenantId,
      entityType: input.entityType,
      key: input.key,
      label: input.label,
      type: input.type,
      required: input.required ?? false,
      searchable: input.searchable ?? false,
      showInList: input.showInList ?? false,
      options: input.options,
      order,
      isActive: true,
      createdBy,
    } as any)

    if (created.searchable) {
      await queueSearchMappingUpdate(tenantId, created.entityType, created.key, true)
    }

    return created
  },

  async getCustomField(tenantId: string, id: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_FIELDS, requester.tier)
    return customFieldRepository.findById(tenantId, id)
  },

  async updateCustomField(
    tenantId: string,
    id: string,
    input: UpdateCustomFieldInput,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_FIELDS, requester.tier)

    const existing = await customFieldRepository.findById(tenantId, id)
    if (!existing) return null

    const effectiveType = input.type ?? existing.type
    validateFieldOptions(effectiveType, input.options)

    const updated = await customFieldRepository.updateById(tenantId, id, { $set: input as Record<string, unknown> })

    if (updated && input.searchable !== undefined) {
      await queueSearchMappingUpdate(tenantId, updated.entityType, updated.key, updated.searchable)
    }

    return updated
  },

  async deleteCustomField(tenantId: string, id: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_FIELDS, requester.tier)
    return customFieldRepository.softDeleteById(tenantId, id)
  },

  async reactivateCustomField(tenantId: string, id: string, requester: RequesterContext) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_FIELDS, requester.tier)
    return customFieldRepository.reactivateById(tenantId, id)
  },

  async reorderCustomFields(
    tenantId: string,
    entityType: CreateCustomFieldInput['entityType'],
    input: ReorderCustomFieldsInput,
    requester: RequesterContext,
  ) {
    assertFeatureEnabled(requester.features, FEATURES.CUSTOM_FIELDS, requester.tier)

    const fields = await customFieldRepository.listByEntityType(tenantId, entityType, true)
    const existingIds = new Set(fields.map((field) => String(field._id)))

    for (const id of input.ids) {
      if (!existingIds.has(id)) {
        throw new ValidationError('Reorder contains a custom field that does not belong to this tenant/entity type')
      }
    }

    await customFieldRepository.reorder(tenantId, entityType, input.ids)
  },
}
