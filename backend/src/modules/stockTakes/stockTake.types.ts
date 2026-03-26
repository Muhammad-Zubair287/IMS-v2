/**
 * Stock Take API and domain types
 */

export interface StockTakeCountLineResponse {
  productId: string
  variantSku?: string
  expectedQty: number
  countedQty?: number
  varianceQty?: number
  varianceValue?: number
  status: string
  countedBy?: string
  countedAt?: string
  recount: boolean
  notes?: string
  photoUrls?: string[]
}

export interface StockTakeSummaryResponse {
  productsExpected: number
  productsCounted: number
  discrepancies: number
  totalVarianceValue: number
  accuracyPct: number
}

export interface StockTakeRecurrenceResponse {
  frequency: string
  dayOfWeek?: number
  dayOfMonth?: number
}

export interface StockTakeResponse {
  id: string
  tenantId: string
  name: string
  type: string
  warehouseId: string
  zoneIds?: string[]
  categoryIds?: string[]
  productIds?: string[]
  status: string
  isBlind: boolean
  scheduledAt?: string
  recurrence?: StockTakeRecurrenceResponse
  startedAt?: string
  completedAt?: string
  assignedTo?: string[]
  createdBy: string
  approvedBy?: string
  summary?: StockTakeSummaryResponse
  countLines: StockTakeCountLineResponse[]
  createdAt: string
  updatedAt: string
}

export interface ListStockTakesParams {
  cursor?: string
  limit?: number
  status?: string
  warehouseId?: string
  type?: string
  search?: string
}

export interface PaginatedStockTakes {
  stockTakes: StockTakeResponse[]
  nextCursor?: string
  total: number
}

export interface DiscrepancyLineResponse {
  lineId: string
  productId: string
  productName: string
  productSku: string
  expectedQty: number
  countedQty?: number
  varianceQty: number
  varianceValue: number
  status: string
  notes?: string
}

export interface DiscrepanciesReport {
  totalDiscrepancies: number
  totalVarianceValue: number
  lines: DiscrepancyLineResponse[]
}

// Input types (exported from schema)
export type CreateStockTakeInputType = {
  name: string
  type: 'full' | 'partial' | 'spot_check' | 'cycle_count' | 'blind'
  warehouseId: string
  zoneIds?: string[]
  categoryIds?: string[]
  productIds?: string[]
  isBlind?: boolean
  scheduledAt?: string
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly'
    dayOfWeek?: number
    dayOfMonth?: number
  }
  assignedTo?: string[]
}

export type UpdateStockTakeInputType = Partial<CreateStockTakeInputType>

export type UpdateCountLineInputType = {
  countedQty: number
  recount?: boolean
  notes?: string
}

export type ApproveDiscrepanciesInputType = {
  lineIndices: number[]
}

export type ListStockTakesInputType = {
  cursor?: string
  limit?: number
  status?: 'draft' | 'in_progress' | 'counting' | 'review' | 'completed' | 'cancelled'
  warehouseId?: string
  type?: 'full' | 'partial' | 'spot_check' | 'cycle_count' | 'blind'
  search?: string
}
