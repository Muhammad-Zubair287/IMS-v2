/**
 * Empty state component shown when a list/table has no data.
 * Use in data-dependent components to show contextual empty messaging.
 *
 * @example
 * {products.length === 0 ? (
 *   <EmptyState
 *     title="No products"
 *     description="You haven't added any products yet."
 *     action={{ label: 'Add Product', onClick: openModal }}
 *   />
 * ) : (
 *   <ProductTable products={products} />
 * )}
 */

import { Plus } from 'lucide-react'

interface Action {
  label: string
  onClick: () => void
  variant?: 'primary' | 'secondary'
}

interface EmptyStateProps {
  title: string
  description?: string
  icon?: React.ReactNode
  action?: Action
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6">
      {/* Icon container */}
      {icon ? (
        <div className="mb-4">{icon}</div>
      ) : (
        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
          <Plus className="w-8 h-8 text-gray-400" />
        </div>
      )}

      {/* Title */}
      <h3 className="text-heading-md font-semibold text-gray-900 mb-2">
        {title}
      </h3>

      {/* Description */}
      {description && (
        <p className="text-body-md text-gray-600 mb-6 max-w-sm text-center">
          {description}
        </p>
      )}

      {/* Action button */}
      {action && (
        <button
          onClick={action.onClick}
          className={`
            flex items-center gap-2 px-4 py-2 rounded-btn
            font-semibold text-label-lg transition-colors
            ${
              action.variant === 'secondary'
                ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                : 'bg-accent text-white hover:bg-accent-hover'
            }
          `}
        >
          <Plus className="w-4 h-4" />
          {action.label}
        </button>
      )}
    </div>
  )
}
