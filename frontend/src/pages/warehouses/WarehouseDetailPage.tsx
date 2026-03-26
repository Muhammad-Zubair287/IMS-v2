import { Link, useRouterState } from '@tanstack/react-router'
import { ArrowLeft, Warehouse, BarChart3, Package, Users } from 'lucide-react'

export default function WarehouseDetailPage() {
  const { location } = useRouterState()
  const warehouseId = location.pathname.split('/')[2] ?? 'unknown'

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <Link
        to="/warehouses"
        className="inline-flex items-center gap-1.5 text-label-md text-gray-500 hover:text-accent transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Warehouses
      </Link>

      <div className="bg-white rounded-card shadow-level-1 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-display-sm font-bold text-gray-900">Warehouse Detail</h1>
            <p className="text-body-md text-gray-500 mt-1">
              Route scaffold aligned to detail-template flow. Warehouse id: <span className="font-mono tabular-nums">{warehouseId}</span>
            </p>
          </div>
          <Link
            to="/warehouses/:warehouseId/edit"
            params={{ warehouseId }}
            className="h-10 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors inline-flex items-center gap-2"
          >
            Edit Warehouse
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <section className="xl:col-span-2 bg-white rounded-card shadow-level-1 p-6">
          <h2 className="text-heading-sm font-semibold text-gray-900 mb-3">Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-body-md text-gray-700">
            <p className="flex items-center gap-2"><Warehouse className="w-4 h-4 text-accent" />Location and type</p>
            <p className="flex items-center gap-2"><BarChart3 className="w-4 h-4 text-accent" />Capacity and utilization</p>
            <p className="flex items-center gap-2"><Package className="w-4 h-4 text-accent" />Top stocked products</p>
            <p className="flex items-center gap-2"><Users className="w-4 h-4 text-accent" />Assigned team members</p>
          </div>
        </section>

        <aside className="bg-white rounded-card shadow-level-1 p-6">
          <h2 className="text-heading-sm font-semibold text-gray-900 mb-3">Quick Actions</h2>
          <div className="space-y-2">
            <button className="w-full h-9 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors">
              Record Transfer
            </button>
            <button className="w-full h-9 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors">
              Start Stock Take
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
