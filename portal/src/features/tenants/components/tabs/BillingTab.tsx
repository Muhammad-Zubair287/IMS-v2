import type { Tenant } from '@/types'
import { formatDate } from '@/lib/utils'
import { ExternalLink } from 'lucide-react'

interface Props {
  tenant: Tenant
}

export function BillingTab({ tenant }: Props) {
  const hasStripe = Boolean(tenant.stripeCustomerId)

  return (
    <div className="space-y-4">
      {/* Stripe IDs */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Stripe Integration</h3>
        {!hasStripe ? (
          <p className="text-sm text-gray-400">No Stripe account linked.</p>
        ) : (
          <dl className="space-y-3 text-sm">
            {[
              ['Customer ID', tenant.stripeCustomerId],
              ['Subscription ID', tenant.stripeSubscriptionId],
              ['Price ID', tenant.stripePriceId],
            ].map(([k, v]) =>
              v ? (
                <div key={k} className="flex gap-3 items-center">
                  <dt className="w-40 text-gray-500 shrink-0">{k}</dt>
                  <dd className="font-mono text-xs text-gray-900">{v}</dd>
                  <a
                    href={`https://dashboard.stripe.com/customers/${v}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent hover:text-accent-hover"
                    title="Open in Stripe"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ) : null,
            )}
          </dl>
        )}
      </div>

      {/* Period info */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Billing Period</h3>
        <dl className="space-y-2 text-sm">
          {tenant.currentPeriodEnd && (
            <div className="flex gap-3">
              <dt className="w-40 text-gray-500">Current period end</dt>
              <dd className="text-gray-900">{formatDate(tenant.currentPeriodEnd)}</dd>
            </div>
          )}
          {tenant.trialEndsAt && (
            <div className="flex gap-3">
              <dt className="w-40 text-gray-500">Trial ends</dt>
              <dd className="text-gray-900">{formatDate(tenant.trialEndsAt)}</dd>
            </div>
          )}
          <div className="flex gap-3">
            <dt className="w-40 text-gray-500">Cancel at period end</dt>
            <dd className="text-gray-900">{tenant.cancelAtPeriodEnd ? 'Yes' : 'No'}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
