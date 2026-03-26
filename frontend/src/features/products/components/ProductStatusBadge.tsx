import type { ProductStatus } from '@/types/product.types'

const STATUS_CONFIG: Record<ProductStatus, { label: string; classes: string }> = {
  active: { label: 'Active', classes: 'bg-success-bg text-success' },
  inactive: { label: 'Inactive', classes: 'bg-gray-100 text-gray-500' },
  discontinued: { label: 'Discontinued', classes: 'bg-danger-bg text-danger' },
}

export function ProductStatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status as ProductStatus] ?? { label: status, classes: 'bg-gray-100 text-gray-500' }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-chip text-label-sm font-medium ${config.classes}`}>
      {config.label}
    </span>
  )
}
