import apiClient from '@/lib/axios'
import { WHITE_LABEL_ENDPOINTS } from '@/constants/endpoints'
import type {
  WhiteLabelConfig,
  WhiteLabelConfigResponse,
  WhiteLabelDomainStatusResponse,
  WhiteLabelPreviewResponse,
  WhiteLabelUploadResponse,
  WhiteLabelVerifyEmailDomainResponse,
} from '../types'

async function uploadFile(url: string, file: File): Promise<WhiteLabelUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const { data } = await apiClient.post<{ success: true; data: WhiteLabelUploadResponse }>(url, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })

  return data.data
}

export const whiteLabelApi = {
  async getConfig(): Promise<WhiteLabelConfigResponse> {
    const { data } = await apiClient.get<{ success: true; data: WhiteLabelConfigResponse }>(WHITE_LABEL_ENDPOINTS.DETAIL)
    return data.data
  },

  async updateConfig(payload: Partial<WhiteLabelConfig>): Promise<WhiteLabelConfigResponse> {
    const { data } = await apiClient.patch<{ success: true; data: WhiteLabelConfigResponse }>(
      WHITE_LABEL_ENDPOINTS.UPDATE,
      payload,
    )
    return data.data
  },

  async getDomainStatus(): Promise<WhiteLabelDomainStatusResponse> {
    const { data } = await apiClient.get<{ success: true; data: WhiteLabelDomainStatusResponse }>(
      WHITE_LABEL_ENDPOINTS.DOMAIN_STATUS,
    )
    return data.data
  },

  async verifyEmailDomain(): Promise<WhiteLabelVerifyEmailDomainResponse> {
    const { data } = await apiClient.post<{ success: true; data: WhiteLabelVerifyEmailDomainResponse }>(
      WHITE_LABEL_ENDPOINTS.VERIFY_EMAIL_DOMAIN,
    )
    return data.data
  },

  async getPreview(payload: Partial<WhiteLabelConfig>): Promise<WhiteLabelPreviewResponse> {
    const { data } = await apiClient.get<{ success: true; data: WhiteLabelPreviewResponse }>(
      WHITE_LABEL_ENDPOINTS.PREVIEW,
      {
        params: payload,
      },
    )
    return data.data
  },

  async activate(): Promise<WhiteLabelConfigResponse> {
    const { data } = await apiClient.post<{ success: true; data: WhiteLabelConfigResponse }>(
      WHITE_LABEL_ENDPOINTS.ACTIVATE,
    )
    return data.data
  },

  async deactivate(): Promise<WhiteLabelConfigResponse> {
    const { data } = await apiClient.post<{ success: true; data: WhiteLabelConfigResponse }>(
      WHITE_LABEL_ENDPOINTS.DEACTIVATE,
    )
    return data.data
  },

  async uploadLogo(file: File): Promise<WhiteLabelUploadResponse> {
    return uploadFile(WHITE_LABEL_ENDPOINTS.UPLOAD_LOGO, file)
  },

  async uploadFavicon(file: File): Promise<WhiteLabelUploadResponse> {
    return uploadFile(WHITE_LABEL_ENDPOINTS.UPLOAD_FAVICON, file)
  },

  async uploadLoginBackground(file: File): Promise<WhiteLabelUploadResponse> {
    return uploadFile(WHITE_LABEL_ENDPOINTS.UPLOAD_LOGIN_BG, file)
  },

  async deleteLogo(): Promise<{ success: boolean }> {
    const { data } = await apiClient.delete<{ success: true; data: { success: boolean } }>(
      WHITE_LABEL_ENDPOINTS.DELETE_LOGO,
    )
    return data.data
  },
}
