export interface SupplierResponse {
  id: string
  tenantId: string
  name: string
  code: string
  status: string
  contactName?: string
  contactEmail?: string
  contactPhone?: string
  country?: string
  leadTimeDays?: number
  currency: string
  paymentTerms?: string
  notes?: string
  totalOrders: number
  totalValueCents: number
  onTimeRate: number
  fillRate: number
  avgLeadDays: number
  rating: number
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface ListSuppliersParams {
  cursor?: string
  limit?: number
  status?: 'active' | 'inactive'
  search?: string
}

export interface PaginatedSuppliers {
  suppliers: SupplierResponse[]
  nextCursor?: string
  total: number
}

export interface CreateSupplierInput {
  name: string
  code: string
  contactName?: string
  contactEmail?: string
  contactPhone?: string
  address?: {
    line1?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
  website?: string
  paymentTerms?: string
  currency?: string
  leadTimeDays?: number
  notes?: string
  customFields?: Record<string, unknown>
}

export type UpdateSupplierInput = Partial<CreateSupplierInput>

export interface SupplierScorecard {
  supplierId: string
  onTimeRate: number
  fillRate: number
  avgLeadDays: number
  rating: number
}
