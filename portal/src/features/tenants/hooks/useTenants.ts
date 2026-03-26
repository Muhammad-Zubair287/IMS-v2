import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tenantsApi } from '../api/tenantsApi'
import type { CreateTenantInput } from '../api/tenantsApi'

export function useTenantList(params: {
  status?: string
  tier?: string
  search?: string
  cursor?: string
}) {
  return useQuery({
    queryKey: ['platform', 'tenants', params],
    queryFn: () => tenantsApi.listTenants(params),
  })
}

export function useTenantSearch(params: { q: string; limit?: number }) {
  const query = params.q.trim()

  return useQuery({
    queryKey: ['platform', 'tenants', 'search', query, params.limit],
    queryFn: () => tenantsApi.searchTenants({ q: query, limit: params.limit }),
    enabled: query.length >= 2,
  })
}

export function useTenantDetail(tenantId: string) {
  return useQuery({
    queryKey: ['platform', 'tenant', tenantId],
    queryFn: () => tenantsApi.getTenant(tenantId),
    enabled: Boolean(tenantId),
  })
}

export function useSuspendTenant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tenantId,
      status,
      reason,
    }: { tenantId: string; status: string; reason: string }) =>
      tenantsApi.updateStatus(tenantId, status, reason),
    onSuccess: (_data, { tenantId }) => {
      void queryClient.invalidateQueries({ queryKey: ['platform', 'tenant', tenantId] })
      void queryClient.invalidateQueries({ queryKey: ['platform', 'tenants'] })
    },
  })
}

export function useExtendTrial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tenantId,
      days,
      reason,
    }: { tenantId: string; days: number; reason: string }) =>
      tenantsApi.extendTrial(tenantId, days, reason),
    onSuccess: (_data, { tenantId }) => {
      void queryClient.invalidateQueries({ queryKey: ['platform', 'tenant', tenantId] })
    },
  })
}

export function useOverridePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tenantId,
      tier,
      reason,
    }: { tenantId: string; tier: string; reason: string }) =>
      tenantsApi.overridePlan(tenantId, tier, reason),
    onSuccess: (_data, { tenantId }) => {
      void queryClient.invalidateQueries({ queryKey: ['platform', 'tenant', tenantId] })
      void queryClient.invalidateQueries({ queryKey: ['platform', 'tenants'] })
    },
  })
}

export function useTenantUsers(tenantId: string) {
  return useQuery({
    queryKey: ['platform', 'tenant', tenantId, 'users'],
    queryFn: () => tenantsApi.listTenantUsers(tenantId),
    enabled: Boolean(tenantId),
  })
}

export function useTenantActivity(tenantId: string) {
  return useQuery({
    queryKey: ['platform', 'tenant', tenantId, 'activity'],
    queryFn: () => tenantsApi.listTenantActivity(tenantId),
    enabled: Boolean(tenantId),
  })
}

export function useTenantNotes(tenantId: string) {
  return useQuery({
    queryKey: ['platform', 'tenant', tenantId, 'notes'],
    queryFn: () => tenantsApi.listTenantNotes(tenantId),
    enabled: Boolean(tenantId),
  })
}

export function useCreateTenant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateTenantInput) => tenantsApi.createTenant(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['platform', 'tenants'] })
    },
  })
}

export function useCreateTenantNote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tenantId, note }: { tenantId: string; note: string }) => tenantsApi.createTenantNote(tenantId, note),
    onSuccess: (_data, { tenantId }) => {
      void queryClient.invalidateQueries({ queryKey: ['platform', 'tenant', tenantId, 'notes'] })
    },
  })
}

export function useSendTenantMessage() {
  return useMutation({
    mutationFn: ({ tenantId, subject, message }: { tenantId: string; subject: string; message: string }) =>
      tenantsApi.sendTenantMessage(tenantId, subject, message),
  })
}

export function useImpersonate() {
  return useMutation({
    mutationFn: (tenantId: string) => tenantsApi.impersonate(tenantId),
  })
}

export function useStartImpersonation() {
  return useMutation({
    mutationFn: (payload: { tenantId: string; role: string; reason: string; reasonNotes?: string }) =>
      tenantsApi.startImpersonation(payload),
  })
}

export function useEndImpersonation() {
  return useMutation({
    mutationFn: (sessionId: string) => tenantsApi.endImpersonation(sessionId),
  })
}
