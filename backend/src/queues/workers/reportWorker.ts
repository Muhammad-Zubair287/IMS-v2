import type Bull from 'bull'
import { reportService } from '@/modules/reports/report.service'

interface GenerateReportJobData {
  reportJobId: string
  tenantId: string
  requestedBy: string
}

export function initReportWorker(queue: Bull.Queue): void {
  queue.process('generate-report', async (job) => {
    const data = job.data as GenerateReportJobData

    await reportService.markJobProcessing(data.reportJobId)
    const exportData = await reportService.generateReportExport(data.reportJobId)
    await reportService.markJobComplete(data.reportJobId, exportData)
  })

  queue.on('failed', async (job, error) => {
    if (!job?.data?.reportJobId) return
    await reportService.markJobFailed(String(job.data.reportJobId), error)
  })
}
