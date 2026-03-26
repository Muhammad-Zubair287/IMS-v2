import { CreditCard, FileText, BarChart3 } from 'lucide-react'

export default function BillingPage() {
  return (
    <div className="px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">Billing & Subscription</h1>
        <p className="text-body-md text-gray-500 mt-0.5">
          View your current plan, usage, invoices, and payment details.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <section className="bg-white rounded-card shadow-level-1 p-6 xl:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <CreditCard className="w-5 h-5 text-accent" />
            <h2 className="text-heading-sm font-semibold text-gray-900">Current Plan</h2>
          </div>
          <p className="text-body-md text-gray-600">
            Billing management is being wired to live subscription data. This page already reserves the final
            layout and route so account navigation remains consistent.
          </p>
        </section>

        <section className="bg-white rounded-card shadow-level-1 p-6">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-5 h-5 text-accent" />
            <h2 className="text-heading-sm font-semibold text-gray-900">Usage</h2>
          </div>
          <p className="text-body-md text-gray-600">Usage meters will appear here once billing APIs are connected.</p>
        </section>
      </div>

      <section className="bg-white rounded-card shadow-level-1 p-6">
        <div className="flex items-center gap-2 mb-3">
          <FileText className="w-5 h-5 text-accent" />
          <h2 className="text-heading-sm font-semibold text-gray-900">Invoices</h2>
        </div>
        <p className="text-body-md text-gray-600">Invoice history will be listed here with PDF downloads.</p>
      </section>
    </div>
  )
}
