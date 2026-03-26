export const CUSTOM_FIELD_ENTITY_TYPES = [
  'product',
  'supplier',
  'warehouse',
  'user',
] as const

export const CUSTOM_FIELD_TYPES = [
  'text',
  'number',
  'boolean',
  'date',
  'select',
  'multi_select',
  'url',
  'email',
] as const

export type CustomFieldEntityType = (typeof CUSTOM_FIELD_ENTITY_TYPES)[number]
export type CustomFieldType = (typeof CUSTOM_FIELD_TYPES)[number]

export interface CustomFieldOption {
  label: string
  value: string
}

export interface CreateCustomFieldInput {
  entityType: CustomFieldEntityType
  key: string
  label: string
  type: CustomFieldType
  required?: boolean
  searchable?: boolean
  showInList?: boolean
  options?: CustomFieldOption[]
  order?: number
}

export interface UpdateCustomFieldInput {
  label?: string
  type?: CustomFieldType
  required?: boolean
  searchable?: boolean
  showInList?: boolean
  options?: CustomFieldOption[]
  isActive?: boolean
}

export interface ListCustomFieldsQuery {
  entityType: CustomFieldEntityType
  includeInactive?: boolean
}

export interface ReorderCustomFieldsInput {
  ids: string[]
}
