import { z } from 'zod'

export const customFieldOptionSchema = z.object({
  label: z.string().min(1).max(100),
  value: z.string().min(1).max(100),
})

export const customFieldSchema = z.object({
  key: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z][a-z0-9_]*$/, 'Key must be snake_case and start with a letter'),
  label: z.string().min(1).max(120),
  type: z.enum(['text', 'number', 'boolean', 'date', 'select', 'multi_select', 'url', 'email']),
  required: z.boolean().default(false),
  searchable: z.boolean().default(false),
  showInList: z.boolean().default(false),
  optionsRaw: z.string().default(''),
})

export type CustomFieldFormInput = z.input<typeof customFieldSchema>
export type CustomFieldFormOutput = z.output<typeof customFieldSchema>
