import { useAuthStore } from '@/store/authStore'
import type { Feature } from '@/constants/features'

/**
 * Returns true if the current user's subscription includes the given feature.
 * Use this hook before rendering any locked UI element.
 */
export function useFeature(featureName: Feature): boolean {
  const user = useAuthStore((state) => state.user)
  return user?.features?.[featureName] === true
}
