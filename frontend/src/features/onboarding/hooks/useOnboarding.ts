import { useMutation } from '@tanstack/react-query'
import { onboardingApi } from '../api/onboardingApi'
import type { OnboardingFormState } from '../types'

export function useRegister() {
  return useMutation({
    mutationFn: (values: OnboardingFormState) =>
      onboardingApi.register({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        orgName: values.orgName,
        industry: values.industryType || undefined,
        timezone: values.timezone,
        currency: values.currency,
        tier: values.tier,
      }),
  })
}
