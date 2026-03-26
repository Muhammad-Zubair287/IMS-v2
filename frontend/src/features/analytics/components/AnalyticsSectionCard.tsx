import type { ReactNode } from 'react'

interface AnalyticsSectionCardProps {
  title: string
  description?: string
  children: ReactNode
}

export function AnalyticsSectionCard({ title, description, children }: AnalyticsSectionCardProps) {
  return (
    <div className="bg-white rounded-card shadow-level-1 p-6">
      <h2 className="text-heading-sm font-semibold text-gray-900">{title}</h2>
      {description ? <p className="text-body-sm text-gray-500 mt-1">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </div>
  )
}
