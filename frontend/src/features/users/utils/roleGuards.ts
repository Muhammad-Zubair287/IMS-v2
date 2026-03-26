import type { UserRole } from '@/types/auth.types'

const ROLE_RANK: Record<UserRole, number> = {
  owner: 5,
  admin: 4,
  manager: 3,
  staff: 2,
  viewer: 1,
}

export function isManagerOrAbove(role?: UserRole): boolean {
  if (!role) return false
  return ROLE_RANK[role] >= ROLE_RANK.manager
}

export function isAdminOrAbove(role?: UserRole): boolean {
  if (!role) return false
  return ROLE_RANK[role] >= ROLE_RANK.admin
}

export function isOwner(role?: UserRole): boolean {
  return role === 'owner'
}

export function canExportReports(role?: UserRole): boolean {
  return isManagerOrAbove(role)
}

export function canViewReportModule(role?: UserRole): boolean {
  if (!role) return false
  return role !== 'staff'
}

export function canTransferOwnership(role?: UserRole): boolean {
  return isOwner(role)
}
