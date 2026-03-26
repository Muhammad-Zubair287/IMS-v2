import { cva, type VariantProps } from 'class-variance-authority'

const spinnerVariants = cva('rounded-full border-2 border-gray-200 border-t-accent animate-spin', {
  variants: {
    size: {
      sm: 'w-4 h-4',
      md: 'w-6 h-6',
      lg: 'w-8 h-8',
      xl: 'w-12 h-12',
    },
  },
  defaultVariants: {
    size: 'md',
  },
})

interface LoadingSpinnerProps extends VariantProps<typeof spinnerVariants> {
  label?: string
}

/**
 * Loading spinner component with optional label.
 * Use for indicating loading states in forms, tables, and data fetches.
 *
 * @example
 * <LoadingSpinner size="lg" label="Loading products..." />
 */
export function LoadingSpinner({ size, label }: LoadingSpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={spinnerVariants({ size })} />
      {label && <p className="text-body-md text-gray-600">{label}</p>}
    </div>
  )
}
