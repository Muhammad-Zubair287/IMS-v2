// Navigation structure for the sidebar
// Locked items require useFeature() check before rendering full access

import {
  LayoutDashboard,
  Package,
  Warehouse,
  ArrowLeftRight,
  ClipboardList,
  Truck,
  BarChart2,
  LineChart,
  Plug,
  Cpu,
  Webhook,
  KeyRound,
  SlidersHorizontal,
  Palette,
  Users,
  ScrollText,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { API_KEYS_SETTINGS_PATH } from '@/features/api-keys/constants'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  feature?: string  // if set, locked unless useFeature(feature) is true
  tier?: 'growth' | 'enterprise'
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'OVERVIEW',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'OPERATIONS',
    items: [
      { label: 'Products', path: '/products', icon: Package },
      { label: 'Warehouses', path: '/warehouses', icon: Warehouse },
      { label: 'Transactions', path: '/transactions', icon: ArrowLeftRight },
      { label: 'Transfers', path: '/transfers', icon: ArrowLeftRight, feature: 'multiWarehouse', tier: 'growth' },
      { label: 'Stock Take', path: '/stock-take', icon: ClipboardList, feature: 'stockTakes', tier: 'growth' },
      { label: 'Suppliers', path: '/suppliers', icon: Truck, feature: 'supplierManagement', tier: 'growth' },
      { label: 'Purchase Orders', path: '/purchase-orders', icon: ClipboardList, feature: 'supplierManagement', tier: 'growth' },
      { label: 'GRNs', path: '/grns', icon: Truck, feature: 'supplierManagement', tier: 'growth' },
    ],
  },
  {
    label: 'ANALYTICS',
    items: [
      { label: 'Reports', path: '/reports', icon: BarChart2 },
      { label: 'Analytics', path: '/analytics', icon: LineChart, feature: 'predictiveAnalytics', tier: 'enterprise' },
    ],
  },
  {
    label: 'INTEGRATIONS',
    items: [
      { label: 'Integrations', path: '/integrations', icon: Plug, feature: 'amazonSync', tier: 'growth' },
      { label: 'IoT Devices', path: '/iot', icon: Cpu, feature: 'iot', tier: 'enterprise' },
      { label: 'Webhooks', path: '/webhooks', icon: Webhook, feature: 'customWebhooks', tier: 'enterprise' },
      { label: 'API Keys', path: API_KEYS_SETTINGS_PATH, icon: KeyRound, feature: 'customWebhooks', tier: 'enterprise' },
      { label: 'Custom Fields', path: '/settings/custom-fields', icon: SlidersHorizontal, feature: 'customFields', tier: 'enterprise' },
      { label: 'White Label', path: '/settings/white-label', icon: Palette, feature: 'whiteLabel', tier: 'enterprise' },
    ],
  },
  {
    label: 'ADMIN',
    items: [
      { label: 'Users', path: '/users', icon: Users },
      { label: 'Audit Log', path: '/audit-log', icon: ScrollText },
    ],
  },
]
