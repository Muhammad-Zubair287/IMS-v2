import type { ReactNode } from 'react'

// ── Chart ───────────────────────────────────────────────────────────────────

export interface ChartDataPoint {
  date: string
  stockIn: number
  stockOut: number
  adjustments: number
}

// ── Stock Alerts ─────────────────────────────────────────────────────────────

export interface StockAlert {
  id: string
  name: string
  sku: string
  status: 'Out of Stock' | 'Low Stock'
}

// ── Transactions ─────────────────────────────────────────────────────────────

export type TransactionType = 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT' | 'TRANSFER'

export interface TransactionActivity {
  id: string
  type: TransactionType
  product: string
  user: string
  qty: number
}

// ── Warehouses ───────────────────────────────────────────────────────────────

export interface WarehouseUtilization {
  id: string
  name: string
  pct: number
}

// ── Dashboard API payload ────────────────────────────────────────────────────

export interface DashboardStats {
  totalValueFormatted: string
  totalValueTrend: string
  totalValueTrendPositive: boolean
  activeProducts: number
  lowStockCount: number
  outOfStockCount: number
  transactionsToday: number
  transactionsPendingApproval: number
}

export interface DashboardData {
  stats: DashboardStats
  chartData: ChartDataPoint[]
  stockAlerts: StockAlert[]
  recentTransactions: TransactionActivity[]
  warehouseUtilization: WarehouseUtilization[]
}

// ── Component props ──────────────────────────────────────────────────────────

export interface KpiCardProps {
  icon: ReactNode
  iconBg: string
  iconColor: string
  label: string
  value: string
  trend?: string
  trendPositive?: boolean
  sub?: string
  subVariant?: 'success' | 'warning' | 'danger' | 'neutral'
  valueVariant?: 'success' | 'warning' | 'danger' | 'neutral'
}
