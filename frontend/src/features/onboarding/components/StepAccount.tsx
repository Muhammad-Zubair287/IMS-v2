import { useFormContext } from 'react-hook-form'
import { Eye, EyeOff, Mail, User } from 'lucide-react'
import { useState } from 'react'
import type { OnboardingFormState } from '../types'

export default function StepAccount() {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<OnboardingFormState>()

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const password = watch('password') ?? ''

  const strengthScore = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strengthScore]
  const strengthColor = ['', 'bg-danger', 'bg-warning', 'bg-yellow-400', 'bg-success'][strengthScore]

  const inputClass = (hasError: boolean) =>
    [
      'w-full h-10 rounded-btn border bg-white text-body-lg text-gray-900 px-3',
      'placeholder:text-gray-400 placeholder:text-body-md',
      'transition-colors duration-150',
      'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:border-accent',
      'disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed',
      hasError
        ? 'border-danger focus-visible:ring-danger/20 focus-visible:border-danger'
        : 'border-gray-300 hover:border-gray-400',
    ].join(' ')

  return (
    <div className="flex flex-col gap-5">
      {/* Name row */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-label-md font-semibold text-gray-700 mb-1.5">
            First name <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              autoComplete="given-name"
              placeholder="Jane"
              {...register('firstName')}
              className={inputClass(!!errors.firstName) + ' pl-9'}
            />
          </div>
          {errors.firstName && (
            <p className="mt-1 text-label-sm text-danger">{errors.firstName.message}</p>
          )}
        </div>
        <div>
          <label className="block text-label-md font-semibold text-gray-700 mb-1.5">
            Last name <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            autoComplete="family-name"
            placeholder="Smith"
            {...register('lastName')}
            className={inputClass(!!errors.lastName)}
          />
          {errors.lastName && (
            <p className="mt-1 text-label-sm text-danger">{errors.lastName.message}</p>
          )}
        </div>
      </div>

      {/* Email */}
      <div>
        <label className="block text-label-md font-semibold text-gray-700 mb-1.5">
          Work email <span className="text-danger">*</span>
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            {...register('email')}
            className={inputClass(!!errors.email) + ' pl-9'}
          />
        </div>
        {errors.email && (
          <p className="mt-1 text-label-sm text-danger">{errors.email.message}</p>
        )}
      </div>

      {/* Password */}
      <div>
        <label className="block text-label-md font-semibold text-gray-700 mb-1.5">
          Password <span className="text-danger">*</span>
        </label>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Min. 8 characters"
            {...register('password')}
            className={inputClass(!!errors.password) + ' pr-10'}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            tabIndex={-1}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {password.length > 0 && (
          <div className="mt-2 flex items-center gap-2">
            <div className="flex gap-1 flex-1">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                    i <= strengthScore ? strengthColor : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>
            <span className={`text-label-sm font-medium ${strengthScore >= 3 ? 'text-success' : strengthScore === 2 ? 'text-warning' : 'text-danger'}`}>
              {strengthLabel}
            </span>
          </div>
        )}
        {errors.password && (
          <p className="mt-1 text-label-sm text-danger">{errors.password.message}</p>
        )}
      </div>

      {/* Confirm password */}
      <div>
        <label className="block text-label-md font-semibold text-gray-700 mb-1.5">
          Confirm password <span className="text-danger">*</span>
        </label>
        <div className="relative">
          <input
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repeat password"
            {...register('confirmPassword')}
            className={inputClass(!!errors.confirmPassword) + ' pr-10'}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            tabIndex={-1}
          >
            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="mt-1 text-label-sm text-danger">{errors.confirmPassword.message}</p>
        )}
      </div>
    </div>
  )
}
