import type { Tier } from '@/constants/features'
import type { UserRole } from '@/types/auth.types'
import type { StockTakeStatus } from '../types'

export type StockTakeAction =
  | 'start'
  | 'freeze'
  | 'unfreeze'
  | 'submitForReview'
  | 'complete'
  | 'reopen'
  | 'reveal'
  | 'count'
  | 'reviewDiscrepancies'

interface ActionContext {
  status: StockTakeStatus
  role: UserRole
  tier: Tier
  isBlind: boolean
}

export function getAllowedStockTakeActions(context: ActionContext): StockTakeAction[] {
  const { status, role, tier, isBlind } = context
  const isManager = role === 'admin' || role === 'manager'
  const isStaffOrAbove = isManager || role === 'staff'
  const isEnterprise = tier === 'enterprise'

  const actions: StockTakeAction[] = []

  if (isManager && status === 'draft') actions.push('start')
  if (isManager && (status === 'in_progress' || status === 'counting')) {
    actions.push('freeze', 'unfreeze', 'submitForReview')
  }
  if (isManager && status === 'review') actions.push('complete', 'reopen', 'reviewDiscrepancies')
  if (isManager && status === 'completed') actions.push('reopen')
  if (isStaffOrAbove && (status === 'in_progress' || status === 'counting')) actions.push('count')
  if (isManager && isBlind && isEnterprise && (status === 'counting' || status === 'review')) {
    actions.push('reveal')
  }

  return actions
}
