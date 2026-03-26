import { useState, useEffect } from 'react'
import { useForm, useWatch, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { Eye, EyeOff, Mail, CheckCircle2, X } from 'lucide-react'
import { loginSchema, type LoginFormValues } from '../schema'
import { useLogin } from '../hooks/useAuth'

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const { mutate: login, isPending } = useLogin()

  // Auto-dismiss toast after 4 seconds
  useEffect(() => {
    if (!toastMsg) return
    const t = setTimeout(() => setToastMsg(null), 4000)
    return () => clearTimeout(t)
  }, [toastMsg])

  const {
    register,
    handleSubmit,
    control,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema) as Resolver<LoginFormValues>,
    defaultValues: { email: '', password: '', rememberMe: false },
  })

  const rememberMe = useWatch({ control, name: 'rememberMe' })

  const onSubmit = (values: LoginFormValues) => {
    login({ email: values.email, password: values.password }, {
      onError: (err: unknown) => {
        const e = err as { response?: { data?: { error?: { message?: string } } } }
        setToastMsg(e?.response?.data?.error?.message ?? 'Invalid email or password. Please try again.')
      },
    })
  }

  const onInvalidSubmit = () => {
    setToastMsg('Please enter a valid email and password to continue.')
  }

  return (
    <div className="flex h-screen w-full">
      {/* ── LEFT PANEL — brand panel ── */}
      <div className="hidden lg:flex lg:w-[55%] flex-col justify-between bg-[#0F2544] px-10 py-10">
        {/* Logo — 40px from edges per spec */}
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center">
            <span className="text-white text-sm font-bold">IMS</span>
          </div>
          <span className="text-white text-[18px] font-semibold">IMS V2</span>
        </div>

        {/* Centre content — vertically centred */}
        <div className="flex-1 flex flex-col justify-center pl-0 pr-0">
          {/* Headline: 32px Bold #FFFFFF */}
          <h1 className="text-[32px] font-bold text-white leading-tight mb-8">
            Inventory management<br />that works for you
          </h1>
          {/* Body: 16px #94A3B8 */}
          <p className="text-[16px] text-[#94A3B8] mb-8 leading-relaxed">
            Track every product, manage every warehouse, and automate
            every reorder — from a single powerful platform.
          </p>
          {/* Feature bullets: checkmark icon #2563EB + text 15px #93C5FD */}
          <div className="flex flex-col gap-4">
            {[
              'Real-time stock across all warehouses',
              'Scan-based transactions on any device',
              'Automated low-stock alerts and forecasting',
            ].map((text) => (
              <div key={text} className="flex items-center gap-3">
                <CheckCircle2 className="text-accent w-4 h-4 flex-shrink-0" />
                <span className="text-[15px] text-[#93C5FD]">{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Version: 12px #4B5563, 24px from bottom */}
        <p className="text-[#4B5563] text-[12px]">v2.0.0</p>
      </div>

      {/* ── RIGHT PANEL — form ── */}
      <div className="flex-1 flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-[400px]">
          {/* Mobile logo — spec: "logo at top" when < 1024px */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="h-7 w-7 rounded-md bg-accent flex items-center justify-center">
              <span className="text-white text-xs font-bold">IMS</span>
            </div>
            <span className="text-[#0F2544] text-heading-sm font-semibold">IMS V2</span>
          </div>

          {/* Heading: 28px Bold #111827 */}
          <h2 className="text-[28px] font-bold text-[#111827] mb-1">Welcome back</h2>
          {/* Subtitle: 14px #6B7280, 4px below heading */}
          <p className="text-[14px] text-[#6B7280] mb-8">Sign in to your account</p>

          <form onSubmit={handleSubmit(onSubmit, onInvalidSubmit)} noValidate className="flex flex-col">
            {/* Email — 20px gap below */}
            <div className="mb-5">
              <label htmlFor="email" className="block text-label-md font-semibold text-gray-700 mb-1.5">
                Email address
              </label>
              <div className="relative">
                {/* Left icon: mail 16px #9CA3AF */}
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
                    'border-gray-300 hover:border-gray-400',
                  ].join(' ')}
                />
              </div>
            </div>

            {/* Password — 12px gap below per spec */}
            <div className="mb-3">
              <label htmlFor="password" className="block text-label-md font-semibold text-gray-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  disabled={isPending}
                  {...register('password')}
                  className={[
                    'w-full h-10 px-4 pr-11 rounded-btn border bg-white text-body-lg text-gray-900',
                    'placeholder:text-gray-400',
                    'transition-colors duration-150',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:border-accent',
                    'disabled:bg-page-bg disabled:text-gray-400 disabled:cursor-not-allowed',
                    'border-gray-300 hover:border-gray-400',
                  ].join(' ')}
                />
                {/* Right icon: eye toggle */}
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember me + Forgot password — 28px gap below per spec */}
            <div className="flex items-center justify-between mb-7">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register('rememberMe')}
                  disabled={isPending}
                  className="sr-only peer"
                />
                <span className={[
                  'w-4 h-4 rounded-[4px] border-[1.5px] flex items-center justify-center transition-colors duration-150 flex-shrink-0',
                  rememberMe ? 'bg-accent border-accent' : 'border-gray-300 bg-white',
                ].join(' ')}>
                  {rememberMe && (
                    <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4l3 3 5-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <span className="text-body-md text-gray-700">Remember me for 30 days</span>
              </label>
              {/* Forgot password: 14px #2563EB */}
              <Link to="/forgot-password" className="text-[14px] text-accent hover:underline transition-all">
                Forgot password?
              </Link>
            </div>

            {/* Sign In — 44px height, full width, #2563EB */}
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
                  <span>Signing in…</span>
                </>
              ) : (
                'Sign In'
              )}
            </button>
            {/* SSO divider + button: spec says "Shown only if tenant has SSO configured. Otherwise hidden."
                No SSO check available at login time → not rendered. */}
          </form>

        </div>
      </div>

      {/* ── Toast — spec: "Toast notification bottom-right. Do NOT show errors inline." ── */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-start gap-3 max-w-sm w-full bg-white border border-gray-200 shadow-lg rounded-card px-4 py-3">
          <span className="mt-0.5 flex-shrink-0 text-danger text-lg leading-none">⚠</span>
          <p className="flex-1 text-body-sm text-gray-800">{toastMsg}</p>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
