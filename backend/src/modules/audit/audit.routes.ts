import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { ROLES } from '@/constants'
import {
	auditEntityParamsSchema,
	auditEntryIdParamsSchema,
	auditExportJobParamsSchema,
	auditUserParamsSchema,
	createAuditExportSchema,
	listAuditLogsSchema,
} from './audit.schema'
import {
	createAuditExportJob,
	downloadAuditExportJobFile,
	gdprEraseUserAuditData,
	gdprExportUserAuditData,
	gdprFullAuditExport,
	getAuditActionSummary,
	getAuditExportJob,
	getAuditLogById,
	getAuditLogsByEntity,
	getAuditLogsByUser,
	listAuditLogs,
} from './audit.controller'

const router = Router()

router.use(authenticate())
router.use(authorize([ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER]))

// GET /audit-logs — cursor paginated, filtered (admin only)
router.get('/', validate(listAuditLogsSchema, 'query'), asyncHandler(listAuditLogs))

// GET /audit-logs/actions
router.get('/actions', asyncHandler(getAuditActionSummary))

// POST /audit-logs/export
router.post('/export', validate(createAuditExportSchema), asyncHandler(createAuditExportJob))

// GET /audit-logs/export/jobs/:jobId
router.get('/export/jobs/:jobId', validate(auditExportJobParamsSchema, 'params'), asyncHandler(getAuditExportJob))

// GET /audit-logs/export/jobs/:jobId/download
router.get('/export/jobs/:jobId/download', validate(auditExportJobParamsSchema, 'params'), asyncHandler(downloadAuditExportJobFile))

// POST /audit-logs/gdpr/erase/:userId
router.post('/gdpr/erase/:userId', validate(auditUserParamsSchema, 'params'), asyncHandler(gdprEraseUserAuditData))

// GET /audit-logs/gdpr/export/:userId
router.get('/gdpr/export/:userId', validate(auditUserParamsSchema, 'params'), asyncHandler(gdprExportUserAuditData))

// POST /audit-logs/gdpr/full-export
router.post('/gdpr/full-export', asyncHandler(gdprFullAuditExport))

// GET /audit-logs/entity/:entityType/:entityId
router.get('/entity/:entityType/:entityId', validate(auditEntityParamsSchema, 'params'), asyncHandler(getAuditLogsByEntity))

// GET /audit-logs/users/:userId
router.get('/users/:userId', validate(auditUserParamsSchema, 'params'), asyncHandler(getAuditLogsByUser))

// GET /audit-logs/:entryId
router.get('/:entryId', validate(auditEntryIdParamsSchema, 'params'), asyncHandler(getAuditLogById))

export { router as auditRouter }
