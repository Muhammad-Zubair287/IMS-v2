import { Product as ProductModel } from '@/models/Product'
import { Transaction as TransactionModel } from '@/models/Transaction'
import { Warehouse as WarehouseModel } from '@/models/Warehouse'
import { Tenant as TenantModel } from '@/models/Tenant'
import { TRANSACTION_STATUSES } from '@/constants'
import type {
  DashboardResponse,
  ChartDataPoint,
  StockAlert,
  RecentTransaction,
  WarehouseUtilization,
} from './dashboard.types'

// Format integer cents as a compact currency string using the tenant's currency
// e.g. 4729100 + 'GBP' → "£47.3K" | 'USD' → "$47.3K" | 'EUR' → "€47.3K"
function formatCompact(cents: number, currency: string): string {
  const amount = cents / 100
  const fmt = (n: number) =>
    new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
      maximumFractionDigits: n >= 1_000 ? 1 : 0,
      minimumFractionDigits: 0,
    }).format(n)

  if (amount >= 1_000_000) {
    const symbol = fmt(0).replace(/[\d,. ]/g, '').trim()
    return `${symbol}${(amount / 1_000_000).toFixed(1)}M`
  }
  if (amount >= 1_000) {
    const symbol = fmt(0).replace(/[\d,. ]/g, '').trim()
    return `${symbol}${(amount / 1_000).toFixed(1)}K`
  }
  return fmt(amount)
}

// ISO date string for start of today (UTC)
function startOfTodayUTC(): Date {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  return d
}

// ISO date N days ago
function daysAgo(n: number): Date {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() - n)
  d.setUTCHours(0, 0, 0, 0)
  return d
}

