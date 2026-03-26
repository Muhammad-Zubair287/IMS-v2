import type { ReportJobStatus } from '../types'

export const ACTIVE_REPORT_JOB_STATUSES: ReportJobStatus[] = ['queued', 'processing']
export const TERMINAL_REPORT_JOB_STATUSES: ReportJobStatus[] = ['complete', 'failed', 'cancelled']

export function isActiveReportJobStatus(status?: ReportJobStatus): boolean {
  if (!status) return false
  return ACTIVE_REPORT_JOB_STATUSES.includes(status)
}

export function isTerminalReportJobStatus(status?: ReportJobStatus): boolean {
  if (!status) return false
  return TERMINAL_REPORT_JOB_STATUSES.includes(status)
}

export function getReportJobPollInterval(status?: ReportJobStatus): number | false {
  return isActiveReportJobStatus(status) ? 2000 : false
}

export function getReportJobStatusLabel(status: ReportJobStatus): string {
  if (status === 'queued') return 'Queued'
  if (status === 'processing') return 'Processing'
  if (status === 'complete') return 'Complete'
  if (status === 'failed') return 'Failed'
  return 'Cancelled'
}
