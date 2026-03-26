import { useState } from 'react'
import type { Tenant, TenantUsage } from '@/types'
import { OverviewTab } from './tabs/OverviewTab'
import { BillingTab } from './tabs/BillingTab'
import { UsersTab } from './tabs/UsersTab'
import { UsageTab } from './tabs/UsageTab'
import { AuditTab } from './tabs/AuditTab'
import { AdminActionsTab } from './tabs/AdminActionsTab'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'billing', label: 'Billing' },
  { id: 'users', label: 'Users' },
  { id: 'usage', label: 'Usage' },
  { id: 'audit', label: 'Audit' },
  { id: 'admin-actions', label: 'Admin Actions' },
] as const

type TabId = (typeof TABS)[number]['id']

interface Props {
  tenant: Tenant
  usage: TenantUsage
}

export function TenantDetailTabs({ tenant, usage }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>('overview')

  return (
    <div>
      {/* Tab switcher */}
      <div className="flex gap-1 border-b border-gray-200 mb-6 overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
              activeTab === tab.id
                ? 'border-accent text-accent'
                : 'border-transparent text-gray-500 hover:text-gray-800',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && <OverviewTab tenant={tenant} usage={usage} />}
      {activeTab === 'billing' && <BillingTab tenant={tenant} />}
      {activeTab === 'users' && <UsersTab tenantId={tenant._id} />}
      {activeTab === 'usage' && <UsageTab usage={usage} />}
      {activeTab === 'audit' && <AuditTab tenantId={tenant._id} />}
      {activeTab === 'admin-actions' && <AdminActionsTab tenant={tenant} />}
    </div>
  )
}
