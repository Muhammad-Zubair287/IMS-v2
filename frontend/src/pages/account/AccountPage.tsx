import { useNavigate } from '@tanstack/react-router'
import { Shield, Lock, Bell, CreditCard } from 'lucide-react'

interface AccountSection {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  route: string
  beta?: boolean
  enterprise?: boolean
}

export default function AccountPage() {
  const navigate = useNavigate()

  const sections: AccountSection[] = [
    {
      id: 'security',
      title: 'Security',
      description: 'Manage password, MFA, and active sessions',
      icon: <Shield className="w-5 h-5" />,
      route: '/account/security',
    },
    {
      id: 'sso',
      title: 'Single Sign-On',
      description: 'Configure SSO settings for your team',
      icon: <Lock className="w-5 h-5" />,
      route: '/account/sso',
      enterprise: true,
    },
    {
      id: 'notifications',
      title: 'Notifications',
      description: 'Manage email and notification preferences',
      icon: <Bell className="w-5 h-5" />,
      route: '/settings/notifications',
      beta: true,
    },
    {
      id: 'billing',
      title: 'Billing & Subscription',
      description: 'View invoices and manage your subscription',
      icon: <CreditCard className="w-5 h-5" />,
      route: '/account/billing',
      beta: true,
    },
  ]

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-display-sm font-bold text-gray-900">Account & Settings</h1>
        <p className="text-body-md text-gray-500 mt-0.5">Manage your account, security, and preferences</p>
      </div>

      <div className="grid gap-4 max-w-2xl">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => navigate({ to: section.route })}
            className="flex items-start gap-4 p-4 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-colors text-left group"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-200 transition-colors">
              {section.icon}
            </div>
            <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
                <h3 className="font-semibold text-gray-900">{section.title}</h3>
                {section.enterprise && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                    Enterprise
                  </span>
                )}
                {section.beta && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                    Coming Soon
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">{section.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
