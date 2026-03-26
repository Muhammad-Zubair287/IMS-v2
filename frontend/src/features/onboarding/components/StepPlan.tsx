import { useFormContext, useWatch } from 'react-hook-form'
import { Check } from 'lucide-react'
import type { OnboardingFormState } from '../types'

// ── Per-currency plan pricing ─────────────────────────────────────────────────
// Base: USD — Starter $29/mo, Growth $149/mo (spec ref: §3.3.1 monthlyPrice: 149)
// All values are localised display strings — no cents, no floats.
const CURRENCY_PRICES: Record<string, { starter: string; growth: string }> = {
  USD: { starter: '$29',       growth: '$149'        },
  GBP: { starter: '£25',       growth: '£119'        },
  EUR: { starter: '€27',       growth: '€139'        },
  AUD: { starter: 'A$45',      growth: 'A$229'       },
  CAD: { starter: 'CA$39',     growth: 'CA$199'      },
  NZD: { starter: 'NZ$49',     growth: 'NZ$249'      },
  HKD: { starter: 'HK$229',    growth: 'HK$1,159'    },
  SGD: { starter: 'S$39',      growth: 'S$199'       },
  CHF: { starter: 'CHF 27',    growth: 'CHF 139'     },
  JPY: { starter: '¥4,400',    growth: '¥22,000'     },
  CNY: { starter: '¥199',      growth: '¥999'        },
  INR: { starter: '₹2,499',    growth: '₹12,499'     },
  KRW: { starter: '₩38,900',   growth: '₩198,000'    },
  TWD: { starter: 'NT$899',    growth: 'NT$4,599'    },
  MYR: { starter: 'RM 129',    growth: 'RM 699'      },
  IDR: { starter: 'Rp 449K',   growth: 'Rp 2.3M'    },
  THB: { starter: '฿999',      growth: '฿5,199'      },
  PHP: { starter: '₱1,649',    growth: '₱8,499'      },
  PKR: { starter: '₨8,099',    growth: '₨41,499'     },
  BDT: { starter: '৳3,299',    growth: '৳16,999'     },
  AED: { starter: 'د.إ 109',   growth: 'د.إ 549'     },
  SAR: { starter: '﷼109',      growth: '﷼559'        },
  QAR: { starter: '﷼109',      growth: '﷼549'        },
  KWD: { starter: 'KD 9',      growth: 'KD 46'       },
  BHD: { starter: 'BD 11',     growth: 'BD 56'       },
  ILS: { starter: '₪99',       growth: '₪499'        },
  TRY: { starter: '₺899',      growth: '₺4,599'      },
  SEK: { starter: '299 kr',    growth: '1,549 kr'    },
  NOK: { starter: '299 kr',    growth: '1,599 kr'    },
  DKK: { starter: '199 kr',    growth: '999 kr'      },
  PLN: { starter: '115 zł',    growth: '589 zł'      },
  CZK: { starter: '669 Kč',    growth: '3,399 Kč'   },
  HUF: { starter: '10,900 Ft', growth: '54,900 Ft'  },
  RON: { starter: '135 lei',   growth: '689 lei'     },
  BRL: { starter: 'R$149',     growth: 'R$769'       },
  MXN: { starter: 'MX$499',    growth: 'MX$2,549'   },
  ARS: { starter: '$25,000',   growth: '$129,000'    },
  CLP: { starter: 'CLP$25,990',growth: 'CLP$133,000' },
  COP: { starter: 'COL$119K',  growth: 'COL$609K'   },
  ZAR: { starter: 'R549',      growth: 'R2,799'      },
  NGN: { starter: '₦44,900',   growth: '₦229,000'   },
  KES: { starter: 'KSh 3,799', growth: 'KSh 19,499' },
  GHS: { starter: 'GH₵449',    growth: 'GH₵2,299'   },
  EGP: { starter: 'E£1,449',   growth: 'E£7,399'    },
  MAD: { starter: 'MAD 299',   growth: 'MAD 1,539'  },
}

const DEFAULT_PRICES = CURRENCY_PRICES.USD

type PlanConfig = {
  tier: 'starter' | 'growth' | 'enterprise'
  name: string
  tagline: string
  badge: string
  badgeClass: string
  features: string[]
  selectedClass: string
  radioClass: string
}

