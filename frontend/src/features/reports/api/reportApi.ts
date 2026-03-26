import apiClient from '@/lib/axios'
import { REPORT_ENDPOINTS } from '@/constants/endpoints'
import type {
  GenerateReportInput,
  QueuedReportResponse,
  ReportHistoryParams,
  ReportHistoryResponse,
  ReportJob,
  ReportTypeCatalogItem,
  ScheduledReport,
  ScheduledReportListResponse,
  ScheduledReportCreateInput,
  ScheduledReportUpdateInput,
  CustomReportDefinition,
  CustomReportListResponse,
  CustomReportPreviewResponse,
  CustomReportSchemaItem,
  CustomReportSaveInput,
  CustomReportPreviewRequest,
} from '../types'

const DAY_INDEX_TO_NAME = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const

function normalizeScheduledReport(input: {
  id: string
  tenantId: string
  requestedBy: string
  type: string
  format: 'pdf' | 'excel' | 'csv' | 'json'
  schedule: {
    frequency: 'daily' | 'weekly' | 'monthly'
    dayOfWeek?: number
    dayOfMonth?: number
    time: string
    deliverTo: string[]
  }
  isActive: boolean
  lastRunAt?: string
  nextRunAt?: string
  createdAt: string
  updatedAt: string
}): ScheduledReport {
  return {
    id: input.id,
    tenantId: input.tenantId,
    createdBy: input.requestedBy,
    name: input.type,
    type: input.type,
    format: input.format,
    schedule: {
      frequency: input.schedule.frequency,
      timeOfDay: input.schedule.time,
      dayOfMonth: input.schedule.dayOfMonth,
      dayOfWeek:
        input.schedule.dayOfWeek !== undefined ? [DAY_INDEX_TO_NAME[input.schedule.dayOfWeek]] : undefined,
      timezone: 'UTC',
    },
    recipients: input.schedule.deliverTo.map((email) => ({ email })),
    active: input.isActive,
    nextRunAt: input.nextRunAt,
    lastRunAt: input.lastRunAt,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  }
}

