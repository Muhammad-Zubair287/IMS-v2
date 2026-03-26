import { Outlet } from '@tanstack/react-router'
import { PortalSidebar } from './PortalSidebar'
import { PortalTopnav } from './PortalTopnav'

export function PortalLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-page">
      <PortalSidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <PortalTopnav />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
