import { Router } from 'express'
import { authenticate } from '@/middleware/authenticate'
import { authorize } from '@/middleware/authorize'
import { featureGuard } from '@/middleware/featureGuard'
import { validate } from '@/middleware/validate'
import { asyncHandler } from '@/utils/asyncHandler'
import { FEATURES, ROLES } from '@/constants'
import {
	connectAmazonSchema,
	syncAmazonSchema,
	connectShopifySchema,
	connectErpSchema,
	providerAuthUrlQuerySchema,
	providerCallbackSchema,
	shopifyLocationMappingSchema,
	shopifySyncProductsSchema,
	amazonInventoryQuerySchema,
	amazonInventorySetSchema,
	shopifyWebhookLifecycleSchema,
} from './amazon.schema'
import {
	listIntegrations,
	connectAmazon,
	syncAmazon,
	listAmazonMarketplaces,
	listAmazonInventory,
	setAmazonInventory,
	disconnectAmazon,
	connectShopify,
	connectErp,
	listErpConnectors,
	getAmazonAuthUrl,
	amazonCallback,
	getShopifyAuthUrl,
	shopifyCallback,
	listShopifyLocations,
	upsertShopifyLocationMapping,
	syncShopifyProducts,
	registerShopifyWebhooks,
	deregisterShopifyWebhooks,
	getErpAuthUrl,
	erpCallback,
} from './amazon.controller'

const router = Router()

router.use(authenticate())

router.get('/', featureGuard(FEATURES.AMAZON_SYNC), asyncHandler(listIntegrations))

router.post(
	'/amazon/connect',
	featureGuard(FEATURES.AMAZON_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(connectAmazonSchema),
	asyncHandler(connectAmazon),
)

router.get(
	'/amazon/auth-url',
	featureGuard(FEATURES.AMAZON_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(providerAuthUrlQuerySchema, 'query'),
	asyncHandler(getAmazonAuthUrl),
)

router.post(
	'/amazon/callback',
	featureGuard(FEATURES.AMAZON_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(providerCallbackSchema),
	asyncHandler(amazonCallback),
)

router.post(
	'/amazon/sync',
	featureGuard(FEATURES.AMAZON_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(syncAmazonSchema),
	asyncHandler(syncAmazon),
)

router.get(
	'/amazon/marketplaces',
	featureGuard(FEATURES.AMAZON_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	asyncHandler(listAmazonMarketplaces),
)

router.get(
	'/amazon/inventory',
	featureGuard(FEATURES.AMAZON_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(amazonInventoryQuerySchema, 'query'),
	asyncHandler(listAmazonInventory),
)

router.post(
	'/amazon/inventory/set',
	featureGuard(FEATURES.AMAZON_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(amazonInventorySetSchema),
	asyncHandler(setAmazonInventory),
)

router.delete(
	'/amazon',
	featureGuard(FEATURES.AMAZON_SYNC),
	authorize([ROLES.ADMIN]),
	asyncHandler(disconnectAmazon),
)

router.post(
	'/shopify/connect',
	featureGuard(FEATURES.SHOPIFY_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(connectShopifySchema),
	asyncHandler(connectShopify),
)

router.get(
	'/shopify/auth-url',
	featureGuard(FEATURES.SHOPIFY_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(providerAuthUrlQuerySchema, 'query'),
	asyncHandler(getShopifyAuthUrl),
)

router.post(
	'/shopify/callback',
	featureGuard(FEATURES.SHOPIFY_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(providerCallbackSchema),
	asyncHandler(shopifyCallback),
)

router.get(
	'/shopify/locations',
	featureGuard(FEATURES.SHOPIFY_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	asyncHandler(listShopifyLocations),
)

router.put(
	'/shopify/location-mapping',
	featureGuard(FEATURES.SHOPIFY_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(shopifyLocationMappingSchema),
	asyncHandler(upsertShopifyLocationMapping),
)

router.post(
	'/shopify/sync-products',
	featureGuard(FEATURES.SHOPIFY_SYNC),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	validate(shopifySyncProductsSchema),
	asyncHandler(syncShopifyProducts),
)

router.post(
	'/shopify/webhooks/register',
	featureGuard(FEATURES.SHOPIFY_SYNC),
	authorize([ROLES.ADMIN]),
	validate(shopifyWebhookLifecycleSchema),
	asyncHandler(registerShopifyWebhooks),
)

router.post(
	'/shopify/webhooks/deregister',
	featureGuard(FEATURES.SHOPIFY_SYNC),
	authorize([ROLES.ADMIN]),
	validate(shopifyWebhookLifecycleSchema),
	asyncHandler(deregisterShopifyWebhooks),
)

router.post(
	'/erp/connect',
	featureGuard(FEATURES.ERP_INTEGRATION),
	authorize([ROLES.ADMIN]),
	validate(connectErpSchema),
	asyncHandler(connectErp),
)

router.get(
	'/erp/:connector/auth-url',
	featureGuard(FEATURES.ERP_INTEGRATION),
	authorize([ROLES.ADMIN]),
	validate(providerAuthUrlQuerySchema, 'query'),
	asyncHandler(getErpAuthUrl),
)

router.post(
	'/erp/:connector/callback',
	featureGuard(FEATURES.ERP_INTEGRATION),
	authorize([ROLES.ADMIN]),
	validate(providerCallbackSchema),
	asyncHandler(erpCallback),
)

router.get(
	'/erp/connectors',
	featureGuard(FEATURES.ERP_INTEGRATION),
	authorize([ROLES.ADMIN, ROLES.MANAGER]),
	asyncHandler(listErpConnectors),
)

export { router as integrationRouter }
