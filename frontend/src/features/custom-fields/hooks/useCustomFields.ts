import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { customFieldApi } from '../api/customFieldApi'
import type {
  CreateCustomFieldPayload,
  CustomFieldEntityType,
  ListCustomFieldsParams,
  ReorderCustomFieldsPayload,
  UpdateCustomFieldPayload,
} from '../types'

const CUSTOM_FIELDS_QUERY_KEY = 'custom-fields'

export function useCustomFields(params: ListCustomFieldsParams, enabled = true) {
  return useQuery({
    queryKey: [CUSTOM_FIELDS_QUERY_KEY, params],
    queryFn: () => customFieldApi.list(params),
    enabled,
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

function invalidateByEntityType(qc: ReturnType<typeof useQueryClient>, entityType: CustomFieldEntityType) {
  qc.invalidateQueries({
    predicate: (query) =>
      query.queryKey[0] === CUSTOM_FIELDS_QUERY_KEY
      && typeof query.queryKey[1] === 'object'
      && query.queryKey[1] != null
      && 'entityType' in (query.queryKey[1] as Record<string, unknown>)
      && (query.queryKey[1] as { entityType?: string }).entityType === entityType,
  })
}

export function useCreateCustomField() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCustomFieldPayload) => customFieldApi.create(payload),
    onSuccess: (_data, payload) => {
      invalidateByEntityType(qc, payload.entityType)
    },
  })
}

export function useUpdateCustomField(entityType: CustomFieldEntityType) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCustomFieldPayload }) => customFieldApi.update(id, payload),
    onSuccess: () => {
      invalidateByEntityType(qc, entityType)
    },
  })
}

export function useDeleteCustomField(entityType: CustomFieldEntityType) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => customFieldApi.remove(id),
    onSuccess: () => {
      invalidateByEntityType(qc, entityType)
    },
  })
}

export function useReactivateCustomField(entityType: CustomFieldEntityType) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => customFieldApi.reactivate(id),
    onSuccess: () => {
      invalidateByEntityType(qc, entityType)
    },
  })
}

export function useReorderCustomFields(entityType: CustomFieldEntityType) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReorderCustomFieldsPayload }) =>
      customFieldApi.reorder(id, { entityType, includeInactive: true }, payload),
    onSuccess: () => {
      invalidateByEntityType(qc, entityType)
    },
  })
}
