import { ReactNode } from 'react'
import { ChevronUp, ChevronDown } from 'lucide-react'
import { LoadingSpinner } from '../LoadingSpinner/LoadingSpinner'
import { EmptyState } from '../EmptyState/EmptyState'

export interface Column<T> {
  key: keyof T
  label: string
  width?: string
  className?: string
  sortable?: boolean
  render?: (value: T[keyof T], row: T) => ReactNode
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  isLoading?: boolean
  isEmpty?: boolean
  emptyMessage?: string
  onSort?: (key: keyof T, direction: 'asc' | 'desc') => void
  sortKey?: keyof T
  sortDirection?: 'asc' | 'desc'
  rowClassName?: (row: T) => string
  onRowClick?: (row: T) => void
  keyExtractor?: (row: T, index: number) => string
}

/**
 * Reusable data table component with sorting, loading, and empty states.
 * Handles common table patterns across the app.
 *
 * @example
 * <DataTable
 *   columns={[
 *     { key: 'name', label: 'Product Name', sortable: true },
 *     { key: 'sku', label: 'SKU' },
 *     { key: 'quantity', label: 'Qty', render: (v) => v.toFixed(0) },
 *   ]}
 *   data={products}
 *   isLoading={loading}
 *   onSort={handleSort}
 * />
 */
export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  isLoading = false,
  isEmpty = false,
  emptyMessage = 'No data to display',
  onSort,
  sortKey,
  sortDirection,
  rowClassName,
  onRowClick,
  keyExtractor,
}: DataTableProps<T>) {
  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <LoadingSpinner label="Loading..." />
      </div>
    )
  }

  // Empty state
  if (isEmpty || data.length === 0) {
    return <EmptyState title={emptyMessage} />
  }

  const handleSort = (key: keyof T) => {
    if (!onSort) return
    const direction = sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc'
    onSort(key, direction)
  }

  return (
    <div className="overflow-x-auto rounded-card border border-gray-200">
      <table className="w-full">
        {/* Header */}
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            {columns.map((column) => (
              <th
                key={String(column.key)}
                className={`px-6 py-3 text-left text-label-md font-semibold text-gray-700 ${column.className || ''} ${column.width || ''}`}
              >
                {column.sortable && onSort ? (
                  <button
                    onClick={() => handleSort(column.key)}
                    className="flex items-center gap-2 hover:text-gray-900"
                  >
                    {column.label}
                    {sortKey === column.key && (
                      <>
                        {sortDirection === 'asc' ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </>
                    )}
                  </button>
                ) : (
                  column.label
                )}
              </th>
            ))}
          </tr>
        </thead>

        {/* Body */}
        <tbody>
          {data.map((row, index) => (
            <tr
              key={keyExtractor ? keyExtractor(row, index) : index}
              className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                onRowClick ? 'cursor-pointer' : ''
              } ${rowClassName ? rowClassName(row) : ''}`}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((column) => (
                <td
                  key={String(column.key)}
                  className={`px-6 py-4 text-body-md text-gray-700 ${column.className || ''}`}
                >
                  {column.render
                    ? column.render(row[column.key], row)
                    : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
