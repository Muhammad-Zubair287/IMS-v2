import { useMemo } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

export default function ProductFormPage() {
  const routerState = useRouterState()
  const isEditMode = useMemo(() => /\/products\/.+\/edit$/.test(routerState.location.pathname), [routerState.location.pathname])

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-label-md text-gray-500 hover:text-accent transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Products
      </Link>

      <div className="bg-white rounded-card shadow-level-1 p-6">
        <h1 className="text-display-sm font-bold text-gray-900">
          {isEditMode ? 'Edit Product' : 'Add New Product'}
        </h1>
        <p className="text-body-md text-gray-500 mt-1">
          Route scaffold for form-template flow. Full field sections will be migrated here from modal forms.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <section className="xl:col-span-2 bg-white rounded-card shadow-level-1 p-6 space-y-4">
          <h2 className="text-heading-sm font-semibold text-gray-900">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input className="input-field" placeholder="Product name" />
            <input className="input-field" placeholder="SKU" />
            <input className="input-field" placeholder="Category" />
            <input className="input-field" placeholder="Unit of measure" />
          </div>
        </section>

        <aside className="bg-white rounded-card shadow-level-1 p-6">
          <h2 className="text-heading-sm font-semibold text-gray-900 mb-3">Preview</h2>
          <p className="text-body-md text-gray-600">Live preview panel placeholder.</p>
        </aside>
      </div>

      <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-3 rounded-card shadow-level-1 flex items-center justify-between">
        <Link to="/products" className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center">
          Cancel
        </Link>
        <div className="flex items-center gap-2">
          <button className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 hover:bg-gray-50 transition-colors">Save Draft</button>
          <button className="h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors">Save Product</button>
        </div>
      </div>
    </div>
  )
}
