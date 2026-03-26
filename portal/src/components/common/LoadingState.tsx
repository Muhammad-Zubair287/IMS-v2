interface LoadingStateProps {
  message?: string
}

export function LoadingState({ message = 'Loading...' }: LoadingStateProps) {
  return (
    <div className="flex h-64 items-center justify-center text-sm text-gray-500">
      {message}
    </div>
  )
}
