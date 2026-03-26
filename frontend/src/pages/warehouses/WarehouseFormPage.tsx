import { useMemo } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

export default function WarehouseFormPage() {
  const routerState = useRouterState()
  const isEditMode = useMemo(
    () => /\/warehouses\/.+\/edit$/.test(routerState.location.pathname),
    [routerState.location.pathname],
  )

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
        <h1 className="text-display-sm font-bold text-gray-900">
          {isEditMode ? 'Edit Warehouse' : 'Add Warehouse'}
        </h1>
        <p className="text-body-md text-gray-500 mt-1">
          Route scaffold for form-template flow. Full warehouse form sections will be migrated here from modal flows.
        </p>
      </div>

      <section className="bg-white rounded-card shadow-level-1 p-6 space-y-4">
        <h2 className="text-heading-sm font-semibold text-gray-900">Warehouse Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input className="input-field" placeholder="Warehouse name" />
          <input className="input-field" placeholder="Warehouse code" />
          <input className="input-field" placeholder="Type" />
          <input className="input-field" placeholder="Capacity" />
          <input className="input-field md:col-span-2" placeholder="Location" />
        </div>
      </section>

      <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-3 rounded-card shadow-level-1 flex items-center justify-between">
        <Link to="/warehouses" className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center">
          Cancel
        </Link>
        <div className="flex items-center gap-2">
          <button className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors">Save Draft</button>
          <button className="h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors">Save Warehouse</button>
        </div>
      </div>
    </div>
  )
}
