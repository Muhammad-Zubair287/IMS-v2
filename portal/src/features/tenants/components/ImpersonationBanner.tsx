import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowLeft } from 'lucide-react'

interface Props {
  tenantName: string
  expiresAt: string
  onExit: () => void
}

function formatRemaining(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
}

/**
 * Full-width sticky purple banner shown during impersonation sessions.
 * Cannot be dismissed — must explicitly return to platform admin.
 */
export function ImpersonationBanner({ tenantName, expiresAt, onExit }: Props) {
  const expiry = useMemo(() => new Date(expiresAt).getTime(), [expiresAt])
  const [remaining, setRemaining] = useState(() => Math.max(0, expiry - Date.now()))

  useEffect(() => {
    const interval = window.setInterval(() => {
      const next = Math.max(0, expiry - Date.now())
      setRemaining(next)
      if (next <= 0) {
        window.clearInterval(interval)
      }
    }, 1000)

    return () => window.clearInterval(interval)
  }, [expiry])

  return (
    <div className="fixed left-0 right-0 top-0 z-50 flex items-center justify-between bg-accent px-4 py-2.5 text-white shadow-lg">
      <div className="flex items-center gap-2 text-sm">
        <AlertTriangle className="h-4 w-4 shrink-0 text-purple-200" />
        <span>
          <strong>Impersonation active:</strong> You are viewing as <strong className="text-purple-100">{tenantName}</strong>. All actions are logged.
        </span>
        <span className="rounded bg-white/15 px-2 py-0.5 text-xs font-semibold tabular-nums">{formatRemaining(remaining)}</span>
      </div>
      <button
        onClick={onExit}
        className="whitespace-nowrap rounded-lg bg-white/20 px-3 py-1 text-sm font-medium text-white transition-colors hover:bg-white/30"
      >
        <span className="inline-flex items-center gap-1.5">
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Platform Admin
        </span>
      </button>
    </div>
  )
}
