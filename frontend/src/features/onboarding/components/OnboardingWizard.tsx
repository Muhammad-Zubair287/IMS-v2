import { useState } from 'react'
import { useForm, FormProvider, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, ArrowLeft, Rocket } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { accountStepSchema, organisationStepSchema, planStepSchema } from '../schema'
import type { OnboardingFormState, OnboardingStep, ApiErrorResponse } from '../types'
import { useRegister } from '../hooks/useOnboarding'
import StepAccount from './StepAccount'
import StepOrganisation from './StepOrganisation'
import StepPlan from './StepPlan'

const STEPS: { id: OnboardingStep; label: string }[] = [
  { id: 'account', label: 'Account' },
  { id: 'organisation', label: 'Organisation' },
  { id: 'plan', label: 'Plan' },
]

const STEP_RESOLVERS: Record<OnboardingStep, Resolver<OnboardingFormState>> = {
  account: zodResolver(accountStepSchema) as unknown as Resolver<OnboardingFormState>,
  organisation: zodResolver(organisationStepSchema) as unknown as Resolver<OnboardingFormState>,
  plan: zodResolver(planStepSchema) as unknown as Resolver<OnboardingFormState>,
}

const DEFAULT_VALUES: OnboardingFormState = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
  orgName: '',
  industryType: '',
  timezone: 'Europe/London',
  currency: 'GBP',
  tier: 'starter',
}

const STEP_TITLES: Record<OnboardingStep, { heading: string; sub: string }> = {
  account: { heading: 'Create your account', sub: 'Enter your personal details to get started' },
  organisation: { heading: 'Your organisation', sub: 'Tell us about your business' },
  plan: { heading: 'Choose your plan', sub: 'Start free — upgrade any time' },
}

