import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, Save, AlertCircle } from 'lucide-react'
import { saveCustomReportSchema } from '../schema'
import { useCustomReportSchema, usePreviewCustomReport, useSaveCustomReport } from '../hooks/useReports'
import { LockedFeatureCard } from '@/components/common/LockedFeatureCard'
import { useFeature } from '@/hooks/useFeature'
import type { Feature } from '@/constants/features'
import type { CustomReportField, CustomReportPreviewRow } from '../types'

export function CustomReportBuilder() {
  const canUseCustomReports = useFeature('customReports' as Feature)
  const [selectedCollection, setSelectedCollection] = useState<string>('')
  const [selectedFields, setSelectedFields] = useState<CustomReportField[]>([])
  const [previewData, setPreviewData] = useState<{ rows: CustomReportPreviewRow[]; total: number } | null>(null)
  const [showPreview, setShowPreview] = useState(false)

  const { data: schemaItems, isLoading: schemaLoading, error: schemaError } = useCustomReportSchema()
  const previewMutation = usePreviewCustomReport()
  const saveMutation = useSaveCustomReport()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(saveCustomReportSchema),
    defaultValues: {
      name: '',
      description: '',
      collection: selectedCollection,
      fields: [],
      isPublic: false,
    },
  })

  if (!canUseCustomReports) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <h1 className="text-display-sm font-bold text-gray-900 mb-6">Custom Reports</h1>
        <LockedFeatureCard
          feature="customReports"
          requiredTier="enterprise"
          description="Create custom reports by selecting specific fields, adding filters, and configuring how data is grouped and sorted."
        />
      </div>
    )
  }

  if (schemaLoading) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-6 h-6 rounded-full border-2 border-accent border-t-transparent" />
        </div>
      </div>
    )
  }

  if (schemaError) {
    return (
      <div className="px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
          <AlertCircle className="w-5 h-5" />
          <span>Failed to load schema. Please try again.</span>
        </div>
      </div>
    )
  }

  const currentSchema = schemaItems?.find((s) => s.name === selectedCollection)

  const handlePreview = async () => {
    if (!selectedCollection || selectedFields.length === 0) {
      alert('Please select a collection and at least one field.')
      return
    }

    try {
      const preview = await previewMutation.mutateAsync({
        collection: selectedCollection,
        fields: selectedFields,
        filters: undefined,
        limit: 10,
      })
      setPreviewData(preview)
      setShowPreview(true)
    } catch (err) {
      console.error('Preview failed:', err)
    }
  }

  const onSubmit = async (formData: any) => {
    const data = formData as any
    try {
      await saveMutation.mutateAsync({
        ...data,
        collection: selectedCollection,
        fields: selectedFields,
        filters: undefined,
      })
      alert('Report saved successfully!')
    } catch (err) {
      console.error('Save failed:', err)
    }
  }

  return (
    <div className="px-8 py-6 max-w-7xl mx-auto">
      <h1 className="text-display-sm font-bold text-gray-900 mb-6">Custom Report Builder</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Report Details */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Report Details</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Report Name</label>
              <input
                type="text"
                {...register('name')}
                placeholder="e.g., Monthly Inventory Summary"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
              />
              {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Collection</label>
              <select
                value={selectedCollection}
                onChange={(e) => setSelectedCollection(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="">Select a collection...</option>
                {schemaItems?.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                {...register('description')}
                placeholder="Optional description of this report"
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          </div>
        </div>

        {/* Field Selection */}
        {currentSchema && (
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Select Fields</h2>

            <div className="space-y-2">
              {currentSchema.fields.map((field) => (
                <label key={field.name} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded">
                  <input
                    type="checkbox"
                    checked={selectedFields.some((f) => f.name === field.name)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedFields([...selectedFields, field])
                      } else {
                        setSelectedFields(selectedFields.filter((f) => f.name !== field.name))
                      }
                    }}
                    className="w-4 h-4 rounded border-gray-300 text-accent"
                  />
                  <span className="text-sm text-gray-900">{field.label}</span>
                  <span className="ml-auto text-xs text-gray-500">{field.type}</span>
                </label>
              ))}
            </div>

            {selectedFields.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Selected Fields ({selectedFields.length})</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedFields.map((field) => (
                    <div key={field.name} className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-full">
                      <span className="text-sm text-blue-900">{field.label}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedFields(selectedFields.filter((f) => f.name !== field.name))}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePreview}
            disabled={previewMutation.isPending || !selectedCollection || selectedFields.length === 0}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
          >
            <Eye className="w-4 h-4" />
            Preview
          </button>

          <button
            type="submit"
            disabled={saveMutation.isPending || !selectedCollection || selectedFields.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
          >
            <Save className="w-4 h-4" />
            {saveMutation.isPending ? 'Saving...' : 'Save Report'}
          </button>
        </div>

        {/* Preview */}
        {showPreview && previewData && (
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Preview ({previewData.total} rows)</h2>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    {selectedFields.map((field) => (
                      <th key={field.name} className="px-4 py-2 text-left text-gray-700 font-semibold">
                        {field.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewData.rows.map((row, idx) => (
                    <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                      {selectedFields.map((field) => (
                        <td key={field.name} className="px-4 py-2 text-gray-900">
                          {String(row[field.name] ?? '-')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
