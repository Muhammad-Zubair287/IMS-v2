import { useMemo } from 'react'
import { useCustomFields } from '../hooks/useCustomFields'
import type { CustomFieldEntityType, DynamicCustomFieldValues } from '../types'
import { CustomFieldInput } from './CustomFieldInput'

interface DynamicCustomFieldsSectionProps {
  entityType: CustomFieldEntityType
  values: DynamicCustomFieldValues
  onChange: (nextValues: DynamicCustomFieldValues) => void
  disabled?: boolean
}

export function DynamicCustomFieldsSection({
  entityType,
  values,
  onChange,
  disabled,
}: DynamicCustomFieldsSectionProps) {
  const { data, isLoading, isError } = useCustomFields({ entityType, includeInactive: false })

  const fields = useMemo(
    () => (data ?? []).filter((field) => field.isActive).sort((a, b) => a.order - b.order),
    [data],
  )

  if (isLoading) {
    return (
      <div className="rounded-card border border-gray-200 p-4 bg-white">
        <p className="text-body-md text-gray-500">Loading custom fields...</p>
      </div>
    )
  }

  if (isError || fields.length === 0) {
    return null
  }

  return (
    <div className="rounded-card border border-gray-200 p-4 bg-white space-y-4">
      <div>
        <h3 className="text-heading-sm font-semibold text-gray-900">Custom Fields</h3>
        <p className="text-body-sm text-gray-500">Additional attributes configured for this entity type.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((field) => {
          const currentValue = values[field.key]
          return (
            <div key={field.id ?? field._id ?? field.key}>
              <label className="block text-label-md font-medium text-gray-700 mb-1">
                {field.label}
                {field.required ? <span className="text-danger"> *</span> : null}
              </label>
              <CustomFieldInput
                field={field}
                value={currentValue}
                onChange={(nextValue) => onChange({ ...values, [field.key]: nextValue })}
                disabled={disabled}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