export async function getDashboardStats(
  tenantId: string,
  period: '7d' | '30d' | '90d' = '30d',
): Promise<DashboardResponse> {
  const periodDays = period === '7d' ? 7 : period === '90d' ? 90 : 30
  const periodStart = daysAgo(periodDays)
  const todayStart = startOfTodayUTC()

  // Fetch tenant currency for correct formatting
  const tenant = await TenantModel.findById(tenantId).select('settings').lean()
  const currency = (tenant as { settings?: { currency?: string } } | null)?.settings?.currency ?? 'USD'

  // ── 1. Product stats (single aggregation pass) ────────────────────────────
  const [productAgg] = await ProductModel.aggregate([
    { $match: { tenantId, status: 'active', deletedAt: null } },
    {
      $addFields: {
        totalQty: { $sum: '$warehouseStock.quantity' },
      },
    },
    {
      $group: {
        _id: null,
        totalValueCents: {
          $sum: { $multiply: ['$totalQty', '$costPrice'] },
        },
        activeCount: { $sum: 1 },
        lowStockCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gt: ['$totalQty', 0] },
                  { $lte: ['$totalQty', '$reorderPoint'] },
                ],
              },
              1,
              0,
            ],
          },
        },
        outOfStockCount: {
          $sum: { $cond: [{ $eq: ['$totalQty', 0] }, 1, 0] },
        },
      },
    },
  ])

  const totalValueCents: number = productAgg?.totalValueCents ?? 0
  const activeProducts: number = productAgg?.activeCount ?? 0
  const lowStockCount: number = productAgg?.lowStockCount ?? 0
  const outOfStockCount: number = productAgg?.outOfStockCount ?? 0

  // ── 2. Previously-period value for trend (simple estimate: prior period) ──
  // Compare with period-prior snapshot using transactions net effect
  const prevPeriodStart = daysAgo(periodDays * 2)
  const prevPeriodEnd = periodStart

  const [prevTxAgg] = await TransactionModel.aggregate([
    {
      $match: {
        tenantId,
        createdAt: { $gte: prevPeriodStart, $lt: prevPeriodEnd },
        status: { $nin: ['reversed', 'rejected'] },
      },
    },
    {
      $group: {
        _id: null,
        netCostChange: { $sum: '$totalCost' },
      },
    },
  ])
  const prevNetCost: number = prevTxAgg?.netCostChange ?? 0
  const prevValueCents = Math.max(0, totalValueCents - prevNetCost)
  const trendPct =
    prevValueCents > 0
      ? ((totalValueCents - prevValueCents) / prevValueCents) * 100
      : 0
  const trendPositive = trendPct >= 0
  const trendStr =
    trendPct !== 0
      ? `${trendPositive ? '↑' : '↓'} ${Math.abs(trendPct).toFixed(1)}%`
      : '– 0.0%'

  // ── 3. Transactions today & pending ──────────────────────────────────────
  const [transactionsToday, transactionsPendingApproval] = await Promise.all([
    TransactionModel.countDocuments({
      tenantId,
      createdAt: { $gte: todayStart },
    }),
    TransactionModel.countDocuments({
      tenantId,
      status: TRANSACTION_STATUSES.PENDING_APPROVAL,
    }),
  ])

  // ── 4. Chart data — group by date × type ─────────────────────────────────
  const chartRaw = await TransactionModel.aggregate([
    {
      $match: {
        tenantId,
        createdAt: { $gte: periodStart },
        status: { $nin: ['reversed', 'rejected'] },
      },
    },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%b %d', date: '$createdAt' } },
          type: '$type',
        },
        count: { $sum: 1 },
      },
    },
    {
      $group: {
        _id: '$_id.date',
        rawDate: { $first: { $dateToString: { format: '%Y-%m-%d', date: new Date() } } },
        stockIn: {
          $sum: { $cond: [{ $eq: ['$_id.type', 'STOCK_IN'] }, '$count', 0] },
        },
        stockOut: {
          $sum: { $cond: [{ $eq: ['$_id.type', 'STOCK_OUT'] }, '$count', 0] },
        },
        adjustments: {
          $sum: {
            $cond: [
              { $in: ['$_id.type', ['ADJUSTMENT', 'DAMAGED']] },
              '$count',
              0,
            ],
          },
        },
      },
    },
    { $sort: { _id: 1 } },
    { $limit: periodDays },
    {
      $project: {
        _id: 0,
        date: '$_id',
        stockIn: 1,
        stockOut: 1,
        adjustments: 1,
      },
    },
  ])
  const chartData: ChartDataPoint[] = chartRaw

  // ── 5. Stock alerts (low + out of stock, most critical first) ─────────────
  const alertsRaw = await ProductModel.aggregate([
    { $match: { tenantId, status: 'active', deletedAt: null } },
    { $addFields: { totalQty: { $sum: '$warehouseStock.quantity' } } },
    {
      $match: {
        $or: [
          { totalQty: 0 },
          { $expr: { $lte: ['$totalQty', '$reorderPoint'] } },
        ],
      },
    },
    {
      $project: {
        _id: 1,
        name: 1,
        sku: 1,
        totalQty: 1,
        alertStatus: {
          $cond: [{ $eq: ['$totalQty', 0] }, 'Out of Stock', 'Low Stock'],
        },
      },
    },
    { $sort: { totalQty: 1 } },
    { $limit: 10 },
  ])
  const stockAlerts: StockAlert[] = alertsRaw.map((a) => ({
    id: String(a._id),
    name: a.name as string,
    sku: a.sku as string,
    status: a.alertStatus as 'Out of Stock' | 'Low Stock',
  }))

  // ── 6. Recent transactions ────────────────────────────────────────────────
  const recentRaw = await TransactionModel.find(
    { tenantId },
    { type: 1, productName: 1, performedBy: 1, quantity: 1, _id: 1 },
  )
    .sort({ createdAt: -1 })
    .limit(6)
    .lean()
  const recentTransactions: RecentTransaction[] = recentRaw.map((t) => ({
    id: String(t._id),
    type: t.type as string,
    product: t.productName as string,
    user: t.performedBy as string,
    qty:
      ['STOCK_OUT', 'DAMAGED', 'RETURN_OUT'].includes(t.type as string)
        ? -(t.quantity as number)
        : (t.quantity as number),
  }))

  // ── 7. Warehouse utilization ──────────────────────────────────────────────
  // Compute total stock quantity per warehouse, normalize against capacityUnits
  const warehouseStockAgg = await ProductModel.aggregate([
    { $match: { tenantId, status: 'active', deletedAt: null } },
    { $unwind: '$warehouseStock' },
    { $match: { 'warehouseStock.quantity': { $gt: 0 } } },
    {
      $group: {
        _id: '$warehouseStock.warehouseId',
        totalQty: { $sum: '$warehouseStock.quantity' },
      },
    },
  ])

  const qtyByWarehouse = new Map<string, number>(
    warehouseStockAgg.map((w) => [String(w._id), w.totalQty as number]),
  )

  const warehouses = await WarehouseModel.find(
    { tenantId, status: 'active', deletedAt: null },
    { _id: 1, name: 1, capacityUnits: 1 },
  ).lean()

  const allQtys = [...qtyByWarehouse.values()]
  const maxQty = allQtys.length > 0 ? Math.max(...allQtys) : 1

  const warehouseUtilization: WarehouseUtilization[] = warehouses.map((wh) => {
    const whId = String(wh._id)
    const qty = qtyByWarehouse.get(whId) ?? 0
    let pct: number
    if ((wh as { capacityUnits?: number }).capacityUnits) {
      pct = Math.min(100, Math.round((qty / ((wh as { capacityUnits?: number }).capacityUnits!)) * 100))
    } else {
      // Relative utilization: normalize against the busiest warehouse
      pct = maxQty > 0 ? Math.round((qty / maxQty) * 100) : 0
    }
    return { id: whId, name: wh.name as string, pct }
  })

  return {
    stats: {
      totalValueFormatted: formatCompact(totalValueCents, currency),
      totalValueTrend: trendStr,
      totalValueTrendPositive: trendPositive,
      activeProducts,
      lowStockCount,
      outOfStockCount,
      transactionsToday,
      transactionsPendingApproval,
    },
    chartData,
    stockAlerts,
    recentTransactions,
    warehouseUtilization,
  }
}