export const reportApi = {
  listCatalog: async (): Promise<ReportTypeCatalogItem[]> => {
    const { data } = await apiClient.get<{ success: true; data: ReportTypeCatalogItem[] }>(
      REPORT_ENDPOINTS.LIST,
    )
    return data.data
  },

  generate: async (payload: GenerateReportInput): Promise<QueuedReportResponse> => {
    const { data } = await apiClient.post<{ success: true; data: QueuedReportResponse }>(
      REPORT_ENDPOINTS.GENERATE,
      payload,
    )
    return data.data
  },

  getJob: async (jobId: string): Promise<ReportJob> => {
    const { data } = await apiClient.get<{ success: true; data: ReportJob }>(
      REPORT_ENDPOINTS.JOB_DETAIL(jobId),
    )
    return data.data
  },

  getDownloadUrl: async (jobId: string): Promise<string> => {
    const { data } = await apiClient.get<{ success: true; data: { downloadUrl: string } }>(
      REPORT_ENDPOINTS.JOB_DOWNLOAD(jobId),
    )
    return data.data.downloadUrl
  },

  cancelJob: async (jobId: string): Promise<void> => {
    await apiClient.delete(REPORT_ENDPOINTS.JOB_CANCEL(jobId))
  },

  getHistory: async (params?: ReportHistoryParams): Promise<ReportHistoryResponse> => {
    const { data } = await apiClient.get<{
      success: true
      data: ReportJob[]
      meta?: { cursor?: string; total?: number }
    }>(REPORT_ENDPOINTS.HISTORY, { params })

    return {
      jobs: data.data,
      nextCursor: data.meta?.cursor,
      total: data.meta?.total ?? data.data.length,
    }
  },

  // ── Scheduled Reports ──
  listScheduled: async (): Promise<ScheduledReportListResponse> => {
    const { data } = await apiClient.get<{
      success: true
      data: Array<{
        id: string
        tenantId: string
        requestedBy: string
        type: string
        format: 'pdf' | 'excel' | 'csv' | 'json'
        schedule: {
          frequency: 'daily' | 'weekly' | 'monthly'
          dayOfWeek?: number
          dayOfMonth?: number
          time: string
          deliverTo: string[]
        }
        isActive: boolean
        lastRunAt?: string
        nextRunAt?: string
        createdAt: string
        updatedAt: string
      }>
      meta?: { cursor?: string; total?: number }
    }>(REPORT_ENDPOINTS.SCHEDULED_LIST)

    return {
      reports: data.data.map((item) => normalizeScheduledReport(item)),
      total: data.meta?.total ?? data.data.length,
      cursor: data.meta?.cursor,
    }
  },

  createScheduled: async (payload: ScheduledReportCreateInput): Promise<ScheduledReport> => {
    const { data } = await apiClient.post<{
      success: true
      data: {
        id: string
        tenantId: string
        requestedBy: string
        type: string
        format: 'pdf' | 'excel' | 'csv' | 'json'
        schedule: {
          frequency: 'daily' | 'weekly' | 'monthly'
          dayOfWeek?: number
          dayOfMonth?: number
          time: string
          deliverTo: string[]
        }
        isActive: boolean
        lastRunAt?: string
        nextRunAt?: string
        createdAt: string
        updatedAt: string
      }
    }>(
      REPORT_ENDPOINTS.SCHEDULED_CREATE,
      {
        type: payload.type,
        format: payload.format,
        schedule: {
          frequency: payload.schedule.frequency,
          dayOfMonth: payload.schedule.dayOfMonth,
          dayOfWeek: payload.schedule.dayOfWeek?.[0]
            ? DAY_INDEX_TO_NAME.indexOf(payload.schedule.dayOfWeek[0])
            : undefined,
          time: payload.schedule.timeOfDay,
          deliverTo: payload.recipients.map((recipient) => recipient.email),
        },
      },
    )
    return normalizeScheduledReport(data.data)
  },

  getScheduled: async (id: string): Promise<ScheduledReport> => {
    const { data } = await apiClient.get<{
      success: true
      data: {
        id: string
        tenantId: string
        requestedBy: string
        type: string
        format: 'pdf' | 'excel' | 'csv' | 'json'
        schedule: {
          frequency: 'daily' | 'weekly' | 'monthly'
          dayOfWeek?: number
          dayOfMonth?: number
          time: string
          deliverTo: string[]
        }
        isActive: boolean
        lastRunAt?: string
        nextRunAt?: string
        createdAt: string
        updatedAt: string
      }
    }>(
      REPORT_ENDPOINTS.SCHEDULED_DETAIL(id),
    )
    return normalizeScheduledReport(data.data)
  },

  updateScheduled: async (id: string, payload: ScheduledReportUpdateInput): Promise<ScheduledReport> => {
    const { data } = await apiClient.patch<{
      success: true
      data: {
        id: string
        tenantId: string
        requestedBy: string
        type: string
        format: 'pdf' | 'excel' | 'csv' | 'json'
        schedule: {
          frequency: 'daily' | 'weekly' | 'monthly'
          dayOfWeek?: number
          dayOfMonth?: number
          time: string
          deliverTo: string[]
        }
        isActive: boolean
        lastRunAt?: string
        nextRunAt?: string
        createdAt: string
        updatedAt: string
      }
    }>(
      REPORT_ENDPOINTS.SCHEDULED_UPDATE(id),
      {
        format: payload.format,
        schedule: payload.schedule && payload.recipients
          ? {
              frequency: payload.schedule.frequency,
              dayOfMonth: payload.schedule.dayOfMonth,
              dayOfWeek: payload.schedule.dayOfWeek?.[0]
                ? DAY_INDEX_TO_NAME.indexOf(payload.schedule.dayOfWeek[0])
                : undefined,
              time: payload.schedule.timeOfDay,
              deliverTo: payload.recipients.map((recipient) => recipient.email),
            }
          : undefined,
      },
    )
    return normalizeScheduledReport(data.data)
  },

  pauseScheduled: async (id: string): Promise<ScheduledReport> => {
    const { data } = await apiClient.post<{
      success: true
      data: {
        id: string
        tenantId: string
        requestedBy: string
        type: string
        format: 'pdf' | 'excel' | 'csv' | 'json'
        schedule: {
          frequency: 'daily' | 'weekly' | 'monthly'
          dayOfWeek?: number
          dayOfMonth?: number
          time: string
          deliverTo: string[]
        }
        isActive: boolean
        lastRunAt?: string
        nextRunAt?: string
        createdAt: string
        updatedAt: string
      }
    }>(
      REPORT_ENDPOINTS.SCHEDULED_PAUSE(id),
      {},
    )
    return normalizeScheduledReport(data.data)
  },

  resumeScheduled: async (id: string): Promise<ScheduledReport> => {
    const { data } = await apiClient.post<{
      success: true
      data: {
        id: string
        tenantId: string
        requestedBy: string
        type: string
        format: 'pdf' | 'excel' | 'csv' | 'json'
        schedule: {
          frequency: 'daily' | 'weekly' | 'monthly'
          dayOfWeek?: number
          dayOfMonth?: number
          time: string
          deliverTo: string[]
        }
        isActive: boolean
        lastRunAt?: string
        nextRunAt?: string
        createdAt: string
        updatedAt: string
      }
    }>(
      REPORT_ENDPOINTS.SCHEDULED_RESUME(id),
      {},
    )
    return normalizeScheduledReport(data.data)
  },

  runScheduledNow: async (id: string): Promise<QueuedReportResponse> => {
    const { data } = await apiClient.post<{ success: true; data: QueuedReportResponse }>(
      REPORT_ENDPOINTS.SCHEDULED_RUN_NOW(id),
      {},
    )
    return data.data
  },

  deleteScheduled: async (id: string): Promise<void> => {
    await apiClient.delete(REPORT_ENDPOINTS.SCHEDULED_DELETE(id))
  },

  // ── Custom Reports ──
  getCustomSchema: async (): Promise<CustomReportSchemaItem[]> => {
    const { data } = await apiClient.get<{
      success: true
      data: { collections: Array<{ name: string; fields: string[] }> }
    }>(
      REPORT_ENDPOINTS.CUSTOM_SCHEMA,
    )

    return data.data.collections.map((collection) => ({
      name: collection.name,
      fields: collection.fields.map((field) => ({
        name: field,
        label: field,
        type: 'string',
      })),
    }))
  },

  previewCustom: async (payload: CustomReportPreviewRequest): Promise<CustomReportPreviewResponse> => {
    const { data } = await apiClient.post<{ success: true; data: Array<Record<string, unknown>> }>(
      REPORT_ENDPOINTS.CUSTOM_PREVIEW,
      {
        querySpec: {
          collection: payload.collection,
          fields: payload.fields.map((field) => field.name),
        },
      },
    )

    return {
      rows: data.data as CustomReportPreviewResponse['rows'],
      total: data.data.length,
      fields: payload.fields,
    }
  },

  listCustomSaved: async (): Promise<CustomReportListResponse> => {
    const { data } = await apiClient.get<{
      success: true
      data: Array<{
        id: string
        tenantId: string
        requestedBy: string
        name: string
        querySpec: {
          collection: string
          fields: string[]
          filters?: Record<string, unknown>
          groupBy?: string
          sortBy?: string
          sortOrder?: 'asc' | 'desc'
        }
        format: 'pdf' | 'excel' | 'csv' | 'json'
        createdAt: string
        updatedAt: string
      }>
      meta?: { cursor?: string; total?: number }
    }>(REPORT_ENDPOINTS.CUSTOM_SAVED_LIST)

    return {
      reports: data.data.map((item) => ({
        id: item.id,
        tenantId: item.tenantId,
        createdBy: item.requestedBy,
        name: item.name,
        collection: item.querySpec.collection,
        fields: item.querySpec.fields.map((field) => ({
          name: field,
          label: field,
          type: 'string',
        })),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
      total: data.meta?.total ?? data.data.length,
      cursor: data.meta?.cursor,
    }
  },

  saveCustom: async (payload: CustomReportSaveInput): Promise<CustomReportDefinition> => {
    const { data } = await apiClient.post<{
      success: true
      data: {
        id: string
        tenantId: string
        requestedBy: string
        name: string
        querySpec: {
          collection: string
          fields: string[]
          filters?: Record<string, unknown>
          groupBy?: string
          sortBy?: string
          sortOrder?: 'asc' | 'desc'
        }
        format: 'pdf' | 'excel' | 'csv' | 'json'
        createdAt: string
        updatedAt: string
      }
    }>(
      REPORT_ENDPOINTS.CUSTOM_SAVE,
      {
        name: payload.name,
        format: 'csv',
        querySpec: {
          collection: payload.collection,
          fields: payload.fields.map((field) => field.name),
        },
      },
    )

    return {
      id: data.data.id,
      tenantId: data.data.tenantId,
      createdBy: data.data.requestedBy,
      name: data.data.name,
      collection: data.data.querySpec.collection,
      fields: data.data.querySpec.fields.map((field) => ({
        name: field,
        label: field,
        type: 'string',
      })),
      createdAt: data.data.createdAt,
      updatedAt: data.data.updatedAt,
    }
  },

  deleteCustomSaved: async (id: string): Promise<void> => {
    await apiClient.delete(REPORT_ENDPOINTS.CUSTOM_SAVED_DELETE(id))
  },
}
