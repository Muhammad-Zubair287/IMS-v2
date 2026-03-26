export type OnboardingStep = 'account' | 'organisation' | 'plan'

export interface AccountStepValues {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
}

export interface OrganisationStepValues {
  orgName: string
  industryType: string
  timezone: string
  currency: string
}

export interface PlanStepValues {
  tier: 'starter' | 'growth' | 'enterprise'
}

export interface OnboardingFormState extends AccountStepValues, OrganisationStepValues, PlanStepValues {}

/** Shape of Axios error responses from the IMS API */
export interface ApiErrorResponse {
  response?: {
    data?: {
      error?: { message?: string }
    }
  }
}
