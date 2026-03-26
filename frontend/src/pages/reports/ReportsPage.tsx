import { useEffect, useMemo, useState } from 'react'
import {
  BarChart2, Package, Truck, RefreshCw, TrendingUp, Download, FileText,
  ChevronRight, Lock, Clock, Zap
} from 'lucide-react'
import { useGenerateReport, useReportCatalog } from '@/features/reports/hooks/useReports'
import { ScheduledReportsList, CustomReportBuilder, ReportHistory, ReportJobStatus } from '@/features/reports/components'
import { useWhiteLabelUiPreferences } from '@/features/white-label/hooks/useWhiteLabel'

// ── Types ──────────────────────────────────────────────────────────────────────

interface ReportCategory {
  id: string
  label: string
  description: string
  icon: React.ReactNode
  reports: ReportItem[]
  requiredTier?: 'starter' | 'growth' | 'enterprise'
  canGenerate: boolean
}

interface ReportItem {
  id: string
  name: string
  description: string
  formats: Array<'pdf' | 'excel' | 'csv' | 'json'>
  requiredTier: 'starter' | 'growth' | 'enterprise'
  canGenerate: boolean
}

// ── Report catalogue ───────────────────────────────────────────────────────────

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  Inventory: 'Stock levels, valuation, and movement summaries',
  Operations: 'Complete audit of stock movements and operational trends',
  Procurement: 'Supplier and purchase order performance reports',
  Financial: 'COGS, valuation, and finance-focused reporting',
  Forecasting: 'AI-powered replenishment and demand predictions',
  Compliance: 'Audit and governance reporting',
  Administration: 'User and team activity reporting',
  Technical: 'Integration and system reporting',
  Custom: 'Build ad-hoc reports for advanced use cases',
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Inventory: <Package className="w-5 h-5" />,
  Operations: <RefreshCw className="w-5 h-5" />,
  Procurement: <Truck className="w-5 h-5" />,
  Financial: <BarChart2 className="w-5 h-5" />,
  Forecasting: <TrendingUp className="w-5 h-5" />,
  Compliance: <FileText className="w-5 h-5" />,
  Administration: <BarChart2 className="w-5 h-5" />,
  Technical: <RefreshCw className="w-5 h-5" />,
  Custom: <TrendingUp className="w-5 h-5" />,
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const FORMAT_CLS: Record<'pdf' | 'excel' | 'csv' | 'json', string> = {
  pdf: 'bg-red-50 text-red-600',
  csv: 'bg-green-50 text-green-600',
  excel: 'bg-blue-50 text-blue-600',
  json: 'bg-gray-100 text-gray-700',
}

// ── Report list item ───────────────────────────────────────────────────────────

function ReportListItem({
  report,
  selected,
  onSelect,
}: {
  report: ReportItem
  selected: boolean
  onSelect: (report: ReportItem) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(report)}
      className={[
        'w-full text-left flex items-center gap-4 px-4 py-3 rounded-lg transition-colors',
        selected ? 'bg-accent-tint border border-accent/30' : 'hover:bg-gray-50 border border-transparent',
      ].join(' ')}
    >
      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
        <FileText className="w-4 h-4 text-gray-500" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">{report.name}</p>
        <p className="text-xs text-gray-500">{report.description}</p>
      </div>
      <span className={`px-2 py-0.5 rounded text-xs font-medium ${FORMAT_CLS[report.formats[0]]}`}>
        {report.formats[0].toUpperCase()}
      </span>
    </button>
  )
}

// ── Category panel ─────────────────────────────────────────────────────────────

