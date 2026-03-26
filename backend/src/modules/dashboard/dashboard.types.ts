export interface DashboardStatsRaw {
  totalValueCents: number
  activeProducts: number
  lowStockCount: number
  outOfStockCount: number
  transactionsToday: number
  transactionsPendingApproval: number
}

export interface ChartDataPoint {
  date: string
  stockIn: number
  stockOut: number
  adjustments: number
}

export interface StockAlert {
  id: string
  name: string
  sku: string
  status: 'Out of Stock' | 'Low Stock'
}

export interface RecentTransaction {
  id: string
  type: string
  product: string
  user: string
  qty: number
}

export interface WarehouseUtilization {
  id: string
  name: string
  pct: number
}

export interface DashboardResponse {
  stats: {
    totalValueFormatted: string
    totalValueTrend: string
    totalValueTrendPositive: boolean
    activeProducts: number
    lowStockCount: number
    outOfStockCount: number
    transactionsToday: number
    transactionsPendingApproval: number
  }
  chartData: ChartDataPoint[]
  stockAlerts: StockAlert[]
  recentTransactions: RecentTransaction[]
  warehouseUtilization: WarehouseUtilization[]
}
