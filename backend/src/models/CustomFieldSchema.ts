import mongoose, { Document, Schema } from 'mongoose'
import { CUSTOM_FIELD_ENTITY_TYPES, CUSTOM_FIELD_TYPES } from '@/modules/customFields/customField.types'

export interface ICustomFieldOption {
  label: string
  value: string
}

export interface ICustomFieldSchema extends Document {
  tenantId: string
  entityType: (typeof CUSTOM_FIELD_ENTITY_TYPES)[number]
  key: string
  label: string
  type: (typeof CUSTOM_FIELD_TYPES)[number]
  required: boolean
  searchable: boolean
  showInList: boolean
  options?: ICustomFieldOption[]
  order: number
  isActive: boolean
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

const CustomFieldOptionSchema = new Schema<ICustomFieldOption>(
  {
    label: { type: String, required: true, trim: true, maxlength: 100 },
    value: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { _id: false },
)

const CustomFieldSchema = new Schema<ICustomFieldSchema>(
  {
    tenantId: { type: String, required: true, index: true },
    entityType: {
      type: String,
      enum: CUSTOM_FIELD_ENTITY_TYPES,
      required: true,
      index: true,
    },
    key: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
      immutable: true,
      index: true,
    },
    label: { type: String, required: true, trim: true, maxlength: 120 },
    type: {
      type: String,
      enum: CUSTOM_FIELD_TYPES,
      required: true,
    },
    required: { type: Boolean, default: false },
    searchable: { type: Boolean, default: false },
    showInList: { type: Boolean, default: false },
    options: {
      type: [CustomFieldOptionSchema],
      default: undefined,
    },
    order: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: String, required: true },
  },
  {
    timestamps: true,
    collection: 'custom_field_schemas',
  },
)

CustomFieldSchema.index({ tenantId: 1, entityType: 1, key: 1 }, { unique: true })
CustomFieldSchema.index({ tenantId: 1, entityType: 1, order: 1 })
CustomFieldSchema.index({ tenantId: 1, entityType: 1, isActive: 1, order: 1 })

export const CustomFieldSchemaModel = mongoose.model<ICustomFieldSchema>(
  'CustomFieldSchema',
  CustomFieldSchema,
)
