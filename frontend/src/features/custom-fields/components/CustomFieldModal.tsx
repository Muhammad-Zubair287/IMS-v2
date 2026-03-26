import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { CustomFieldEntityType, CustomFieldSchemaItem } from '../types'
import { customFieldSchema, type CustomFieldFormInput } from '../schema'
import { formatOptionsRaw, hasOptionList, parseOptionsRaw } from '../utils/customFieldValueMappers'

interface CustomFieldModalProps {
  entityType: CustomFieldEntityType
  initialValue?: CustomFieldSchemaItem | null
  isSubmitting?: boolean
  onClose: () => void
  onSubmit: (payload: {
    key: string
    label: string
    type: CustomFieldSchemaItem['type']
    required: boolean
    searchable: boolean
    showInList: boolean
    options?: Array<{ label: string; value: string }>
  }) => Promise<void>
}

export function CustomFieldModal({
  entityType,
  initialValue,
  isSubmitting,
  onClose,
  onSubmit,
}: CustomFieldModalProps) {
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<CustomFieldFormInput>({
    resolver: zodResolver(customFieldSchema),
    defaultValues: {
      key: initialValue?.key ?? '',
      label: initialValue?.label ?? '',
      type: initialValue?.type ?? 'text',
      required: initialValue?.required ?? false,
      searchable: initialValue?.searchable ?? false,
      showInList: initialValue?.showInList ?? false,
      optionsRaw: formatOptionsRaw(initialValue?.options),
    },
  })

  useEffect(() => {
    reset({
      key: initialValue?.key ?? '',
      label: initialValue?.label ?? '',
      type: initialValue?.type ?? 'text',
      required: initialValue?.required ?? false,
      searchable: initialValue?.searchable ?? false,
      showInList: initialValue?.showInList ?? false,
      optionsRaw: formatOptionsRaw(initialValue?.options),
    })
  }, [initialValue, reset])

  const selectedType = watch('type')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="w-full max-w-xl mx-4 bg-white rounded-card shadow-level-2" onClick={(event) => event.stopPropagation()}>
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-heading-sm font-semibold text-gray-900">
            {initialValue ? 'Edit' : 'Create'} Custom Field ({entityType})
          </h3>
        </div>

        <form
          className="px-6 py-5 space-y-4"
          onSubmit={handleSubmit(async (values) => {
            await onSubmit({
              key: values.key,
              label: values.label,
              type: values.type,
              required: values.required ?? false,
              searchable: values.searchable ?? false,
              showInList: values.showInList ?? false,
              ...(hasOptionList(values.type)
                ? { options: parseOptionsRaw(values.optionsRaw ?? '') }
                : {}),
            })
          })}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Key</label>
              <input {...register('key')} className="input-field" disabled={Boolean(initialValue)} placeholder="batch_code" />
              {errors.key ? <p className="mt-1 text-label-sm text-danger">{errors.key.message}</p> : null}
            </div>
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Label</label>
              <input {...register('label')} className="input-field" placeholder="Batch Code" />
              {errors.label ? <p className="mt-1 text-label-sm text-danger">{errors.label.message}</p> : null}
            </div>
          </div>

          <div>
            <label className="block text-label-md font-medium text-gray-700 mb-1">Type</label>
            <select {...register('type')} className="input-field" disabled={Boolean(initialValue)}>
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="boolean">Boolean</option>
              <option value="date">Date</option>
              <option value="select">Select</option>
              <option value="multi_select">Multi Select</option>
              <option value="url">URL</option>
              <option value="email">Email</option>
            </select>
          </div>

          {hasOptionList(selectedType) ? (
            <div>
              <label className="block text-label-md font-medium text-gray-700 mb-1">Options</label>
              <textarea
                {...register('optionsRaw')}
                className="input-field min-h-24"
                placeholder={'value|Label\nvalue2|Label 2'}
              />
              <p className="mt-1 text-label-sm text-gray-500">One option per line. Format: value|label</p>
            </div>
          ) : null}

          <div className="grid grid-cols-3 gap-3">
            <label className="flex items-center gap-2 text-body-md text-gray-700">
              <input type="checkbox" {...register('required')} className="h-4 w-4" /> Required
            </label>
            <label className="flex items-center gap-2 text-body-md text-gray-700">
              <input type="checkbox" {...register('searchable')} className="h-4 w-4" /> Searchable
            </label>
            <label className="flex items-center gap-2 text-body-md text-gray-700">
              <input type="checkbox" {...register('showInList')} className="h-4 w-4" /> Show In List
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700">
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(isSubmitting)}
              className="h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover disabled:opacity-60"
            >
              {initialValue ? 'Save Changes' : 'Create Field'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
