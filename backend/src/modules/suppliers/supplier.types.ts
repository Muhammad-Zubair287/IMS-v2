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
  // Computed from transactions
  totalOrders: number
  totalValueCents: number
  // Approximated performance metrics
  onTimeRate: number        // 0-100 (based on completed ratio)
  fillRate: number          // 0-100 (always 95 as placeholder until delivery tracking is added)
  avgLeadDays: number       // from leadTimeDays or 0
  rating: number            // 1-5 derived from onTimeRate
  createdBy: string
  createdAt: string
  updatedAt: string
}
