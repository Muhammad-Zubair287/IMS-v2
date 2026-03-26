import { z } from 'zod'

export const createProductSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  sku: z.string().min(1).max(100).optional(),
  category: z.string().max(100).optional(),
  unitOfMeasure: z.string().max(50).optional().default('each'),
  costPrice: z.number().int('Cost price must be an integer (cents)').min(0),
  sellingPrice: z.number().int('Selling price must be an integer (cents)').min(0).optional(),
  reorderPoint: z.number().int().min(0).optional().default(0),
  reorderQuantity: z.number().int().min(0).optional().default(0),
  description: z.string().max(2000).optional(),
  barcode: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).optional().default([]),
  warehouseId: z.string().optional(),
  initialQuantity: z.number().int().min(0).optional().default(0),
  supplierId: z.string().optional(),
  customFields: z.record(z.unknown()).optional(),
})

export const updateProductSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  category: z.string().max(100).optional(),
  unitOfMeasure: z.string().max(50).optional(),
  costPrice: z.number().int().min(0).optional(),
  sellingPrice: z.number().int().min(0).optional(),
  reorderPoint: z.number().int().min(0).optional(),
  reorderQuantity: z.number().int().min(0).optional(),
  barcode: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).optional(),
  status: z.enum(['active', 'inactive', 'discontinued']).optional(),
  supplierId: z.string().optional(),
  customFields: z.record(z.unknown()).optional(),
})

export const listProductsSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  search: z.string().max(200).optional(),
  status: z.enum(['active', 'inactive', 'discontinued']).optional(),
  category: z.string().max(100).optional(),
  sort: z.enum(['name', 'sku', 'createdAt', 'costPrice']).optional().default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  lowStock: z.coerce.boolean().optional(),
  outOfStock: z.coerce.boolean().optional(),
})

export type CreateProductInput = z.infer<typeof createProductSchema>
export type UpdateProductInput = z.infer<typeof updateProductSchema>
export type ListProductsInput = z.infer<typeof listProductsSchema>
