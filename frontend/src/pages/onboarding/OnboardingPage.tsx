import { lazy } from 'react'

const OnboardingWizard = lazy(() => import('@/features/onboarding/components/OnboardingWizard'))

export default function OnboardingPage() {
  return <OnboardingWizard />
}
