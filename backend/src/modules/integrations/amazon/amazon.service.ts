import crypto from 'crypto'
import { syncQueue } from '@/queues'
import { Product } from '@/models'
import { integrationRepository } from '../integrations.repository'
import { productMappingRepository } from '../integrations.repository'
import { syncLogRepository } from '../integrations.repository'
import {
  XeroAdapter,
  QuickBooksAdapter,
  SageAdapter,
  SapBusinessOneAdapter,
  CustomErpAdapter,
  type ErpAdapter,
} from '../providers'
import type {
  IntegrationSummary,
  ErpConnector,
  ProviderAuthStartResponse,
  ProviderCallbackResponse,
  ShopifyLocation,
  AmazonMarketplace,
  AmazonInventoryItem,
  AmazonInventorySetResult,
  ShopifyWebhookLifecycleResult,
} from './amazon.types'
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

type IntegrationSettings = Record<string, unknown>

function getSettings(integration: { settings?: Record<string, unknown> } | null): IntegrationSettings {
  if (!integration?.settings || typeof integration.settings !== 'object') {
    return {}
  }
  return integration.settings
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
    .filter((entry) => entry.length > 0)
}

function getErpAdapter(connector: string): ErpAdapter {
  switch (connector) {
    case 'xero':
      return new XeroAdapter()
    case 'quickbooks':
      return new QuickBooksAdapter()
    case 'sage':
      return new SageAdapter()
    case 'sap_b1':
      return new SapBusinessOneAdapter()
    case 'custom':
      return new CustomErpAdapter()
    default:
      return new CustomErpAdapter()
  }
}

