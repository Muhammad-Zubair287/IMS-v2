/// <reference path="../../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { amazonIntegrationService } from './amazon.service'
import type {
  ConnectAmazonInput,
  SyncAmazonInput,
  ConnectShopifyInput,
  ConnectErpInput,
  ProviderAuthUrlQueryInput,
  ProviderCallbackInput,
  ShopifyLocationMappingInput,
  ShopifySyncProductsInput,
  AmazonInventoryQueryInput,
  AmazonInventorySetInput,
  ShopifyWebhookLifecycleInput,
} from './amazon.schema'

export const listIntegrations = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await amazonIntegrationService.list(tenantId)
  sendSuccess(res, data)
}

export const connectAmazon = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as ConnectAmazonInput
  const data = await amazonIntegrationService.connectAmazon(tenantId, body)
  sendSuccess(res, data, 201)
}

export const syncAmazon = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as SyncAmazonInput
  const data = await amazonIntegrationService.syncAmazon(tenantId, body)
  sendSuccess(res, data)
}

export const listAmazonMarketplaces = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await amazonIntegrationService.listAmazonMarketplaces(tenantId)
  sendSuccess(res, data)
}

export const listAmazonInventory = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as AmazonInventoryQueryInput
  const data = await amazonIntegrationService.listAmazonInventory(tenantId, query)
  sendSuccess(res, data)
}

export const setAmazonInventory = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as AmazonInventorySetInput
  const data = await amazonIntegrationService.setAmazonInventory(tenantId, body)
  sendSuccess(res, data)
}

export const disconnectAmazon = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await amazonIntegrationService.disconnectAmazon(tenantId)
  sendSuccess(res, data)
}

export const connectShopify = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as ConnectShopifyInput
  const data = await amazonIntegrationService.connectShopify(tenantId, body)
  sendSuccess(res, data, 201)
}

export const connectErp = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as ConnectErpInput
  const data = await amazonIntegrationService.connectErp(tenantId, body)
  sendSuccess(res, data, 201)
}

export const listErpConnectors = async (_req: Request, res: Response): Promise<void> => {
  const data = await amazonIntegrationService.listErpConnectors()
  sendSuccess(res, data)
}

export const getAmazonAuthUrl = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as ProviderAuthUrlQueryInput
  const data = await amazonIntegrationService.getAmazonAuthUrl(tenantId, query)
  sendSuccess(res, data)
}

export const amazonCallback = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as ProviderCallbackInput
  const data = await amazonIntegrationService.amazonCallback(tenantId, body)
  sendSuccess(res, data)
}

export const getShopifyAuthUrl = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const query = req.query as unknown as ProviderAuthUrlQueryInput
  const data = await amazonIntegrationService.getShopifyAuthUrl(tenantId, query)
  sendSuccess(res, data)
}

export const shopifyCallback = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as ProviderCallbackInput
  const data = await amazonIntegrationService.shopifyCallback(tenantId, body)
  sendSuccess(res, data)
}

export const listShopifyLocations = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const data = await amazonIntegrationService.listShopifyLocations(tenantId)
  sendSuccess(res, data)
}

export const upsertShopifyLocationMapping = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as ShopifyLocationMappingInput
  const data = await amazonIntegrationService.upsertShopifyLocationMapping(tenantId, body)
  sendSuccess(res, data)
}

export const syncShopifyProducts = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as ShopifySyncProductsInput
  const data = await amazonIntegrationService.syncShopifyProducts(tenantId, body)
  sendSuccess(res, data)
}

export const registerShopifyWebhooks = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as ShopifyWebhookLifecycleInput
  const data = await amazonIntegrationService.registerShopifyWebhooks(tenantId, body)
  sendSuccess(res, data)
}

export const deregisterShopifyWebhooks = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const body = req.body as ShopifyWebhookLifecycleInput
  const data = await amazonIntegrationService.deregisterShopifyWebhooks(tenantId, body)
  sendSuccess(res, data)
}

export const getErpAuthUrl = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { connector } = req.params as { connector: string }
  const query = req.query as unknown as ProviderAuthUrlQueryInput
  const data = await amazonIntegrationService.getErpAuthUrl(tenantId, connector, query)
  sendSuccess(res, data)
}

export const erpCallback = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { connector } = req.params as { connector: string }
  const body = req.body as ProviderCallbackInput
  const data = await amazonIntegrationService.erpCallback(tenantId, connector, body)
  sendSuccess(res, data)
}
