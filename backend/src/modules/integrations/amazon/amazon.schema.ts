import { z } from 'zod'

export const connectAmazonSchema = z.object({
  sellerId: z.string().trim().min(1),
  marketplaceIds: z.array(z.string().trim().min(1)).min(1),
})

export const syncAmazonSchema = z.object({
  mode: z.enum(['inventory', 'products', 'orders']).default('inventory'),
  force: z.boolean().optional(),
})

export const connectShopifySchema = z.object({
  shopDomain: z.string().trim().min(3),
})

export const connectErpSchema = z.object({
  connector: z.enum(['xero', 'quickbooks', 'zoho_books', 'sage', 'sap_b1', 'custom']),
  environment: z.enum(['sandbox', 'production']).default('production'),
})

export const providerAuthUrlQuerySchema = z.object({
  redirectUri: z.string().url(),
  state: z.string().min(8).max(256),
})

export const providerCallbackSchema = z.object({
  code: z.string().min(1),
  state: z.string().min(8).max(256),
  redirectUri: z.string().url().optional(),
})

export const shopifyLocationMappingSchema = z.object({
  defaultWarehouseId: z.string().min(1),
  locations: z.array(
    z.object({
      shopifyLocationId: z.string().min(1),
      warehouseId: z.string().min(1),
    }),
  ).default([]),
})

export const shopifySyncProductsSchema = z.object({
  mode: z.enum(['full', 'delta']).default('delta'),
})

export const amazonInventoryQuerySchema = z.object({
  warehouseId: z.string().min(1).optional(),
  sku: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

export const amazonInventorySetSchema = z.object({
  updates: z.array(
    z.object({
      mappingId: z.string().min(1),
      warehouseId: z.string().min(1),
      quantity: z.coerce.number().int().min(0),
    }),
  ).min(1).max(500),
})

export const shopifyWebhookLifecycleSchema = z.object({
  topics: z.array(z.string().min(1)).min(1).max(30),
  callbackBaseUrl: z.string().url(),
})

export type ConnectAmazonInput = z.infer<typeof connectAmazonSchema>
export type SyncAmazonInput = z.infer<typeof syncAmazonSchema>
export type ConnectShopifyInput = z.infer<typeof connectShopifySchema>
export type ConnectErpInput = z.infer<typeof connectErpSchema>
export type ProviderAuthUrlQueryInput = z.infer<typeof providerAuthUrlQuerySchema>
export type ProviderCallbackInput = z.infer<typeof providerCallbackSchema>
export type ShopifyLocationMappingInput = z.infer<typeof shopifyLocationMappingSchema>
export type ShopifySyncProductsInput = z.infer<typeof shopifySyncProductsSchema>
export type AmazonInventoryQueryInput = z.infer<typeof amazonInventoryQuerySchema>
export type AmazonInventorySetInput = z.infer<typeof amazonInventorySetSchema>
export type ShopifyWebhookLifecycleInput = z.infer<typeof shopifyWebhookLifecycleSchema>
