import { Outlet } from '@tanstack/react-router'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import Sidebar from '../Sidebar/Sidebar'
import Header from '../Header/Header'

export default function AppLayout() {
  const user = useAuthStore((s) => s.user)
  const { sidebarCollapsed, toggleSidebar } = useUIStore()

  // Auth guard handled by router — user should always exist here
  if (!user) return null

  return (
    <div className="flex h-screen bg-page-bg overflow-hidden">
      {/* ── Sidebar ── */}
      <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

      {/* ── Main content area ── */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
