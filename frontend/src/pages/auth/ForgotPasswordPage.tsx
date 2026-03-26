import { useState, useEffect } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { Mail, CheckCircle2, ArrowLeft, X } from 'lucide-react'
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/features/auth/schema'
import { useForgotPassword } from '@/features/auth/hooks/useAuth'

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false)
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const { mutate: forgotPassword, isPending } = useForgotPassword()

  // Auto-dismiss toast after 4 seconds
  useEffect(() => {
    if (!toastMsg) return
    const t = setTimeout(() => setToastMsg(null), 4000)
    return () => clearTimeout(t)
  }, [toastMsg])

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema) as Resolver<ForgotPasswordFormValues>,
    defaultValues: { email: '' },
  })

  const onSubmit = (values: ForgotPasswordFormValues) => {
    forgotPassword(values.email, {
      onSuccess: (result) => {
        setDevResetUrl(result.devResetUrl ?? null)
        setSubmitted(true)
      },
      onError: (err: unknown) => {
        const e = err as { response?: { data?: { error?: { message?: string } } } }
        setToastMsg(e?.response?.data?.error?.message ?? 'Something went wrong. Please try again.')
      },
    })
  }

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

        {submitted ? (
          /* ── Success State ─────────────────────────────────────────── */
          <div className="flex flex-col items-center text-center py-4">
            <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center mb-5">
              <CheckCircle2 className="w-7 h-7 text-success" />
            </div>
            <h2 className="text-[28px] font-bold text-[#111827] mb-2">Check your email</h2>
            <p className="text-[14px] text-[#6B7280] mb-1">
              We sent a password reset link to
            </p>
            <p className="text-[14px] font-semibold text-[#111827] mb-8">
              {getValues('email')}
            </p>

            {/* Dev-only: show a direct clickable link since there is no real email */}
            {devResetUrl && (
              <div className="w-full mb-6 p-3 rounded-lg border border-amber-200 bg-amber-50 text-left">
                <p className="text-[12px] font-semibold text-amber-700 mb-1.5">DEV MODE — no email sent</p>
                <p className="text-[12px] text-amber-600 mb-2">Click the link below to reset your password:</p>
                <a
                  href={devResetUrl}
                  className="text-[13px] text-accent font-medium break-all hover:underline"
                >
                  Reset my password &rarr;
                </a>
              </div>
            )}

            <p className="text-[13px] text-[#9CA3AF] mb-8">
              Didn&apos;t receive it? Check your spam folder, or{' '}
              <button
                type="button"
                className="text-accent hover:underline font-medium"
                onClick={() => setSubmitted(false)}
              >
                try again
              </button>
              .
            </p>
            <Link
              to="/login"
              className="flex items-center gap-2 text-[14px] text-accent hover:underline transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to sign in
            </Link>
          </div>
        ) : (
          /* ── Form State ────────────────────────────────────────────── */
          <>
            <h2 className="text-[28px] font-bold text-[#111827] mb-1">Reset your password</h2>
            <p className="text-[14px] text-[#6B7280] mb-8">
              Enter your email and we&apos;ll send you a reset link.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col">
              <div className="mb-5">
                <label htmlFor="email" className="block text-label-md font-semibold text-gray-700 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    disabled={isPending}
                    {...register('email')}
                    className={[
                      'w-full h-10 pl-10 pr-4 rounded-btn border bg-white text-body-lg text-gray-900',
                      'placeholder:text-gray-400 placeholder:text-body-md',
                      'transition-colors duration-150',
                      'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:border-accent',
                      'disabled:bg-page-bg disabled:text-gray-400 disabled:cursor-not-allowed',
                      errors.email
                        ? 'border-danger focus-visible:ring-danger/20 focus-visible:border-danger'
                        : 'border-gray-300 hover:border-gray-400',
                    ].join(' ')}
                  />
                </div>
                <p className="mt-1 text-label-sm text-danger min-h-[16px]">
                  {errors.email?.message ?? ''}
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
                    <span>Sending…</span>
                  </>
                ) : (
                  'Send reset link'
                )}
              </button>
            </form>

            <div className="mt-8 flex justify-center">
              <Link
                to="/login"
                className="flex items-center gap-2 text-[14px] text-accent hover:underline transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to sign in
              </Link>
            </div>
          </>
        )}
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
