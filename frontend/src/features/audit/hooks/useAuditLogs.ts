import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { auditApi } from '../api/auditApi'
import type { CreateAuditExportPayload, ListAuditLogsParams } from '../types'

export function useAuditLogs(params?: ListAuditLogsParams) {
  return useQuery({
    queryKey: ['audit-logs', params],
    queryFn: () => auditApi.list(params),
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useAuditEntry(entryId?: string) {
  return useQuery({
    queryKey: ['audit-logs', 'detail', entryId],
    queryFn: () => auditApi.getById(entryId as string),
    enabled: Boolean(entryId),
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useAuditEntityHistory(entityType?: string, entityId?: string) {
  return useQuery({
    queryKey: ['audit-logs', 'entity', entityType, entityId],
    queryFn: () => auditApi.listByEntity(entityType as string, entityId as string),
    enabled: Boolean(entityType && entityId),
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useAuditUserHistory(userId?: string) {
  return useQuery({
    queryKey: ['audit-logs', 'user', userId],
    queryFn: () => auditApi.listByUser(userId as string),
    enabled: Boolean(userId),
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useAuditActions() {
  return useQuery({
    queryKey: ['audit-logs', 'actions'],
    queryFn: () => auditApi.listActions(),
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useCreateAuditExport() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateAuditExportPayload) => auditApi.createExportJob(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
    },
  })
}

export function useAuditExportJob(jobId?: string) {
  return useQuery({
    queryKey: ['audit-logs', 'export-job', jobId],
    queryFn: () => auditApi.getExportJob(jobId as string),
    enabled: Boolean(jobId),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'queued' || status === 'processing' ? 3_000 : false
    },
    staleTime: 0,
    retry: 1,
  })
}

export function useGdprEraseUser() {
  return useMutation({
    mutationFn: (userId: string) => auditApi.gdprEraseUser(userId),
  })
}

export function useGdprExportUser() {
  return useMutation({
    mutationFn: (userId: string) => auditApi.gdprExportUser(userId),
  })
}

export function useGdprFullExport() {
  return useMutation({
    mutationFn: () => auditApi.gdprFullExport(),
  })
}
