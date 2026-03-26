import { useEffect } from 'react'
import { CheckCircle, AlertCircle, Clock, Download, Share2, Trash2 } from 'lucide-react'
import { useReportJob, useCancelReportJob } from '../hooks/useReports'
import { getReportJobStatusLabel, ACTIVE_REPORT_JOB_STATUSES, TERMINAL_REPORT_JOB_STATUSES } from '../utils/reportJobState'
import type { ReportJob } from '../types'

interface ReportJobStatusProps {
  jobId: string
  onComplete?: (job: ReportJob) => void
}

export function ReportJobStatus({ jobId, onComplete }: ReportJobStatusProps) {
  const { data: job, isLoading, error } = useReportJob(jobId)
  const cancelMutation = useCancelReportJob()

  useEffect(() => {
    if (job && TERMINAL_REPORT_JOB_STATUSES.includes(job.status)) {
      onComplete?.(job)
    }
  }, [job, onComplete])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin w-6 h-6 rounded-full border-2 border-accent border-t-transparent" />
      </div>
    )
  }

  if (error || !job) {
    return (
      <div className="flex items-center gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
        <AlertCircle className="w-5 h-5 flex-shrink-0" />
        <span>Failed to load report status. Please try again.</span>
      </div>
    )
  }

  const isActive = ACTIVE_REPORT_JOB_STATUSES.includes(job.status)
  const isComplete = job.status === 'complete'
  const isFailed = job.status === 'failed'

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-gray-900">Report Generation Status</h3>
        <span
          className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold ${
            isComplete
              ? 'bg-green-100 text-green-700'
              : isFailed
                ? 'bg-red-100 text-red-700'
                : 'bg-blue-100 text-blue-700'
          }`}
        >
          {isComplete && <CheckCircle className="w-4 h-4" />}
          {isFailed && <AlertCircle className="w-4 h-4" />}
          {isActive && <Clock className="w-4 h-4" />}
          {getReportJobStatusLabel(job.status)}
        </span>
      </div>

      {/* Progress Bar (for active jobs) */}
      {isActive && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Progress</span>
            <span className="text-sm font-semibold text-gray-900">{Math.round(job.progress)}%</span>
          </div>
          <progress
            className="w-full h-2 rounded-full"
            value={Math.max(0, Math.min(100, job.progress))}
            max={100}
          />
        </div>
      )}

      {/* Details Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm">
        <div>
          <span className="text-gray-500">Type</span>
          <p className="font-medium text-gray-900">{job.type}</p>
        </div>
        <div>
          <span className="text-gray-500">Format</span>
          <p className="font-medium text-gray-900">{job.format.toUpperCase()}</p>
        </div>
        <div>
          <span className="text-gray-500">Queued At</span>
          <p className="font-medium text-gray-900">{new Date(job.queuedAt).toLocaleString()}</p>
        </div>
        {job.rowCount && (
          <div>
            <span className="text-gray-500">Rows</span>
            <p className="font-medium text-gray-900 tabular-nums">{job.rowCount.toLocaleString()}</p>
          </div>
        )}
      </div>

      {/* Duration (for completed jobs) */}
      {job.durationMs && (
        <div className="mb-6 p-3 bg-gray-50 rounded-lg">
          <span className="text-sm text-gray-600">Duration: </span>
          <span className="text-sm font-semibold text-gray-900">{(job.durationMs / 1000).toFixed(2)}s</span>
        </div>
      )}

      {/* Error Message (if failed) */}
      {isFailed && job.errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm font-semibold text-red-900 mb-1">Error</p>
          <p className="text-sm text-red-700">{job.errorMessage}</p>
          {job.errorCode && <p className="text-xs text-red-600 mt-1">Code: {job.errorCode}</p>}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 justify-end">
        {isActive && (
          <button
            onClick={() => cancelMutation.mutate(job.id)}
            disabled={cancelMutation.isPending}
            className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 text-sm font-semibold"
          >
            Cancel
          </button>
        )}

        {isComplete && job.downloadUrl && (
          <>
            <a
              href={job.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              <Download className="w-4 h-4" />
              Download
            </a>
            <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <Share2 className="w-4 h-4" />
            </button>
          </>
        )}

        {isComplete && (
          <button className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}
