import { useQuery } from '@tanstack/react-query'
import { flagsApi } from '../api/flagsApi'

export function useFeatureFlags() {
  return useQuery({
    queryKey: ['platform', 'flags'],
    queryFn: flagsApi.listFlags,
  })
}

export function useBetaProgramme() {
  return useQuery({
    queryKey: ['platform', 'flags', 'beta-programme'],
    queryFn: flagsApi.listBetaProgramme,
  })
}

export function useFeatureFlagOverrides(key: string) {
  return useQuery({
    queryKey: ['platform', 'flags', key, 'overrides'],
    queryFn: () => flagsApi.listOverrides(key),
    enabled: Boolean(key),
  })
}