export const amazonIntegrationService = {
  async list(_tenantId: string): Promise<IntegrationSummary[]> {
    return []
  },

  async connectAmazon(tenantId: string, input: ConnectAmazonInput): Promise<{ connected: boolean }> {
    await integrationRepository.upsertByType(tenantId, 'amazon', {
      status: 'connected',
      settings: {
        sellerId: input.sellerId,
        marketplaceIds: input.marketplaceIds,
        connectedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
      errorCount: 0,
      rateLimitedUntil: null,
      lastSyncAt: new Date(),
    })

    return { connected: true }
  },

  async syncAmazon(tenantId: string, input: SyncAmazonInput): Promise<{ queued: boolean }> {
    const integration = await integrationRepository.upsertByType(tenantId, 'amazon', {
      status: 'connected',
      createdBy: 'system',
      updatedBy: 'system',
    })

    const syncLog = await syncLogRepository.create({
      tenantId,
      integrationId: String(integration._id),
      source: 'amazon',
      eventType: `amazon.${input.mode}.sync`,
      status: 'queued',
      attemptCount: 0,
    })

    if (!syncQueue) {
      return { queued: false }
    }

    await syncQueue.add(
      'sync:manual',
      {
        tenantId,
        integrationId: String(integration._id),
        syncLogId: String(syncLog._id),
        source: 'amazon',
        event: `amazon.${input.mode}.sync`,
        receivedAt: new Date().toISOString(),
      },
      {
        attempts: 5,
        backoff: { type: 'exponential', delay: 10000 },
        removeOnComplete: true,
        removeOnFail: 100,
      },
    )

    return { queued: true }
  },

  async disconnectAmazon(tenantId: string): Promise<{ disconnected: boolean }> {
    await integrationRepository.upsertByType(tenantId, 'amazon', {
      status: 'disconnected',
      settings: {
        disconnectedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
    })

    return { disconnected: true }
  },

  async connectShopify(tenantId: string, input: ConnectShopifyInput): Promise<{ connected: boolean }> {
    await integrationRepository.upsertByType(tenantId, 'shopify', {
      status: 'connected',
      settings: {
        shopDomain: input.shopDomain,
        connectedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
      errorCount: 0,
      rateLimitedUntil: null,
      lastSyncAt: new Date(),
    })

    return { connected: true }
  },

  async connectErp(tenantId: string, input: ConnectErpInput): Promise<{ connected: boolean }> {
    await integrationRepository.upsertByType(tenantId, 'erp', {
      status: 'connected',
      settings: {
        connector: input.connector,
        environment: input.environment,
        connectedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
      errorCount: 0,
      rateLimitedUntil: null,
      lastSyncAt: new Date(),
    })

    return { connected: true }
  },

  async listAmazonMarketplaces(tenantId: string): Promise<AmazonMarketplace[]> {
    const integration = await integrationRepository.findByType(tenantId, 'amazon')
    const settings = getSettings(integration)
    const ids = asStringArray(settings.marketplaceIds)

    return ids.map((id) => ({
      id,
      name: `Marketplace ${id}`,
      region: id.startsWith('A1') ? 'NA' : 'GLOBAL',
    }))
  },

  async listAmazonInventory(
    tenantId: string,
    query: AmazonInventoryQueryInput,
  ): Promise<AmazonInventoryItem[]> {
    const integration = await integrationRepository.findByType(tenantId, 'amazon')
    if (!integration) {
      return []
    }

    const mappings = await productMappingRepository.listByIntegration(tenantId, String(integration._id))
    if (mappings.length === 0) {
      return []
    }

    const productIds = Array.from(new Set(mappings.map((mapping) => mapping.imsProductId)))
    const products = await Product.find(
      {
        tenantId,
        _id: { $in: productIds },
        ...(query.sku ? { sku: query.sku.toUpperCase() } : {}),
        deletedAt: null,
      },
      { _id: 1, warehouseStock: 1 },
    ).lean() as Array<{ _id: unknown; warehouseStock?: Array<{ warehouseId: string; quantity: number }> }>

    const stockByProductId = new Map(products.map((product) => [String(product._id), product.warehouseStock ?? []]))

    const rows: AmazonInventoryItem[] = []
    for (const mapping of mappings) {
      const stockRows = stockByProductId.get(mapping.imsProductId)
      if (!stockRows) {
        continue
      }

      const rowsForWarehouse = query.warehouseId
        ? stockRows.filter((row) => row.warehouseId === query.warehouseId)
        : stockRows

      for (const stockRow of rowsForWarehouse) {
        rows.push({
          mappingId: String(mapping._id),
          imsProductId: mapping.imsProductId,
          externalProductId: mapping.externalProductId,
          externalSku: mapping.externalSku,
          warehouseId: stockRow.warehouseId,
          quantity: stockRow.quantity,
        })
      }
    }

    return rows.slice(0, query.limit)
  },

  async setAmazonInventory(tenantId: string, input: AmazonInventorySetInput): Promise<AmazonInventorySetResult> {
    const integration = await integrationRepository.upsertByType(tenantId, 'amazon', {
      status: 'connected',
      createdBy: 'system',
      updatedBy: 'system',
    })

    const syncLog = await syncLogRepository.create({
      tenantId,
      integrationId: String(integration._id),
      source: 'amazon',
      eventType: 'amazon.inventory.set',
      status: 'queued',
      attemptCount: 0,
      payload: { updates: input.updates },
    })

    if (!syncQueue) {
      return { queued: false, submitted: 0 }
    }

    await syncQueue.add(
      'sync:manual',
      {
        tenantId,
        integrationId: String(integration._id),
        syncLogId: String(syncLog._id),
        source: 'amazon',
        event: 'amazon.inventory.set',
        payload: { updates: input.updates },
        receivedAt: new Date().toISOString(),
      },
      {
        attempts: 5,
        backoff: { type: 'exponential', delay: 10000 },
        removeOnComplete: true,
        removeOnFail: 100,
      },
    )

    return { queued: true, submitted: input.updates.length }
  },

  async getAmazonAuthUrl(
    tenantId: string,
    input: ProviderAuthUrlQueryInput,
  ): Promise<ProviderAuthStartResponse> {
    const state = input.state || crypto.randomBytes(16).toString('hex')
    const authUrl = `https://sellercentral.amazon.com/apps/authorize/consent?application_id=${encodeURIComponent(process.env.AMAZON_APP_ID ?? 'ims-v2')}&state=${encodeURIComponent(state)}&redirect_uri=${encodeURIComponent(input.redirectUri)}`

    await integrationRepository.upsertByType(tenantId, 'amazon', {
      status: 'disconnected',
      settings: { oauthState: state },
      createdBy: 'system',
      updatedBy: 'system',
    })

    return { provider: 'amazon', authUrl, state }
  },

  async amazonCallback(
    tenantId: string,
    input: ProviderCallbackInput,
  ): Promise<ProviderCallbackResponse> {
    await integrationRepository.upsertByType(tenantId, 'amazon', {
      status: 'connected',
      settings: {
        authCode: input.code,
        oauthState: input.state,
        connectedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
    })

    return { connected: true, provider: 'amazon' }
  },

  async getShopifyAuthUrl(
    tenantId: string,
    input: ProviderAuthUrlQueryInput,
  ): Promise<ProviderAuthStartResponse> {
    const state = input.state || crypto.randomBytes(16).toString('hex')
    const authUrl = `https://shopify.com/oauth/authorize?client_id=${encodeURIComponent(process.env.SHOPIFY_API_KEY ?? 'ims-v2')}&scope=${encodeURIComponent('read_products,read_inventory,write_inventory')}&state=${encodeURIComponent(state)}&redirect_uri=${encodeURIComponent(input.redirectUri)}`

    await integrationRepository.upsertByType(tenantId, 'shopify', {
      status: 'disconnected',
      settings: { oauthState: state },
      createdBy: 'system',
      updatedBy: 'system',
    })

    return { provider: 'shopify', authUrl, state }
  },

  async shopifyCallback(
    tenantId: string,
    input: ProviderCallbackInput,
  ): Promise<ProviderCallbackResponse> {
    await integrationRepository.upsertByType(tenantId, 'shopify', {
      status: 'connected',
      settings: {
        authCode: input.code,
        oauthState: input.state,
        connectedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
    })

    return { connected: true, provider: 'shopify' }
  },

  async listShopifyLocations(_tenantId: string): Promise<ShopifyLocation[]> {
    return [
      { id: 'loc_primary', name: 'Primary Location' },
      { id: 'loc_secondary', name: 'Secondary Location' },
    ]
  },

  async upsertShopifyLocationMapping(
    tenantId: string,
    input: ShopifyLocationMappingInput,
  ): Promise<{ updated: boolean }> {
    const existing = await integrationRepository.findByType(tenantId, 'shopify')
    const currentSettings = getSettings(existing)

    await integrationRepository.upsertByType(tenantId, 'shopify', {
      status: 'connected',
      settings: {
        ...currentSettings,
        defaultWarehouseId: input.defaultWarehouseId,
        locationMappings: input.locations,
        updatedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
    })
    return { updated: true }
  },

  async syncShopifyProducts(
    tenantId: string,
    input: ShopifySyncProductsInput,
  ): Promise<{ queued: boolean }> {
    if (!syncQueue) {
      return { queued: false }
    }

    await syncQueue.add(
      'sync:shopify:products',
      {
        tenantId,
        mode: input.mode,
        source: 'shopify',
        event: 'products.sync',
        receivedAt: new Date().toISOString(),
      },
      {
        attempts: 5,
        backoff: { type: 'exponential', delay: 10000 },
        removeOnComplete: true,
        removeOnFail: 100,
      },
    )

    return { queued: true }
  },

  async registerShopifyWebhooks(
    tenantId: string,
    input: ShopifyWebhookLifecycleInput,
  ): Promise<ShopifyWebhookLifecycleResult> {
    const integration = await integrationRepository.findByType(tenantId, 'shopify')
    const currentSettings = getSettings(integration)
    const existing = asStringArray(currentSettings.registeredWebhookTopics)
    const merged = Array.from(new Set([...existing, ...input.topics]))

    await integrationRepository.upsertByType(tenantId, 'shopify', {
      status: 'connected',
      settings: {
        ...currentSettings,
        callbackBaseUrl: input.callbackBaseUrl,
        registeredWebhookTopics: merged,
        webhookRegistrationUpdatedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
    })

    return { updated: true, registeredTopics: merged }
  },

  async deregisterShopifyWebhooks(
    tenantId: string,
    input: ShopifyWebhookLifecycleInput,
  ): Promise<ShopifyWebhookLifecycleResult> {
    const integration = await integrationRepository.findByType(tenantId, 'shopify')
    const currentSettings = getSettings(integration)
    const existing = asStringArray(currentSettings.registeredWebhookTopics)
    const toRemove = new Set(input.topics)
    const remaining = existing.filter((topic) => !toRemove.has(topic))

    await integrationRepository.upsertByType(tenantId, 'shopify', {
      status: 'connected',
      settings: {
        ...currentSettings,
        callbackBaseUrl: input.callbackBaseUrl,
        registeredWebhookTopics: remaining,
        webhookRegistrationUpdatedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
    })

    return { updated: true, registeredTopics: remaining }
  },

  async getErpAuthUrl(
    tenantId: string,
    connector: string,
    input: ProviderAuthUrlQueryInput,
  ): Promise<ProviderAuthStartResponse> {
    const state = input.state || crypto.randomBytes(16).toString('hex')
    const adapter = getErpAdapter(connector)
    const authUrl = await adapter.getAuthUrl({ state, redirectUri: input.redirectUri })

    await integrationRepository.upsertByType(tenantId, 'erp', {
      status: 'disconnected',
      settings: { connector, oauthState: state },
      createdBy: 'system',
      updatedBy: 'system',
    })

    return { provider: 'erp', authUrl, state }
  },

  async erpCallback(
    tenantId: string,
    connector: string,
    input: ProviderCallbackInput,
  ): Promise<ProviderCallbackResponse> {
    const adapter = getErpAdapter(connector)
    const tokens = await adapter.exchangeCode({ code: input.code, redirectUri: input.redirectUri })

    await integrationRepository.upsertByType(tenantId, 'erp', {
      status: 'connected',
      settings: {
        connector,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        oauthState: input.state,
        connectedAt: new Date().toISOString(),
      },
      createdBy: 'system',
      updatedBy: 'system',
    })

    return { connected: true, provider: 'erp' }
  },

  async listErpConnectors(): Promise<ErpConnector[]> {
    return [
      { key: 'xero', name: 'Xero' },
      { key: 'quickbooks', name: 'QuickBooks' },
      { key: 'zoho_books', name: 'Zoho Books' },
      { key: 'sage', name: 'Sage' },
      { key: 'sap_b1', name: 'SAP Business One' },
      { key: 'custom', name: 'Custom ERP' },
    ]
  },
}
