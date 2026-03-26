import { useMemo, useState } from 'react'
import {
  useCreateCustomField,
  useCustomFields,
  useDeleteCustomField,
  useReactivateCustomField,
  useReorderCustomFields,
  useUpdateCustomField,
} from '../hooks/useCustomFields'
import type { CustomFieldEntityType, CustomFieldSchemaItem } from '../types'
import { getCustomFieldId } from '../utils/customFieldValueMappers'
import { CustomFieldModal } from './CustomFieldModal'

const ENTITY_TYPES: CustomFieldEntityType[] = ['product', 'supplier', 'warehouse', 'user']

export function CustomFieldManager() {
  const [entityType, setEntityType] = useState<CustomFieldEntityType>('product')
  const [editingField, setEditingField] = useState<CustomFieldSchemaItem | null>(null)
  const [creating, setCreating] = useState(false)
  const [showInactive, setShowInactive] = useState(false)

  const { data, isLoading, isError, refetch } = useCustomFields({ entityType, includeInactive: showInactive })
  const createMutation = useCreateCustomField()
  const updateMutation = useUpdateCustomField(entityType)
  const deleteMutation = useDeleteCustomField(entityType)
  const reactivateMutation = useReactivateCustomField(entityType)
  const reorderMutation = useReorderCustomFields(entityType)

  const fields = useMemo(
    () => [...(data ?? [])].sort((a, b) => a.order - b.order),
    [data],
  )

  async function move(fieldId: string, direction: 'up' | 'down') {
    const ids = fields.map((field) => getCustomFieldId(field)).filter(Boolean)
    const index = ids.findIndex((id) => id === fieldId)
    if (index < 0) return

    const target = direction === 'up' ? index - 1 : index + 1
    if (target < 0 || target >= ids.length) return

    const next = [...ids]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)

    await reorderMutation.mutateAsync({ id: fieldId, payload: { ids: next } })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {ENTITY_TYPES.map((entity) => (
            <button
              key={entity}
              type="button"
              onClick={() => setEntityType(entity)}
              className={[
                'h-9 px-3 rounded-btn border text-label-md capitalize transition-colors',
                entityType === entity ? 'bg-accent text-white border-accent' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50',
              ].join(' ')}
            >
              {entity}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-label-md text-gray-600">
            <input type="checkbox" checked={showInactive} onChange={(event) => setShowInactive(event.target.checked)} className="h-4 w-4" />
            Include inactive
          </label>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover"
          >
            Add Field
          </button>
        </div>
      </div>

      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        {isLoading ? <p className="px-4 py-10 text-body-md text-gray-500">Loading fields...</p> : null}
        {isError ? (
          <div className="px-4 py-10">
            <p className="text-body-md text-danger">Failed to load custom fields.</p>
            <button type="button" onClick={() => void refetch()} className="mt-2 h-8 px-3 rounded-btn border border-gray-300 text-label-md text-gray-700">
              Retry
            </button>
          </div>
        ) : null}

        {!isLoading && !isError && fields.length === 0 ? (
          <p className="px-4 py-10 text-body-md text-gray-500">No custom fields configured for {entityType}.</p>
        ) : null}

        {!isLoading && !isError && fields.length > 0 ? (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Order</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Key</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Label</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Type</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Flags</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Status</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {fields.map((field) => {
                const fieldId = getCustomFieldId(field)
                return (
                  <tr key={fieldId || field.key}>
                    <td className="px-4 py-3 text-body-sm tabular-nums text-gray-600">{field.order}</td>
                    <td className="px-4 py-3 text-body-sm font-mono text-gray-700">{field.key}</td>
                    <td className="px-4 py-3 text-body-sm text-gray-900">{field.label}</td>
                    <td className="px-4 py-3 text-body-sm text-gray-700">{field.type}</td>
                    <td className="px-4 py-3 text-body-sm text-gray-600">
                      {[field.required ? 'required' : null, field.searchable ? 'searchable' : null, field.showInList ? 'list' : null]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-body-sm">
                      <span className={field.isActive ? 'text-success' : 'text-gray-500'}>{field.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => void move(fieldId, 'up')}
                          className="h-7 px-2 rounded-btn border border-gray-300 text-label-sm text-gray-700"
                          disabled={!fieldId || reorderMutation.isPending}
                        >
                          Up
                        </button>
                        <button
                          type="button"
                          onClick={() => void move(fieldId, 'down')}
                          className="h-7 px-2 rounded-btn border border-gray-300 text-label-sm text-gray-700"
                          disabled={!fieldId || reorderMutation.isPending}
                        >
                          Down
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingField(field)}
                          className="h-7 px-2 rounded-btn border border-gray-300 text-label-sm text-gray-700"
                        >
                          Edit
                        </button>
                        {field.isActive ? (
                          <button
                            type="button"
                            onClick={() => void deleteMutation.mutateAsync(fieldId)}
                            className="h-7 px-2 rounded-btn border border-danger/30 text-label-sm text-danger"
                            disabled={!fieldId || deleteMutation.isPending}
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void reactivateMutation.mutateAsync(fieldId)}
                            className="h-7 px-2 rounded-btn border border-success/30 text-label-sm text-success"
                            disabled={!fieldId || reactivateMutation.isPending}
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : null}
      </div>

      {creating ? (
        <CustomFieldModal
          entityType={entityType}
          isSubmitting={createMutation.isPending}
          onClose={() => setCreating(false)}
          onSubmit={async (payload) => {
            await createMutation.mutateAsync({ entityType, ...payload })
            setCreating(false)
          }}
        />
      ) : null}

      {editingField ? (
        <CustomFieldModal
          entityType={entityType}
          initialValue={editingField}
          isSubmitting={updateMutation.isPending}
          onClose={() => setEditingField(null)}
          onSubmit={async (payload) => {
            const id = getCustomFieldId(editingField)
            if (!id) return
            await updateMutation.mutateAsync({ id, payload })
            setEditingField(null)
          }}
        />
      ) : null}
    </div>
  )
}
