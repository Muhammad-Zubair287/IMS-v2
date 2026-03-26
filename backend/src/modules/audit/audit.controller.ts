/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { auditService } from './audit.service'
import { sendSuccess } from '@/utils/apiResponse'
import type { ListAuditLogsInput } from './audit.schema'

export const listAuditLogs = async (req: Request, res: Response): Promise<void> => {
  const query = req.query as unknown as ListAuditLogsInput
  const tenantId = req.user!.tenantId
  const result = await auditService.list(tenantId, query)
  sendSuccess(res, result.logs, 200, { cursor: result.nextCursor, total: result.total })
}

export const getAuditLogById = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { entryId } = req.params
  const log = await auditService.getById(tenantId, entryId)
  sendSuccess(res, log)
}

export const getAuditLogsByEntity = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { entityType, entityId } = req.params
  const logs = await auditService.listByEntity(tenantId, entityType, entityId)
  sendSuccess(res, logs)
}

export const getAuditLogsByUser = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { userId } = req.params
  const logs = await auditService.listByUser(tenantId, userId)
  sendSuccess(res, logs)
}

export const getAuditActionSummary = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const rows = await auditService.listActions(tenantId)
  sendSuccess(res, rows)
}

export const createAuditExportJob = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const requestedBy = req.user!.sub
  const job = await auditService.createExportJob(tenantId, requestedBy, req.body)
  sendSuccess(res, job, 202)
}

export const getAuditExportJob = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { jobId } = req.params
  const job = await auditService.getExportJob(tenantId, jobId)
  sendSuccess(res, job)
}

export const downloadAuditExportJobFile = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { jobId } = req.params
  const file = await auditService.getExportDownload(tenantId, jobId)
  res.setHeader('Content-Type', file.mimeType)
  res.download(file.storagePath, file.fileName)
}

export const gdprEraseUserAuditData = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { userId } = req.params
  const result = await auditService.gdprEraseUser(tenantId, userId)
  sendSuccess(res, result)
}

export const gdprExportUserAuditData = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { userId } = req.params
  const rows = await auditService.gdprExportUser(tenantId, userId)
  sendSuccess(res, rows)
}

export const gdprFullAuditExport = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const requestedBy = req.user!.sub
  const job = await auditService.gdprFullExport(tenantId, requestedBy)
  sendSuccess(res, job, 202)
}
