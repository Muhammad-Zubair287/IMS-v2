import type { CustomFieldSchemaItem } from '../types'

interface CustomFieldInputProps {
  field: CustomFieldSchemaItem
  value: unknown
  onChange: (nextValue: unknown) => void
  disabled?: boolean
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return ''
}

export function CustomFieldInput({ field, value, onChange, disabled }: CustomFieldInputProps) {
  const baseClass = 'input-field'

  if (field.type === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-body-md text-gray-700">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
          disabled={disabled}
          className="h-4 w-4"
        />
        Enabled
      </label>
    )
  }

  if (field.type === 'number') {
    return (
      <input
        type="number"
        value={asString(value)}
        onChange={(event) => onChange(event.target.value === '' ? '' : Number(event.target.value))}
        className={`${baseClass} tabular-nums`}
        disabled={disabled}
      />
    )
  }

  if (field.type === 'date') {
    return (
      <input
        type="date"
        value={asString(value)}
        onChange={(event) => onChange(event.target.value)}
        className={baseClass}
        disabled={disabled}
      />
    )
  }

  if (field.type === 'select') {
    return (
      <select
        value={asString(value)}
        onChange={(event) => onChange(event.target.value)}
        className={baseClass}
        disabled={disabled}
      >
        <option value="">Select...</option>
        {(field.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    )
  }

  if (field.type === 'multi_select') {
    const current = Array.isArray(value) ? value.map(String) : []
    return (
      <select
        multiple
        value={current}
        onChange={(event) => {
          const selected = Array.from(event.target.selectedOptions).map((item) => item.value)
          onChange(selected)
        }}
        className={`${baseClass} min-h-24`}
        disabled={disabled}
      >
        {(field.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    )
  }

  const textType = field.type === 'email' || field.type === 'url' ? field.type : 'text'

  return (
    <input
      type={textType}
      value={asString(value)}
      onChange={(event) => onChange(event.target.value)}
      className={baseClass}
      disabled={disabled}
      placeholder={field.label}
    />
  )
}
