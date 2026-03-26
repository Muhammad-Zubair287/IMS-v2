import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reportApi } from '../api/reportApi'
import { getReportJobPollInterval } from '../utils/reportJobState'
import type {
  GenerateReportInput,
  ReportHistoryParams,
  ScheduledReportCreateInput,
  ScheduledReportUpdateInput,
  CustomReportPreviewRequest,
  CustomReportSaveInput,
} from '../types'

export function useReportCatalog() {
  return useQuery({
    queryKey: ['reports', 'catalog'],
    queryFn: reportApi.listCatalog,
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  })
}

export function useGenerateReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: GenerateReportInput) => reportApi.generate(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'history'] })
    },
  })
}

export function useReportJob(jobId?: string, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'jobs', jobId],
    queryFn: () => reportApi.getJob(jobId as string),
    enabled: Boolean(jobId) && enabled,
    refetchInterval: (query) => getReportJobPollInterval(query.state.data?.status),
    retry: 1,
  })
}

export function useReportHistory(params?: ReportHistoryParams) {
  return useQuery({
    queryKey: ['reports', 'history', params],
    queryFn: () => reportApi.getHistory(params),
    staleTime: 60 * 1_000,
    retry: 1,
  })
}

export function useCancelReportJob() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (jobId: string) => reportApi.cancelJob(jobId),
    onSuccess: (_data, jobId) => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'jobs', jobId] })
      void queryClient.invalidateQueries({ queryKey: ['reports', 'history'] })
    },
  })
}

// ── Scheduled Reports ──
export function useScheduledReportsList() {
  return useQuery({
    queryKey: ['reports', 'scheduled', 'list'],
    queryFn: reportApi.listScheduled,
    staleTime: 60 * 1_000,
    retry: 1,
  })
}

export function useScheduledReportDetail(id?: string, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'scheduled', id],
    queryFn: () => reportApi.getScheduled(id as string),
    enabled: Boolean(id) && enabled,
    staleTime: 30 * 1_000,
    retry: 1,
  })
}

export function useCreateScheduledReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: ScheduledReportCreateInput) => reportApi.createScheduled(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled', 'list'] })
    },
  })
}

export function useUpdateScheduledReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ScheduledReportUpdateInput }) =>
      reportApi.updateScheduled(id, payload),
    onSuccess: (_data, { id }) => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled', 'list'] })
      void queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled', id] })
    },
  })
}

export function usePauseScheduledReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => reportApi.pauseScheduled(id),
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled', id] })
      void queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled', 'list'] })
    },
  })
}

export function useResumeScheduledReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => reportApi.resumeScheduled(id),
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled', id] })
      void queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled', 'list'] })
    },
  })
}

export function useRunScheduledReportNow() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => reportApi.runScheduledNow(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'history'] })
    },
  })
}

export function useDeleteScheduledReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => reportApi.deleteScheduled(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled', 'list'] })
    },
  })
}

// ── Custom Reports ──
export function useCustomReportSchema() {
  return useQuery({
    queryKey: ['reports', 'custom', 'schema'],
    queryFn: reportApi.getCustomSchema,
    staleTime: 30 * 60 * 1_000,
    retry: 1,
  })
}

export function usePreviewCustomReport() {
  return useMutation({
    mutationFn: (payload: CustomReportPreviewRequest) => reportApi.previewCustom(payload),
  })
}

export function useCustomReportSavedList() {
  return useQuery({
    queryKey: ['reports', 'custom', 'saved', 'list'],
    queryFn: reportApi.listCustomSaved,
    staleTime: 60 * 1_000,
    retry: 1,
  })
}

export function useSaveCustomReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CustomReportSaveInput) => reportApi.saveCustom(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'custom', 'saved', 'list'] })
    },
  })
}

export function useDeleteCustomSavedReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => reportApi.deleteCustomSaved(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'custom', 'saved', 'list'] })
    },
  })
}
