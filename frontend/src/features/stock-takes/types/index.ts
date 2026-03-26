export type StockTakeStatus = 'draft' | 'in_progress' | 'counting' | 'review' | 'completed' | 'cancelled'

export interface StockTakeCountLine {
  productId: string
  variantSku?: string
  expectedQty?: number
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

export interface StockTakeSummary {
  productsExpected: number
  productsCounted: number
  discrepancies: number
  totalVarianceValue: number
  accuracyPct: number
}

export interface StockTakeResponse {
  id: string
  tenantId: string
  name: string
  type: string
  warehouseId: string
  status: StockTakeStatus
  isBlind: boolean
  scheduledAt?: string
  startedAt?: string
  completedAt?: string
  assignedTo?: string[]
  createdBy: string
  approvedBy?: string
  summary?: StockTakeSummary
  countLines: StockTakeCountLine[]
  createdAt: string
  updatedAt: string
}

export interface ListStockTakesParams {
  cursor?: string
  limit?: number
  status?: StockTakeStatus
  warehouseId?: string
  type?: string
  search?: string
}

export interface PaginatedStockTakes {
  stockTakes: StockTakeResponse[]
  nextCursor?: string
  total: number
}

export interface StockTakeProgress {
  stockTakeId: string
  status: StockTakeStatus
  totalLines: number
  countedLines: number
  discrepancyLines: number
  progressPct: number
}

export interface StockTakeAccuracy {
  stockTakeId: string
  accuracyPct: number
  discrepancies: number
  totalVarianceValue: number
}

export interface CreateStockTakeBody {
  name: string
  type: 'full' | 'partial' | 'spot_check' | 'cycle_count' | 'blind'
  warehouseId: string
  zoneIds?: string[]
  categoryIds?: string[]
  productIds?: string[]
  isBlind?: boolean
  scheduledAt?: string
  assignedTo?: string[]
}
