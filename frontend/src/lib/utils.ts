import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Format integer cents using the tenant's ISO-4217 currency code. */
export function formatCurrency(cents: number, currency: string): string {
  const normalizedCents = Number.isFinite(cents) ? Math.trunc(cents) : 0
  const amount = normalizedCents / 100
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

/** Compact version: 4729100 cents + 'GBP' → "£47.3K" */
export function formatCurrencyCompact(cents: number, currency: string): string {
  const normalizedCents = Number.isFinite(cents) ? Math.trunc(cents) : 0
  const amount = normalizedCents / 100
  const symbol = new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 })
    .format(0)
    .replace(/[\d,. ]/g, '')
    .trim()
  if (amount >= 1_000_000) return `${symbol}${(amount / 1_000_000).toFixed(1)}M`
  if (amount >= 1_000) return `${symbol}${(amount / 1_000).toFixed(1)}K`
  return new Intl.NumberFormat('en', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount)
}