function CategoryPanel({
  category,
  isSelected,
  onClick,
  isLocked,
}: {
  category: ReportCategory
  isSelected: boolean
  onClick: () => void
  isLocked: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={[
        'w-full flex items-center gap-3 px-3 py-3 rounded-lg text-left transition-colors',
        isSelected
          ? 'bg-blue-50 border border-blue-200'
          : 'hover:bg-gray-100 border border-transparent',
        isLocked ? 'opacity-60' : '',
      ].join(' ')}
    >
      <div
        className={[
          'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
          isSelected ? 'bg-accent text-white' : 'bg-gray-100 text-gray-600',
        ].join(' ')}
      >
        {category.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${isSelected ? 'text-accent' : 'text-gray-900'}`}>
          {category.label}
        </p>
        <p className="text-xs text-gray-500 truncate">{category.reports.length} reports</p>
        {category.requiredTier !== 'starter' ? (
          <span className="inline-block mt-1 px-1.5 py-0.5 rounded-chip text-[10px] font-semibold bg-gray-100 text-gray-600 uppercase">
            {category.requiredTier}
          </span>
        ) : null}
      </div>
      {isLocked ? (
        <Lock className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
      ) : (
        <ChevronRight className={`w-4 h-4 flex-shrink-0 ${isSelected ? 'text-accent' : 'text-gray-400'}`} />
      )}
    </button>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const { data: catalog, isLoading, isError } = useReportCatalog()
  const generateMutation = useGenerateReport()
  const [activeJobId, setActiveJobId] = useState<string | undefined>()
  const [activeTab, setActiveTab] = useState<'standard' | 'scheduled' | 'custom' | 'history'>('standard')
  const [selectedReportId, setSelectedReportId] = useState<string>('')
  const [selectedFormat, setSelectedFormat] = useState<'pdf' | 'excel' | 'csv' | 'json'>('csv')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [includeArchived, setIncludeArchived] = useState(false)
  const { hideUpgradePrompts } = useWhiteLabelUiPreferences()

  const categories: ReportCategory[] = (catalog ?? []).reduce<ReportCategory[]>((acc, report) => {
    const existing = acc.find((item) => item.id === report.category.toLowerCase())
    const item: ReportItem = {
      id: report.code,
      name: report.name,
      description: `${report.category} report`,
      formats: report.formats,
      requiredTier: report.requiredTier,
      canGenerate: report.canGenerate,
    }

    if (!existing) {
      acc.push({
        id: report.category.toLowerCase(),
        label: report.category,
        description: CATEGORY_DESCRIPTIONS[report.category] ?? 'Reporting category',
        icon: CATEGORY_ICONS[report.category] ?? <FileText className="w-5 h-5" />,
        reports: [item],
        requiredTier: report.requiredTier,
        canGenerate: report.canGenerate,
      })
    } else {
      existing.reports.push(item)
      existing.canGenerate = existing.canGenerate || report.canGenerate
    }

    return acc
  }, [])

  const [selectedId, setSelectedId] = useState('')

  const selectedCategory = categories.find((c) => c.id === selectedId) ?? categories[0]
  const selectedReport = selectedCategory?.reports.find((item) => item.id === selectedReportId) ?? selectedCategory?.reports[0]
  const selectedIsLocked = selectedCategory ? !selectedCategory.canGenerate : false

  useEffect(() => {
    if (!selectedId && categories.length > 0) {
      setSelectedId(categories[0].id)
    }
  }, [categories, selectedId])

  useEffect(() => {
    if (!selectedCategory) return
    if (!selectedReportId || !selectedCategory.reports.some((item) => item.id === selectedReportId)) {
      const defaultReport = selectedCategory.reports[0]
      if (defaultReport) {
        setSelectedReportId(defaultReport.id)
        setSelectedFormat(defaultReport.formats[0])
      }
    }
  }, [selectedCategory, selectedReportId])

  const filters = useMemo(
    () => ({
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    }),
    [dateFrom, dateTo],
  )

  async function handleGenerate() {
    if (!selectedReport || !selectedReport.canGenerate) return
    const result = await generateMutation.mutateAsync({
      type: selectedReport.id,
      format: selectedFormat,
      filters,
      includeArchived,
    })
    setActiveJobId(result.jobId)
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">Reports</h1>
          <p className="text-body-md text-gray-500 mt-0.5">Generate and download tenant reports</p>
        </div>
      </div>

      {/* ── Tab Navigation ── */}
      <div className="flex items-center gap-2 mb-6 border-b border-gray-200 -mx-8 px-8">
        <button
          onClick={() => setActiveTab('standard')}
          className={`flex items-center gap-2 px-4 py-3 border-b-2 font-semibold transition-colors ${
            activeTab === 'standard'
              ? 'border-accent text-accent'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          Standard Reports
        </button>
        <button
          onClick={() => setActiveTab('scheduled')}
          className={`flex items-center gap-2 px-4 py-3 border-b-2 font-semibold transition-colors ${
            activeTab === 'scheduled'
              ? 'border-accent text-accent'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          Scheduled
        </button>
        <button
          onClick={() => setActiveTab('custom')}
          className={`flex items-center gap-2 px-4 py-3 border-b-2 font-semibold transition-colors ${
            activeTab === 'custom'
              ? 'border-accent text-accent'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          <Zap className="w-4 h-4" />
          Custom Builder
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-3 border-b-2 font-semibold transition-colors ${
            activeTab === 'history'
              ? 'border-accent text-accent'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          History
        </button>
      </div>

      {/* ── Tab Content ── */}
      {activeTab === 'standard' && (
        <>
          {activeJobId && (
            <div className="mb-4">
              <ReportJobStatus jobId={activeJobId} />
            </div>
          )}

          {isError && (
            <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              Failed to load report catalog.
            </div>
          )}

          {/* ── Two-panel layout ── */}
          <div className="flex gap-6 min-h-[calc(100vh-260px)]">
            {/* Left panel — categories */}
            <div className="w-64 flex-shrink-0 bg-white rounded border border-gray-200 p-3 flex flex-col gap-1 self-start sticky top-6">
              <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gray-400">Categories</p>
              {isLoading && <p className="px-3 py-2 text-xs text-gray-500">Loading...</p>}
              {categories.map((cat) => (
                <CategoryPanel
                  key={cat.id}
                  category={cat}
                  isSelected={selectedId === cat.id}
                  onClick={() => setSelectedId(cat.id)}
                  isLocked={!cat.canGenerate}
                />
              ))}
            </div>

            {/* Right panel — report list */}
            <div className="flex-1 bg-white rounded border border-gray-200 overflow-hidden">
              {!selectedCategory ? (
                <div className="py-20 text-center text-sm text-gray-500">No reports available.</div>
              ) : (
                <>
                  {/* Panel header */}
                  <div className="flex items-center gap-4 px-6 py-5 border-b border-gray-100">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-accent flex-shrink-0">
                      {selectedCategory.icon}
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">{selectedCategory.label}</h2>
                      <p className="text-sm text-gray-500">{selectedCategory.description}</p>
                    </div>
                  </div>

                  {/* Report items or locked overlay */}
                  {selectedIsLocked ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center px-8">
                      <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                        <Lock className="w-7 h-7 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {selectedCategory.label} reports require{' '}
                        <span className="text-accent">
                          {selectedCategory.requiredTier === 'enterprise' ? 'Enterprise' : 'Growth'}
                        </span>
                      </h3>
                      <p className="text-sm text-gray-500 max-w-sm">
                        {hideUpgradePrompts
                          ? 'This category is currently unavailable for your tenant configuration.'
                          : `Upgrade your subscription to unlock ${selectedCategory.reports.length} additional reports in this category.`}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-50 p-2">
                      {selectedCategory.reports.map((r) => (
                        <ReportListItem
                          key={r.id}
                          report={r}
                          selected={selectedReportId === r.id}
                          onSelect={(nextReport) => {
                            setSelectedReportId(nextReport.id)
                            setSelectedFormat(nextReport.formats[0])
                          }}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* W5 right filter panel */}
            <div className="w-80 flex-shrink-0 bg-white rounded border border-gray-200 p-4 self-start sticky top-6 space-y-4">
              <div>
                <p className="text-label-md font-semibold text-gray-900">Report Panel</p>
                <p className="text-label-sm text-gray-500 mt-0.5">Configure filters then generate.</p>
              </div>

              {!selectedReport ? (
                <p className="text-body-sm text-gray-500">Select a report from the center panel.</p>
              ) : (
                <>
                  <div className="rounded-card border border-gray-200 bg-gray-50 p-3">
                    <p className="text-label-md font-semibold text-gray-900">{selectedReport.name}</p>
                    <p className="text-label-sm text-gray-600 mt-1">{selectedReport.description}</p>
                  </div>

                  <div>
                    <label className="block text-label-md font-medium text-gray-700 mb-1">Format</label>
                    <select
                      value={selectedFormat}
                      onChange={(event) => setSelectedFormat(event.target.value as 'pdf' | 'excel' | 'csv' | 'json')}
                      className="input-field"
                    >
                      {selectedReport.formats.map((format) => (
                        <option key={format} value={format}>
                          {format.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="block text-label-md font-medium text-gray-700 mb-1">Date From</label>
                      <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="input-field" />
                    </div>
                    <div>
                      <label className="block text-label-md font-medium text-gray-700 mb-1">Date To</label>
                      <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="input-field" />
                    </div>
                    <label className="inline-flex items-center gap-2 text-label-md text-gray-700">
                      <input
                        type="checkbox"
                        checked={includeArchived}
                        onChange={(event) => setIncludeArchived(event.target.checked)}
                        className="w-4 h-4 rounded border-gray-300"
                      />
                      Include archived records
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generateMutation.isPending || selectedIsLocked || !selectedReport.canGenerate}
                    className="w-full h-10 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Generate Report
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'scheduled' && <ScheduledReportsList />}
      {activeTab === 'custom' && <CustomReportBuilder />}
      {activeTab === 'history' && <ReportHistory />}
    </div>
  )
}
