import { Plus, Edit2, Pause, Play, Zap, Trash2, AlertCircle } from 'lucide-react'
import {
  useScheduledReportsList,
  useDeleteScheduledReport,
  usePauseScheduledReport,
  useResumeScheduledReport,
  useRunScheduledReportNow,
} from '../hooks/useReports'
import { LockedFeatureCard } from '@/components/common/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import type { Feature } from '@/constants/features'

export function ScheduledReportsList() {
  const canUseScheduledReports = useFeature('scheduledReports' as Feature)


  const { data: listResult, isLoading, error } = useScheduledReportsList()
  const deleteMutation = useDeleteScheduledReport()
  const pauseMutation = usePauseScheduledReport()
  const resumeMutation = useResumeScheduledReport()
  const runNowMutation = useRunScheduledReportNow()

  if (!canUseScheduledReports) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <h1 className="text-display-sm font-bold text-gray-900 mb-6">Scheduled Reports</h1>
        <LockedFeatureCard
          feature="scheduledReports"
          requiredTier="enterprise"
          description="Set up recurring reports that run automatically on your chosen schedule and are delivered to your team."
        />
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-6 h-6 rounded-full border-2 border-accent border-t-transparent" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
          <AlertCircle className="w-5 h-5" />
          <span>Failed to load scheduled reports. Please try again.</span>
        </div>
      </div>
    )
  }

  const reports = listResult?.reports ?? []

  if (reports.length === 0) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-display-sm font-bold text-gray-900">Scheduled Reports</h1>
          <button className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-blue-700 font-semibold">
            <Plus className="w-4 h-4" />
            Create Report
          </button>
        </div>

        <div className="flex flex-col items-center gap-2 py-16">
          <Zap className="w-12 h-12 text-gray-300" />
          <p className="text-gray-600 font-semibold">No scheduled reports yet</p>
          <p className="text-gray-500 text-sm">Create your first scheduled report to automate recurring exports.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-display-sm font-bold text-gray-900">Scheduled Reports</h1>
        <button className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-blue-700 font-semibold">
          <Plus className="w-4 h-4" />
          Create Report
        </button>
      </div>

      <div className="space-y-4">
        {reports.map((report) => (
          <div
            key={report.id}
            className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 text-lg">{report.name}</h3>
                {report.description && <p className="text-gray-600 text-sm mt-1">{report.description}</p>}
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${report.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                {report.active ? 'Active' : 'Paused'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4 text-sm">
              <div>
                <span className="text-gray-500">Type</span>
                <p className="font-medium text-gray-900">{report.type}</p>
              </div>
              <div>
                <span className="text-gray-500">Format</span>
                <p className="font-medium text-gray-900">{report.format.toUpperCase()}</p>
              </div>
              <div>
                <span className="text-gray-500">Frequency</span>
                <p className="font-medium text-gray-900 capitalize">{report.schedule.frequency}</p>
              </div>
              <div>
                <span className="text-gray-500">Recipients</span>
                <p className="font-medium text-gray-900">{report.recipients.length}</p>
              </div>
            </div>

            {report.lastRunAt && (
              <p className="text-gray-500 text-xs mb-4">Last run: {new Date(report.lastRunAt).toLocaleDateString()}</p>
            )}

            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                disabled
                className="p-2 text-gray-600 hover:text-accent hover:bg-blue-50 rounded-lg transition-colors"
                title="Edit flow will be added with scheduled report form"
              >
                <Edit2 className="w-4 h-4" />
              </button>

              {report.active ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    pauseMutation.mutate(report.id)
                  }}
                  disabled={pauseMutation.isPending}
                  className="p-2 text-gray-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                  title="Pause"
                >
                  <Pause className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    resumeMutation.mutate(report.id)
                  }}
                  disabled={resumeMutation.isPending}
                  className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                  title="Resume"
                >
                  <Play className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation()
                  runNowMutation.mutate(report.id)
                }}
                disabled={runNowMutation.isPending}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                title="Run Now"
              >
                <Zap className="w-4 h-4" />
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation()
                  if (confirm(`Delete "${report.name}"?`)) {
                    deleteMutation.mutate(report.id)
                  }
                }}
                disabled={deleteMutation.isPending}
                className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
