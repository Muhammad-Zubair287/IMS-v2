export type CustomFieldEntityType = 'product' | 'supplier' | 'warehouse' | 'user'

export type CustomFieldType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'date'
  | 'select'
  | 'multi_select'
  | 'url'
  | 'email'

export interface CustomFieldOption {
  label: string
  value: string
}

export interface CustomFieldSchemaItem {
  id?: string
  _id?: string
  tenantId: string
  entityType: CustomFieldEntityType
  key: string
  label: string
  type: CustomFieldType
  required: boolean
  searchable: boolean
  showInList: boolean
  options?: CustomFieldOption[]
  order: number
  isActive: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface ListCustomFieldsParams {
  entityType: CustomFieldEntityType
  includeInactive?: boolean
}

export interface CreateCustomFieldPayload {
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

export interface UpdateCustomFieldPayload {
  label?: string
  type?: CustomFieldType
  required?: boolean
  searchable?: boolean
  showInList?: boolean
  options?: CustomFieldOption[]
  isActive?: boolean
}

export interface ReorderCustomFieldsPayload {
  ids: string[]
}

export type DynamicCustomFieldValues = Record<string, unknown>
