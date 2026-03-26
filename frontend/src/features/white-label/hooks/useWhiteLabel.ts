import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FEATURES } from '@/constants/features'
import { useFeature } from '@/hooks/useFeature'
import { useAuthStore } from '@/store/authStore'
import { whiteLabelApi } from '../api/whiteLabelApi'
import type { WhiteLabelAccessResult, WhiteLabelConfig } from '../types'

const WHITE_LABEL_QUERY_KEY = 'white-label-config'
const WHITE_LABEL_DOMAIN_STATUS_QUERY_KEY = 'white-label-domain-status'

export function useWhiteLabelAccess(): WhiteLabelAccessResult {
  const hasFeature = useFeature(FEATURES.WHITE_LABEL)
  const user = useAuthStore((state) => state.user)

  const hasAddOn = user?.addOns?.whiteLabel ?? false

  // Backend feature map remains source-of-truth for access; add-on augments UX messaging.
  return {
    hasFeature,
    hasAddOn,
    canAccess: hasFeature,
  }
}

export function useWhiteLabelConfig(enabled = true) {
  return useQuery({
    queryKey: [WHITE_LABEL_QUERY_KEY],
    queryFn: () => whiteLabelApi.getConfig(),
    enabled,
    staleTime: 60 * 1000,
    retry: 1,
  })
}

export function useWhiteLabelDomainStatus(enabled = true) {
  return useQuery({
    queryKey: [WHITE_LABEL_DOMAIN_STATUS_QUERY_KEY],
    queryFn: () => whiteLabelApi.getDomainStatus(),
    enabled,
    staleTime: 30 * 1000,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'pending' ? 10 * 1000 : false
    },
    retry: 1,
  })
}

export function useUpdateWhiteLabelConfig() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: Partial<WhiteLabelConfig>) => whiteLabelApi.updateConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_DOMAIN_STATUS_QUERY_KEY] })
    },
  })
}

export function useActivateWhiteLabel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => whiteLabelApi.activate(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_QUERY_KEY] })
    },
  })
}

export function useDeactivateWhiteLabel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => whiteLabelApi.deactivate(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_QUERY_KEY] })
    },
  })
}

export function useVerifyWhiteLabelEmailDomain() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => whiteLabelApi.verifyEmailDomain(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_DOMAIN_STATUS_QUERY_KEY] })
    },
  })
}

export function usePreviewWhiteLabel() {
  return useMutation({
    mutationFn: (payload: Partial<WhiteLabelConfig>) => whiteLabelApi.getPreview(payload),
  })
}

export function useUploadWhiteLabelLogo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => whiteLabelApi.uploadLogo(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_QUERY_KEY] })
    },
  })
}

export function useUploadWhiteLabelFavicon() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => whiteLabelApi.uploadFavicon(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_QUERY_KEY] })
    },
  })
}

export function useUploadWhiteLabelLoginBackground() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => whiteLabelApi.uploadLoginBackground(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_QUERY_KEY] })
    },
  })
}

export function useDeleteWhiteLabelLogo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => whiteLabelApi.deleteLogo(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WHITE_LABEL_QUERY_KEY] })
    },
  })
}

export function useWhiteLabelUiPreferences() {
  const access = useWhiteLabelAccess()
  // UI-level branding preferences should only fetch when the white-label add-on is active.
  // This prevents repeated 403 responses from shared layout components.
  const configQuery = useWhiteLabelConfig(access.hasFeature && access.hasAddOn)

  const config = configQuery.data?.config

  return {
    isLoading: configQuery.isLoading,
    hideStockraBranding: config?.hideStockraBranding ?? false,
    hideUpgradePrompts: config?.hideUpgradePrompts ?? false,
    platformName: config?.platformName,
    logoUrl: config?.logoUrl,
  }
}
