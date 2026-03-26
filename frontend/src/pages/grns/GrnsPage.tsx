import { FileDown } from 'lucide-react'
import LockedFeatureCard from '@/components/common/LockedFeatureCard/LockedFeatureCard'
import { FEATURES } from '@/constants/features'
import { useFeature } from '@/hooks/useFeature'
import { useGrns } from '@/features/grns/hooks/useGrns'
import { formatCurrency } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'

export default function GrnsPage() {
  const canUseSupplierFlow = useFeature(FEATURES.SUPPLIER_MANAGEMENT)
  const { data, isLoading, isError } = useGrns({ limit: 50 })
  const currency = useAuthStore((s) => s.user?.currency ?? 'USD')

  if (!canUseSupplierFlow) {
    return (
      <LockedFeatureCard
        feature="Supplier Management"
        requiredTier="growth"
        description="View goods receipt notes and verify receiving outcomes."
      />
    )
  }

  const rows = data?.grnList ?? []

  return (
    <div className="px-8 py-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-display-sm font-bold text-gray-900">GRN History</h1>
        <p className="text-body-md text-gray-500 mt-0.5">Track goods receipt notes and verification status</p>
      </div>

      <div className="bg-white rounded-card shadow-level-1 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">GRN Number</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">PO Number</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Status</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold text-right">Total</th>
                <th className="px-4 py-3 text-label-md text-gray-500 font-semibold">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-body-md text-gray-500">Loading GRNs...</td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-body-md text-danger">Failed to load GRN history.</td>
                </tr>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-body-md text-gray-500">No GRNs found.</td>
                </tr>
              )}
              {!isLoading && !isError && rows.map((grn) => (
                <tr key={grn.grnId} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-label-md font-mono text-accent">{grn.grnNumber}</td>
                  <td className="px-4 py-3 text-body-sm text-gray-700">{grn.poNumber}</td>
                  <td className="px-4 py-3 text-body-sm text-gray-700 capitalize">{grn.status.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 text-body-sm text-right tabular-nums text-gray-900 font-semibold">{formatCurrency(grn.totalCents, currency)}</td>
                  <td className="px-4 py-3 text-body-sm text-gray-600">{grn.receivedDate ? new Date(grn.receivedDate).toLocaleDateString('en-GB') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-label-md text-gray-500 flex items-center gap-2">
        <FileDown className="w-4 h-4" />
        PDF download and verification workflow are available in upcoming detail views.
      </div>
    </div>
  )
}
