import type { CustomFieldSchemaItem, DynamicCustomFieldValues } from '../types'

export function getCustomFieldId(field: Pick<CustomFieldSchemaItem, 'id' | '_id'>): string {
  return field.id ?? field._id ?? ''
}

export function hasOptionList(type: CustomFieldSchemaItem['type']): boolean {
  return type === 'select' || type === 'multi_select'
}

export function parseOptionsRaw(optionsRaw: string): Array<{ label: string; value: string }> {
  return optionsRaw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [value, label] = line.split('|').map((part) => part.trim())
      return {
        value,
        label: label || value,
      }
    })
}

export function formatOptionsRaw(options?: Array<{ label: string; value: string }>): string {
  if (!options || options.length === 0) return ''
  return options
    .map((option) => (option.label === option.value ? option.value : `${option.value}|${option.label}`))
    .join('\n')
}

export function normalizeDynamicFieldValues(values: DynamicCustomFieldValues): DynamicCustomFieldValues {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => {
      if (value == null) return false
      if (typeof value === 'string') return value.trim().length > 0
      if (Array.isArray(value)) return value.length > 0
      return true
    }),
  )
}
