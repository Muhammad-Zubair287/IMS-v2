import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import type { SubscriptionBreakdownEntry } from '@/types'
import { formatCurrency } from '@/lib/utils'

interface Props {
  data: SubscriptionBreakdownEntry[]
}

const COLORS = {
  starter: '#E5E7EB',
  growth: '#C4B5FD',
  enterprise: '#F59E0B',
  mrr: '#7C3AED',
}

export function SubscriptionChart({ data }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Subscription Breakdown — 12 Months</h2>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={data} margin={{ top: 4, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: '#6B7280' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            yAxisId="count"
            tick={{ fontSize: 11, fill: '#6B7280' }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <YAxis
            yAxisId="mrr"
            orientation="right"
            tick={{ fontSize: 11, fill: '#6B7280' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `$${Math.round(v / 100)}`}
          />
          <Tooltip
            formatter={(value: number, name: string) => {
              if (name === 'MRR') return [formatCurrency(value), name]
              return [value, name]
            }}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E5E7EB' }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar yAxisId="count" dataKey="starter" name="Starter" stackId="a" fill={COLORS.starter} radius={[0, 0, 0, 0]} />
          <Bar yAxisId="count" dataKey="growth" name="Growth" stackId="a" fill={COLORS.growth} />
          <Bar yAxisId="count" dataKey="enterprise" name="Enterprise" stackId="a" fill={COLORS.enterprise} radius={[4, 4, 0, 0]} />
          <Line
            yAxisId="mrr"
            type="monotone"
            dataKey="mrr"
            name="MRR"
            stroke={COLORS.mrr}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
