/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { reportService } from './report.service'
import type {
  ReportFiltersInput,
  DeadStockFiltersInput,
  SupplierScorecardFiltersInput,
  GenerateReportInputSchema,
  ReportHistoryQueryInput,
  ScheduledReportCreateInput,
  ScheduledReportUpdateInput,
  ScheduledReportParamsInput,
  CustomPreviewInput,
  CustomBuilderInput,
  CustomSaveInput,
  CustomSavedParamsInput,
} from './report.schema'

export const getReportCatalog = async (req: Request, res: Response): Promise<void> => {
  const tier = req.user!.tier
  const data = await reportService.getCatalog(tier)
  sendSuccess(res, data)
}

export const generateReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const role = req.user!.role
  const tier = req.user!.tier
  const payload = req.body as GenerateReportInputSchema
  const data = await reportService.generateReportJob(tenantId, userId, role, tier, payload)
  sendSuccess(res, data, 202)
}

export const getReportJob = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { jobId } = req.params
  const data = await reportService.getReportJob(tenantId, jobId)
  sendSuccess(res, data)
}

export const getReportDownloadUrl = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { jobId } = req.params
  const downloadUrl = await reportService.refreshDownloadUrl(tenantId, jobId)
  sendSuccess(res, { downloadUrl })
}

export const downloadReportFile = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { jobId } = req.params
  const file = await reportService.getDownloadableFile(tenantId, jobId)

  res.setHeader('Content-Type', file.mimeType)
  res.download(file.storagePath, file.fileName)
}

export const cancelReportJob = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { jobId } = req.params
  await reportService.cancelReportJob(tenantId, jobId)
  sendSuccess(res, { cancelled: true })
}

export const getReportHistory = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const requestedBy = req.user!.sub
  const role = req.user!.role
  const query = req.query as unknown as ReportHistoryQueryInput
  const data = await reportService.listHistory(tenantId, requestedBy, role, query)
  sendSuccess(res, data.jobs, 200, { cursor: data.nextCursor, total: data.total })
}

export const getOverviewReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const filters = req.query as unknown as ReportFiltersInput
  const data = await reportService.getOverview(tenantId, filters)
  sendSuccess(res, data)
}

export const getTransactionsReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const filters = req.query as unknown as ReportFiltersInput
  const data = await reportService.getTransactions(tenantId, filters)
  sendSuccess(res, data)
}

export const getStockValueReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const filters = req.query as unknown as ReportFiltersInput
  const data = await reportService.getStockValue(tenantId, filters)
  sendSuccess(res, data)
}

export const getSupplierScorecardReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const filters = req.query as unknown as SupplierScorecardFiltersInput
  const data = await reportService.getSupplierScorecard(tenantId, filters)
  sendSuccess(res, data)
}

export const getWarehouseEfficiencyReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const filters = req.query as unknown as ReportFiltersInput
  const data = await reportService.getWarehouseEfficiency(tenantId, filters)
  sendSuccess(res, data)
}

export const getDeadStockReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const filters = req.query as unknown as DeadStockFiltersInput
  const data = await reportService.getDeadStock(tenantId, filters.days, filters)
  sendSuccess(res, data)
}

export const listScheduledReports = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await reportService.listScheduledReports(tenantId)
  sendSuccess(res, data)
}

export const createScheduledReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const payload = req.body as ScheduledReportCreateInput
  const data = await reportService.createScheduledReport(tenantId, userId, payload)
  sendSuccess(res, data, 201)
}

export const getScheduledReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as ScheduledReportParamsInput
  const data = await reportService.getScheduledReport(tenantId, id)
  sendSuccess(res, data)
}

export const updateScheduledReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as ScheduledReportParamsInput
  const payload = req.body as ScheduledReportUpdateInput
  const data = await reportService.updateScheduledReport(tenantId, id, payload)
  sendSuccess(res, data)
}

export const pauseScheduledReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as ScheduledReportParamsInput
  const data = await reportService.updateScheduledReport(tenantId, id, { isActive: false })
  sendSuccess(res, data)
}

export const resumeScheduledReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as ScheduledReportParamsInput
  const data = await reportService.updateScheduledReport(tenantId, id, { isActive: true })
  sendSuccess(res, data)
}

export const runScheduledReportNow = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const role = req.user!.role
  const tier = req.user!.tier
  const { id } = req.params as ScheduledReportParamsInput
  const data = await reportService.runScheduledReportNow(tenantId, userId, role, tier, id)
  sendSuccess(res, data, 202)
}

export const deleteScheduledReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params as ScheduledReportParamsInput
  await reportService.deleteScheduledReport(tenantId, id)
  sendSuccess(res, { deleted: true })
}

export const getCustomReportSchema = async (_req: Request, res: Response): Promise<void> => {
  const data = await reportService.getCustomReportSchema()
  sendSuccess(res, data)
}

export const previewCustomReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const payload = req.body as CustomPreviewInput
  const data = await reportService.previewCustomReport(tenantId, payload)
  sendSuccess(res, data)
}

export const generateCustomReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const role = req.user!.role
  const tier = req.user!.tier
  const payload = req.body as CustomBuilderInput
  const data = await reportService.generateCustomReport(tenantId, userId, role, tier, payload)
  sendSuccess(res, data, 202)
}

export const listSavedCustomReports = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const data = await reportService.listSavedCustomReports(tenantId, userId)
  sendSuccess(res, data)
}

export const saveCustomReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const payload = req.body as CustomSaveInput
  const data = await reportService.saveCustomReport(tenantId, userId, payload)
  sendSuccess(res, data, 201)
}

export const deleteSavedCustomReport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const { id } = req.params as CustomSavedParamsInput
  await reportService.deleteSavedCustomReport(tenantId, userId, id)
  sendSuccess(res, { deleted: true })
}
