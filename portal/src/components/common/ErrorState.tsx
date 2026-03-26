interface ErrorStateProps {
  message: string
}

export function ErrorState({ message }: ErrorStateProps) {
  return (
    <div className="rounded-xl border border-danger/20 bg-red-50 p-8 text-center shadow-card">
      <p className="text-sm text-danger">{message}</p>
    </div>
  )
}
