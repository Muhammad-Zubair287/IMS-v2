import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { FEATURES, ROLES } from '@/constants'
import { asyncHandler } from '@/utils/asyncHandler'
import {
	reportFiltersSchema,
	deadStockFiltersSchema,
	supplierScorecardFiltersSchema,
	generateReportSchema,
	reportJobParamsSchema,
	reportHistoryQuerySchema,
	scheduledReportCreateSchema,
	scheduledReportUpdateSchema,
	scheduledReportParamsSchema,
	customPreviewSchema,
	customBuilderSchema,
	customSaveSchema,
	customSavedParamsSchema,
} from './report.schema'
import {
	getReportCatalog,
	generateReport,
	getReportJob,
	getReportDownloadUrl,
	downloadReportFile,
	cancelReportJob,
	getReportHistory,
	getOverviewReport,
	getTransactionsReport,
	getStockValueReport,
	getSupplierScorecardReport,
	getWarehouseEfficiencyReport,
	getDeadStockReport,
	listScheduledReports,
	createScheduledReport,
	getScheduledReport,
	updateScheduledReport,
	pauseScheduledReport,
	resumeScheduledReport,
	runScheduledReportNow,
	deleteScheduledReport,
	getCustomReportSchema,
	previewCustomReport,
	generateCustomReport,
	listSavedCustomReports,
	saveCustomReport,
	deleteSavedCustomReport,
} from './report.controller'

const router = Router()

router.use(authenticate())

router.get('/', authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.VIEWER]), asyncHandler(getReportCatalog))

router.post(
	'/generate',
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(generateReportSchema),
	asyncHandler(generateReport),
)

router.get(
	'/jobs/:jobId',
	authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.VIEWER]),
	validate(reportJobParamsSchema, 'params'),
	asyncHandler(getReportJob),
)

router.get(
	'/jobs/:jobId/download',
	authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.VIEWER]),
	validate(reportJobParamsSchema, 'params'),
	asyncHandler(getReportDownloadUrl),
)

router.get(
	'/jobs/:jobId/file',
	authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.VIEWER]),
	validate(reportJobParamsSchema, 'params'),
	asyncHandler(downloadReportFile),
)

router.delete(
	'/jobs/:jobId',
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(reportJobParamsSchema, 'params'),
	asyncHandler(cancelReportJob),
)

router.get(
	'/history',
	authorize([ROLES.ADMIN, ROLES.MANAGER, ROLES.VIEWER]),
	validate(reportHistoryQuerySchema, 'query'),
	asyncHandler(getReportHistory),
)

router.get('/overview', validate(reportFiltersSchema, 'query'), asyncHandler(getOverviewReport))
router.get('/transactions', validate(reportFiltersSchema, 'query'), asyncHandler(getTransactionsReport))
router.get('/stock-value', validate(reportFiltersSchema, 'query'), asyncHandler(getStockValueReport))

router.get(
	'/supplier-scorecard',
	featureGuard(FEATURES.SUPPLIER_MANAGEMENT),
	validate(supplierScorecardFiltersSchema, 'query'),
	asyncHandler(getSupplierScorecardReport),
)

router.get(
	'/warehouse-efficiency',
	featureGuard(FEATURES.MULTI_WAREHOUSE),
	validate(reportFiltersSchema, 'query'),
	asyncHandler(getWarehouseEfficiencyReport),
)

router.get(
	'/dead-stock',
	featureGuard(FEATURES.ADVANCED_REPORTS),
	validate(deadStockFiltersSchema, 'query'),
	asyncHandler(getDeadStockReport),
)

router.get(
	'/scheduled',
	featureGuard(FEATURES.SCHEDULED_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	asyncHandler(listScheduledReports),
)

router.post(
	'/scheduled',
	featureGuard(FEATURES.SCHEDULED_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(scheduledReportCreateSchema),
	asyncHandler(createScheduledReport),
)

router.get(
	'/scheduled/:id',
	featureGuard(FEATURES.SCHEDULED_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(scheduledReportParamsSchema, 'params'),
	asyncHandler(getScheduledReport),
)

router.patch(
	'/scheduled/:id',
	featureGuard(FEATURES.SCHEDULED_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(scheduledReportParamsSchema, 'params'),
	validate(scheduledReportUpdateSchema),
	asyncHandler(updateScheduledReport),
)

router.post(
	'/scheduled/:id/pause',
	featureGuard(FEATURES.SCHEDULED_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(scheduledReportParamsSchema, 'params'),
	asyncHandler(pauseScheduledReport),
)

router.post(
	'/scheduled/:id/resume',
	featureGuard(FEATURES.SCHEDULED_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(scheduledReportParamsSchema, 'params'),
	asyncHandler(resumeScheduledReport),
)

router.post(
	'/scheduled/:id/run-now',
	featureGuard(FEATURES.SCHEDULED_REPORTS),
	authorize([ROLES.ADMIN]),
	validate(scheduledReportParamsSchema, 'params'),
	asyncHandler(runScheduledReportNow),
)

router.delete(
	'/scheduled/:id',
	featureGuard(FEATURES.SCHEDULED_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(scheduledReportParamsSchema, 'params'),
	asyncHandler(deleteScheduledReport),
)

router.get(
	'/custom/schema',
	featureGuard(FEATURES.CUSTOM_REPORTS),
	authorize([ROLES.ADMIN]),
	asyncHandler(getCustomReportSchema),
)

router.post(
	'/custom/preview',
	featureGuard(FEATURES.CUSTOM_REPORTS),
	authorize([ROLES.ADMIN]),
	validate(customPreviewSchema),
	asyncHandler(previewCustomReport),
)

router.post(
	'/custom/builder',
	featureGuard(FEATURES.CUSTOM_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(customBuilderSchema),
	asyncHandler(generateCustomReport),
)

router.get(
	'/custom/saved',
	featureGuard(FEATURES.CUSTOM_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	asyncHandler(listSavedCustomReports),
)

router.post(
	'/custom/save',
	featureGuard(FEATURES.CUSTOM_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(customSaveSchema),
	asyncHandler(saveCustomReport),
)

router.delete(
	'/custom/saved/:id',
	featureGuard(FEATURES.CUSTOM_REPORTS),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(customSavedParamsSchema, 'params'),
	asyncHandler(deleteSavedCustomReport),
)

export { router as reportRouter }
