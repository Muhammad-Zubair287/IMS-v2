import type { TransactionType } from '../types'

// Design spec badge colours (status badges table in design docs):
// Stock In  — #DCFCE7 bg / #16A34A text  → bg-success-bg text-success
// Stock Out — #FEE2E2 bg / #DC2626 text  → bg-danger-bg text-danger
// Transfer  — #EFF6FF bg / #2563EB text  → bg-accent-tint text-accent
// Adjustment — #FFFBEB bg / #D97706 text → bg-warning-bg text-warning

const TX_CLASS: Record<TransactionType, string> = {
  STOCK_IN: 'bg-success-bg text-success',
  STOCK_OUT: 'bg-danger-bg text-danger',
  ADJUSTMENT: 'bg-warning-bg text-warning',
  TRANSFER: 'bg-accent-tint text-accent',
}

const TX_SYMBOL: Record<TransactionType, string> = {
  STOCK_IN: '+',
  STOCK_OUT: '−',
  ADJUSTMENT: '~',
  TRANSFER: '⇄',
}

export default function TxTypeBadge({ type }: { type: TransactionType }) {
  return (
    <span
      className={[
        'w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold flex-shrink-0',
        TX_CLASS[type] ?? 'bg-gray-100 text-gray-500',
      ].join(' ')}
    >
      {TX_SYMBOL[type] ?? type[0]}
    </span>
  )
}
