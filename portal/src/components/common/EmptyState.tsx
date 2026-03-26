interface EmptyStateProps {
  title: string
  description?: string
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-card">
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      {description ? <p className="mt-2 text-sm text-gray-500">{description}</p> : null}
    </div>
  )
}
