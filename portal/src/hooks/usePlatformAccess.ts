import { useMemo } from 'react'
import { useAdminAuthStore } from '@/store/adminAuthStore'
import type { PlatformPermission } from '@/types'

export function usePlatformAccess() {
  const admin = useAdminAuthStore(state => state.admin)

  const permissionSet = useMemo(() => new Set(admin?.permissions ?? []), [admin?.permissions])

  const hasPermission = (permission: PlatformPermission): boolean => permissionSet.has(permission)

  const hasAnyPermission = (permissions: PlatformPermission[]): boolean =>
    permissions.some(permission => permissionSet.has(permission))

  return {
    admin,
    permissions: admin?.permissions ?? [],
    hasPermission,
    hasAnyPermission,
  }
}
