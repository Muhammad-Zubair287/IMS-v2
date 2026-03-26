import { useState, useEffect } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { Eye, EyeOff, CheckCircle2, X } from 'lucide-react'
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/features/auth/schema'
import { useResetPassword } from '@/features/auth/hooks/useAuth'

// ── Password strength computation ────────────────────────────────────────────
type StrengthLevel = 'weak' | 'fair' | 'good' | 'strong'

const STRENGTH_CONFIG: Record<StrengthLevel, { label: string; color: string; bars: number }> = {
  weak:   { label: 'Weak',   color: 'bg-danger',   bars: 1 },
  fair:   { label: 'Fair',   color: 'bg-warning',  bars: 2 },
  good:   { label: 'Good',   color: 'bg-accent',   bars: 3 },
  strong: { label: 'Strong', color: 'bg-success',  bars: 4 },
}

function computeStrength(password: string): StrengthLevel | null {
  if (!password) return null
  let score = 0
  if (password.length >= 8)  score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  if (score <= 2) return 'weak'
  if (score === 3) return 'fair'
  if (score === 4) return 'good'
  return 'strong'
}

// ── PasswordStrengthMeter ─────────────────────────────────────────────────────
function PasswordStrengthMeter({ password }: { password: string }) {
  const level = computeStrength(password)
  if (!level) return null
  const { label, color, bars } = STRENGTH_CONFIG[level]

  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className={[
              'h-1 flex-1 rounded-full transition-all duration-300',
              n <= bars ? color : 'bg-gray-200',
            ].join(' ')}
          />
        ))}
      </div>
      <p className="text-[12px] text-gray-500">
        Strength: <span className="font-semibold text-gray-700">{label}</span>
      </p>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ResetPasswordPage() {
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [succeeded, setSucceeded] = useState(false)
  const { mutate: resetPassword, isPending } = useResetPassword()

  // Get token from query string without TanStack Router validateSearch
  // (page is public, no auth guard, so we read URLSearchParams directly)
  const token = new URLSearchParams(window.location.search).get('token') ?? ''

  // Auto-dismiss toast after 4 seconds
  useEffect(() => {
    if (!toastMsg) return
    const t = setTimeout(() => setToastMsg(null), 4000)
    return () => clearTimeout(t)
  }, [toastMsg])

  // Auto-redirect to login 3 s after success
  useEffect(() => {
    if (!succeeded) return
    const t = setTimeout(() => { window.location.href = '/login' }, 3000)
    return () => clearTimeout(t)
  }, [succeeded])

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema) as Resolver<ResetPasswordFormValues>,
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  const newPasswordValue = watch('newPassword')

  const onSubmit = (values: ResetPasswordFormValues) => {
    if (!token) {
      setToastMsg('The reset link is invalid. Please request a new one.')
      return
    }
    resetPassword({ token, newPassword: values.newPassword }, {
      onSuccess: () => setSucceeded(true),
      onError: (err: unknown) => {
        const e = err as { response?: { data?: { error?: { message?: string } } } }
        setToastMsg(e?.response?.data?.error?.message ?? 'Something went wrong. Please try again.')
      },
    })
  }

  /* ── Invalid / missing token ─────────────────────────────────────────── */
  if (!token) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="w-full max-w-[400px] text-center">
          <div className="flex items-center gap-2 mb-10 justify-center">
            <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center">
              <span className="text-white text-sm font-bold">IMS</span>
            </div>
            <span className="text-[#0F2544] text-[18px] font-semibold">IMS V2</span>
          </div>
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-5">
            <X className="w-7 h-7 text-danger" />
          </div>
          <h2 className="text-[28px] font-bold text-[#111827] mb-2">Invalid reset link</h2>
          <p className="text-[14px] text-[#6B7280] mb-8">
            This link is invalid or has already been used. Please request a new one.
          </p>
          <Link
            to="/forgot-password"
            className="inline-block w-full h-11 rounded-btn text-label-lg font-medium text-white bg-accent hover:bg-accent-hover transition-all flex items-center justify-center"
          >
            Request new reset link
          </Link>
        </div>
      </div>
    )
  }

  /* ── Success state ───────────────────────────────────────────────────── */
  if (succeeded) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="w-full max-w-[400px] text-center">
          <div className="flex items-center gap-2 mb-10 justify-center">
            <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center">
              <span className="text-white text-sm font-bold">IMS</span>
            </div>
            <span className="text-[#0F2544] text-[18px] font-semibold">IMS V2</span>
          </div>
          <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-7 h-7 text-success" />
          </div>
          <h2 className="text-[28px] font-bold text-[#111827] mb-2">Password reset!</h2>
          <p className="text-[14px] text-[#6B7280] mb-8">
            Your password has been updated. Redirecting you to sign in…
          </p>
          <Link
            to="/login"
            className="inline-block w-full h-11 rounded-btn text-label-lg font-medium text-white bg-accent hover:bg-accent-hover transition-all flex items-center justify-center"
          >
            Sign in now
          </Link>
        </div>
      </div>
    )
  }

  /* ── Form ─────────────────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-10">
          <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center">
            <span className="text-white text-sm font-bold">IMS</span>
          </div>
          <span className="text-[#0F2544] text-[18px] font-semibold">IMS V2</span>
        </div>

        <h2 className="text-[28px] font-bold text-[#111827] mb-1">Set new password</h2>
        <p className="text-[14px] text-[#6B7280] mb-8">
          Choose a strong password to protect your account.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col">
          {/* New password */}
          <div className="mb-5">
            <label htmlFor="newPassword" className="block text-label-md font-semibold text-gray-700 mb-1.5">
              New password
            </label>
            <div className="relative">
              <input
                id="newPassword"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••"
                disabled={isPending}
                {...register('newPassword')}
                className={[
                  'w-full h-10 px-4 pr-11 rounded-btn border bg-white text-body-lg text-gray-900',
                  'placeholder:text-gray-400',
                  'transition-colors duration-150',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:border-accent',
                  'disabled:bg-page-bg disabled:text-gray-400 disabled:cursor-not-allowed',
                  errors.newPassword
                    ? 'border-danger focus-visible:ring-danger/20 focus-visible:border-danger'
                    : 'border-gray-300 hover:border-gray-400',
                ].join(' ')}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={showNew ? 'Hide password' : 'Show password'}
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {/* Strength meter */}
            <PasswordStrengthMeter password={newPasswordValue} />
            <p className="mt-1 text-label-sm text-danger min-h-[16px]">
              {errors.newPassword?.message ?? ''}
            </p>
          </div>

          {/* Confirm password */}
          <div className="mb-7">
            <label htmlFor="confirmPassword" className="block text-label-md font-semibold text-gray-700 mb-1.5">
              Confirm password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••"
                disabled={isPending}
                {...register('confirmPassword')}
                className={[
                  'w-full h-10 px-4 pr-11 rounded-btn border bg-white text-body-lg text-gray-900',
                  'placeholder:text-gray-400',
                  'transition-colors duration-150',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:border-accent',
                  'disabled:bg-page-bg disabled:text-gray-400 disabled:cursor-not-allowed',
                  errors.confirmPassword
                    ? 'border-danger focus-visible:ring-danger/20 focus-visible:border-danger'
                    : 'border-gray-300 hover:border-gray-400',
                ].join(' ')}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="mt-1 text-label-sm text-danger min-h-[16px]">
              {errors.confirmPassword?.message ?? ''}
            </p>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className={[
              'w-full h-11 rounded-btn text-label-lg font-medium text-white',
              'bg-accent hover:bg-accent-hover active:bg-[#1E40AF] active:scale-[0.98]',
              'transition-all duration-150',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-mid focus-visible:ring-offset-2',
              'disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed disabled:scale-100',
              'flex items-center justify-center gap-2',
            ].join(' ')}
          >
            {isPending ? (
              <>
                <svg className="animate-spin w-5 h-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <span>Resetting…</span>
              </>
            ) : (
              'Reset password'
            )}
          </button>
        </form>
      </div>

      {/* ── Bottom-right toast ─────────────────────────────────────────── */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-start gap-3 max-w-sm bg-white border border-gray-200 shadow-lg rounded-lg px-4 py-3">
          <p className="text-[14px] text-gray-800 flex-1">{toastMsg}</p>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-gray-400 hover:text-gray-600 transition-colors mt-0.5 flex-shrink-0"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
