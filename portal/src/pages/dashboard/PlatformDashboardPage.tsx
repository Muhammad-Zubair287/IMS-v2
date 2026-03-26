import { usePlatformDashboard } from '@/features/dashboard/hooks/usePlatformDashboard'
import { PlatformKpiCards } from '@/features/dashboard/components/PlatformKpiCards'
import { SubscriptionChart } from '@/features/dashboard/components/SubscriptionChart'
import { RecentSignups } from '@/features/dashboard/components/RecentSignups'
import { SystemHealthCard } from '@/features/dashboard/components/SystemHealthCard'
import { ErrorState, LoadingState } from '@/components/common'

export default function PlatformDashboardPage() {
  const { data, isLoading, isError } = usePlatformDashboard()

  if (isLoading) {
    return <LoadingState message="Loading dashboard..." />
  }

  if (isError || !data) {
    return <ErrorState message="Failed to load dashboard data. Check your connection and try again." />
  }

  return (
    <div className="space-y-6 max-w-screen-xl mx-auto">
      {/* Page header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Platform Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">Real-time overview of the IMS V2 platform</p>
      </div>

      {/* KPI cards */}
      <PlatformKpiCards kpis={data.kpis} />

      {/* Chart + recent signups */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <SubscriptionChart data={data.subscriptionBreakdown} />
        </div>
        <RecentSignups signups={data.recentSignups} />
      </div>

      {/* System health */}
      <SystemHealthCard initialHealth={data.systemHealth} />
    </div>
  )
}
