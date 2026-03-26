import { useToastStore } from '@/hooks/useToast'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

const ICON_MAP = {
  success: <CheckCircle className="w-5 h-5 text-green-600" />,
  error: <AlertCircle className="w-5 h-5 text-red-600" />,
  warning: <AlertTriangle className="w-5 h-5 text-amber-600" />,
  info: <Info className="w-5 h-5 text-blue-600" />,
}

const BG_CLASS_MAP = {
  success: 'bg-green-50 border-green-200',
  error: 'bg-red-50 border-red-200',
  warning: 'bg-amber-50 border-amber-200',
  info: 'bg-blue-50 border-blue-200',
}

const TEXT_CLASS_MAP = {
  success: 'text-green-800',
  error: 'text-red-800',
  warning: 'text-amber-800',
  info: 'text-blue-800',
}

/**
 * Toast container component that renders all active toasts.
 * Place this in your root layout or main App component (e.g., after RouterProvider in main.tsx).
 *
 * All toasts auto-dismiss after their duration expires.
 * Clicking the X button manually dismisses a toast.
 */
export function ToastContainer() {
  const toasts = useToastStore((state) => state.toasts)
  const removeToast = useToastStore((state) => state.removeToast)

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`
            flex items-start gap-3 px-4 py-3 rounded-card border
            ${BG_CLASS_MAP[toast.type]}
            animate-slide-up shadow-level-2
          `}
          role="alert"
        >
          <div className="flex-shrink-0 mt-0.5">{ICON_MAP[toast.type]}</div>
          <p className={`text-body-md flex-1 ${TEXT_CLASS_MAP[toast.type]}`}>
            {toast.message}
          </p>
          <button
            onClick={() => removeToast(toast.id)}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