const PLAN_CONFIGS: PlanConfig[] = [
  {
    tier: 'starter',
    name: 'Starter',
    tagline: '14-day free trial — no card required',
    badge: 'Free Trial',
    badgeClass: 'bg-slate-100 text-slate-600',
    features: [
      '1 warehouse',
      'Up to 5 users',
      '500 SKUs',
      'Basic transactions',
      'Camera barcode scan',
    ],
    selectedClass: 'border-accent ring-2 ring-accent/20',
    radioClass: 'border-accent bg-accent',
  },
  {
    tier: 'growth',
    name: 'Growth',
    tagline: 'For growing warehousing teams',
    badge: 'Most Popular',
    badgeClass: 'bg-accent/10 text-accent',
    features: [
      '10 warehouses',
      'Up to 20 users',
      '5,000 SKUs',
      'Stock transfers & takes',
      'Suppliers & purchase orders',
      'Amazon SP-API & Shopify sync',
      'Advanced reports',
    ],
    selectedClass: 'border-accent ring-2 ring-accent/20',
    radioClass: 'border-accent bg-accent',
  },
  {
    tier: 'enterprise',
    name: 'Enterprise',
    tagline: 'For complex multi-site operations',
    badge: 'Enterprise',
    badgeClass: 'bg-purple-100 text-purple-700',
    features: [
      'Unlimited warehouses & users',
      'Unlimited SKUs',
      'IoT / RFID integration',
      'AI stockout forecasting',
      'ERP connectors (SAP, Zoho, D365)',
      'SSO + SOC 2 compliance',
      'Custom webhooks & platform API',
    ],
    selectedClass: 'border-purple-500 ring-2 ring-purple-200',
    radioClass: 'border-purple-500 bg-purple-500',
  },
]

export default function StepPlan() {
  const { setValue } = useFormContext<OnboardingFormState>()
  const selected = useWatch<OnboardingFormState, 'tier'>({ name: 'tier' })
  const currency = useWatch<OnboardingFormState, 'currency'>({ name: 'currency' })
  const prices = CURRENCY_PRICES[currency] ?? DEFAULT_PRICES

  return (
    <div className="flex flex-col gap-4">
      {PLAN_CONFIGS.map((plan) => {
        const isSelected = selected === plan.tier
        return (
          <button
            key={plan.tier}
            type="button"
            onClick={() => setValue('tier', plan.tier, { shouldValidate: true })}
            className={[
              'w-full text-left rounded-card border-2 p-4 transition-all duration-150',
              isSelected ? plan.selectedClass : 'border-gray-200 hover:border-gray-300',
            ].join(' ')}
          >
            <div className="flex items-start justify-between gap-4">
              {/* Left: name, tagline, features */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-label-lg font-bold text-gray-900">{plan.name}</span>
                  <span className={`px-2 py-0.5 rounded-chip text-label-sm font-semibold ${plan.badgeClass}`}>
                    {plan.badge}
                  </span>
                </div>
                <p className="text-label-sm text-gray-500 mb-3">{plan.tagline}</p>
                <ul className="flex flex-col gap-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-label-md text-gray-700">
                      <Check className="w-3.5 h-3.5 text-success flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right: price + radio */}
              <div className="flex flex-col items-end gap-2 flex-shrink-0 min-w-[100px]">
                <div className="text-right">
                  {plan.tier === 'enterprise' ? (
                    <>
                      <span className="inline-block px-2.5 py-1 rounded-chip bg-purple-100 text-purple-700 text-label-sm font-semibold">
                        Contact Sales
                      </span>
                      <p className="mt-1 text-label-sm text-gray-400">Custom pricing</p>
                    </>
                  ) : plan.tier === 'starter' ? (
                    <>
                      <p className="text-heading-sm font-bold text-gray-900">Free</p>
                      <p className="text-label-sm text-gray-400 tabular-nums">
                        then {prices.starter}/mo
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-heading-sm font-bold text-gray-900 tabular-nums">
                        {prices.growth}
                      </p>
                      <p className="text-label-sm text-gray-400">per month</p>
                    </>
                  )}
                </div>
                <div className={[
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0',
                  isSelected ? plan.radioClass : 'border-gray-300 bg-white',
                ].join(' ')}>
                  {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                </div>
              </div>
            </div>
          </button>
        )
      })}

      <p className="text-label-sm text-gray-400 text-center pt-1">
        All plans include a 14-day free trial · No credit card required to start
      </p>
    </div>
  )
}

