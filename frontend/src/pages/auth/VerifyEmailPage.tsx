import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { CheckCircle2, XCircle, Mail } from 'lucide-react'
import { useVerifyEmail, useResendVerification } from '@/features/auth/hooks/useAuth'

function getSearchParams() {
  const params = new URLSearchParams(window.location.search)
  return {
    token: params.get('token') ?? '',
    email: params.get('email') ?? '',
  }
}

export default function VerifyEmailPage() {
  const { token, email } = useMemo(getSearchParams, [])
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [resendEmail, setResendEmail] = useState(email)
  const [devVerificationUrl, setDevVerificationUrl] = useState<string | null>(null)

  const verifyEmailMutation = useVerifyEmail()
  const resendMutation = useResendVerification()

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('Verification link is missing or invalid. Request a new verification email below.')
      return
    }

    setStatus('verifying')
    verifyEmailMutation.mutate(
      { token, email: email || undefined },
      {
        onSuccess: (data) => {
          setStatus('success')
          setMessage(data.message)
        },
        onError: (err: unknown) => {
          const e = err as { response?: { data?: { error?: { message?: string } } } }
          setStatus('error')
          setMessage(e?.response?.data?.error?.message ?? 'Unable to verify email. Please request another verification email.')
        },
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, email])

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-10">
          <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center">
            <span className="text-white text-sm font-bold">IMS</span>
          </div>
          <span className="text-[#0F2544] text-[18px] font-semibold">IMS V2</span>
        </div>

        {status === 'verifying' && (
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            <h2 className="text-[28px] font-bold text-[#111827] mb-2">Verifying your email</h2>
            <p className="text-[14px] text-[#6B7280]">Please wait a moment...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-50">
              <CheckCircle2 className="h-7 w-7 text-success" />
            </div>
            <h2 className="text-[28px] font-bold text-[#111827] mb-2">Email verified</h2>
            <p className="text-[14px] text-[#6B7280] mb-8">{message}</p>
            <Link
              to="/login"
              className="inline-flex w-full h-11 items-center justify-center rounded-btn bg-accent text-label-lg font-medium text-white hover:bg-accent-hover transition-colors"
            >
              Continue to sign in
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div>
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
                <XCircle className="h-7 w-7 text-danger" />
              </div>
              <h2 className="text-[28px] font-bold text-[#111827] mb-2">Verification failed</h2>
              <p className="text-[14px] text-[#6B7280]">{message}</p>
            </div>

            <div className="rounded-card border border-gray-200 p-4">
              <label htmlFor="resend-email" className="block text-label-md font-semibold text-gray-700 mb-1.5">
                Email address
              </label>
              <div className="relative mb-3">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                <input
                  id="resend-email"
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  className="w-full h-10 pl-10 pr-4 rounded-btn border border-gray-300 bg-white text-body-lg text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:border-accent"
                  placeholder="you@company.com"
                />
              </div>
              <button
                type="button"
                disabled={!resendEmail || resendMutation.isPending}
                onClick={() => {
                  setDevVerificationUrl(null)
                  resendMutation.mutate(resendEmail, {
                    onSuccess: (data) => {
                      setMessage(data.message)
                      setDevVerificationUrl(data.devVerificationUrl ?? null)
                    },
                    onError: (err: unknown) => {
                      const e = err as { response?: { data?: { error?: { message?: string } } } }
                      setMessage(e?.response?.data?.error?.message ?? 'Unable to resend verification email right now.')
                    },
                  })
                }}
                className="w-full h-10 rounded-btn bg-accent text-white text-label-md font-semibold hover:bg-accent-hover transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {resendMutation.isPending ? 'Sending...' : 'Resend verification email'}
              </button>
            </div>

            {resendMutation.isSuccess && (
              <p className="mt-3 text-center text-[14px] text-gray-600">{message}</p>
            )}

            {devVerificationUrl && (
              <a
                href={devVerificationUrl}
                className="mt-3 inline-flex w-full h-10 items-center justify-center rounded-btn border border-amber-300 bg-amber-50 text-label-md font-medium text-amber-800 hover:bg-amber-100 transition-colors"
              >
                Open Dev Verification Link
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