export default function OnboardingWizard() {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('account')
  const [done, setDone] = useState(false)
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [devVerificationUrl, setDevVerificationUrl] = useState<string | null>(null)
  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep)

  const methods = useForm<OnboardingFormState>({
    resolver: STEP_RESOLVERS[currentStep],
    defaultValues: DEFAULT_VALUES,
    mode: 'onTouched',
  })

  const { mutate: register, isPending, error } = useRegister()

  const apiError = error as ApiErrorResponse | null

  const handleNext = methods.handleSubmit(() => {
    methods.clearErrors()
    if (currentStep === 'account') setCurrentStep('organisation')
    else if (currentStep === 'organisation') setCurrentStep('plan')
    else {
      // Final step — submit
      const values = methods.getValues()
      register(values, {
        onSuccess: (data) => {
          setRegisteredEmail(data.email)
          setDevVerificationUrl(data.devVerificationUrl ?? null)
          setDone(true)
        },
      })
    }
  })

  const handleBack = () => {
    methods.clearErrors()
    if (currentStep === 'organisation') setCurrentStep('account')
    else if (currentStep === 'plan') setCurrentStep('organisation')
  }

  // ── Success screen ────────────────────────────────────────────────────────
  if (done) {
    const firstName = methods.getValues('firstName')
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white px-6">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success/10">
            <Rocket className="h-10 w-10 text-success" />
          </div>
          <h1 className="mb-2 text-[28px] font-bold text-gray-900">
            One more step, {firstName}
          </h1>
          <p className="mb-2 text-[15px] text-gray-600">
            We sent a verification link to <span className="font-semibold text-gray-900">{registeredEmail}</span>.
          </p>
          <p className="mb-8 text-[15px] text-gray-500">
            Open your inbox, verify your email, then sign in.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              to="/login"
              className="inline-flex h-10 items-center justify-center rounded-btn bg-accent px-4 text-label-md font-semibold text-white hover:bg-accent-hover transition-colors"
            >
              Continue to Sign In
            </Link>
            {devVerificationUrl && (
              <a
                href={devVerificationUrl}
                className="inline-flex h-10 items-center justify-center rounded-btn border border-amber-300 bg-amber-50 px-4 text-label-md font-medium text-amber-800 hover:bg-amber-100 transition-colors"
              >
                Open Dev Verification Link
              </a>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen w-full">
      {/* ── LEFT PANEL ── */}
      <div className="hidden lg:flex lg:w-[55%] flex-col justify-between bg-[#0F2544] px-16 py-10">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center">
            <span className="text-white text-sm font-bold">IMS</span>
          </div>
          <span className="text-white text-heading-md font-semibold">IMS V2</span>
        </div>

        {/* Centre content */}
        <div className="flex-1 flex flex-col justify-center pr-10">
          <p className="text-label-md font-semibold text-accent uppercase tracking-widest mb-4">
            Get started in 2 minutes
          </p>
          <h1 className="text-display-lg font-bold text-white leading-tight mb-6">
            Enterprise inventory,<br />built for your team
          </h1>
          <div className="flex flex-col gap-5 mt-2">
            {[
              { step: '01', title: 'Create your account', desc: 'Set up secure login credentials' },
              { step: '02', title: 'Add your organisation', desc: 'Configure your workspace settings' },
              { step: '03', title: 'Pick your plan', desc: 'Start free, upgrade as you grow' },
            ].map((item) => (
              <div key={item.step} className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-accent text-label-sm font-bold">{item.step}</span>
                </div>
                <div>
                  <p className="text-white text-label-lg font-semibold">{item.title}</p>
                  <p className="text-[#94A3B8] text-label-md">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-col gap-3">
            {[
              'Real-time stock across all warehouses',
              'Scan-based transactions on any device',
              'Automated low-stock alerts and forecasting',
            ].map((text) => (
              <div key={text} className="flex items-center gap-3">
                <CheckCircle2 className="text-accent w-4 h-4 flex-shrink-0" />
                <span className="text-[#93C5FD] text-body-md">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[#4B5563] text-label-sm">v2.0.0</p>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 flex items-start justify-center bg-white px-6 py-12 overflow-y-auto">
        <div className="w-full max-w-[440px]">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="h-7 w-7 rounded-md bg-accent flex items-center justify-center">
              <span className="text-white text-xs font-bold">IMS</span>
            </div>
            <span className="text-[#0F2544] text-heading-sm font-semibold">IMS V2</span>
          </div>

          {/* Step progress */}
          <div className="flex items-center gap-2 mb-8">
            {STEPS.map((step, i) => (
              <div key={step.id} className="flex items-center gap-2 flex-1">
                <div className="flex items-center gap-2">
                  <div className={[
                    'w-7 h-7 rounded-full flex items-center justify-center text-label-sm font-bold transition-colors',
                    i < currentStepIndex
                      ? 'bg-success text-white'
                      : i === currentStepIndex
                      ? 'bg-accent text-white'
                      : 'bg-gray-100 text-gray-400',
                  ].join(' ')}>
                    {i < currentStepIndex ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                  </div>
                  <span className={[
                    'text-label-md font-medium hidden sm:block',
                    i === currentStepIndex ? 'text-gray-900' : 'text-gray-400',
                  ].join(' ')}>
                    {step.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={[
                    'flex-1 h-px transition-colors',
                    i < currentStepIndex ? 'bg-success' : 'bg-gray-200',
                  ].join(' ')} />
                )}
              </div>
            ))}
          </div>

          {/* Heading */}
          <h2 className="text-display-md font-bold text-gray-900 mb-1">
            {STEP_TITLES[currentStep].heading}
          </h2>
          <p className="text-body-md text-gray-500 mb-8">
            {STEP_TITLES[currentStep].sub}
          </p>

          {/* API error banner */}
          {apiError && (
            <div className="mb-6 flex items-start gap-3 rounded-lg border border-danger/20 bg-danger-bg px-4 py-3">
              <span className="mt-0.5 flex-shrink-0 text-danger">⚠</span>
              <p className="text-body-sm text-danger">
                {apiError.response?.data?.error?.message ??
                  'Something went wrong. Please try again.'}
              </p>
            </div>
          )}

          {/* Step form content */}
          <FormProvider {...methods}>
            <form
              onSubmit={(e) => { e.preventDefault(); void handleNext() }}
              noValidate
              className="flex flex-col gap-6"
            >
              {currentStep === 'account' && <StepAccount />}
              {currentStep === 'organisation' && <StepOrganisation />}
              {currentStep === 'plan' && <StepPlan />}

              {/* Navigation */}
              <div className="flex items-center gap-3 pt-2">
                {currentStepIndex > 0 && (
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={isPending}
                    className="h-10 px-4 rounded-btn border border-gray-300 text-label-md font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 h-10 rounded-btn bg-accent text-white text-label-md font-semibold hover:bg-accent-hover transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      Creating your account…
                    </>
                  ) : currentStep === 'plan' ? (
                    'Create account & continue →'
                  ) : (
                    'Continue →'
                  )}
                </button>
              </div>
            </form>
          </FormProvider>

          {/* Sign in link */}
          <p className="mt-6 text-center text-body-md text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="text-accent font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
