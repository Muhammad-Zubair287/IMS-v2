import { z } from 'zod'

export const WEBHOOK_EVENT_OPTIONS = [
  'inventory.low_stock',
  'inventory.stock_adjusted',
  'inventory.stock_transfer_completed',
  'purchase_order.created',
  'purchase_order.received',
  'product.created',
  'product.updated',
] as const

const webhookModeSchema = z.enum(['create', 'edit'])

export const webhookFormSchema = z
  .object({
    mode: webhookModeSchema,
    name: z.string().min(2, 'Name must be at least 2 characters').max(80, 'Name cannot exceed 80 characters'),
    description: z.string().max(240, 'Description cannot exceed 240 characters').optional(),
    url: z.string().url('Enter a valid HTTPS endpoint URL'),
    secret: z.string().optional(),
    events: z.array(z.string()).min(1, 'Select at least one webhook event'),
    status: z.enum(['active', 'inactive']),
    maxRetries: z.coerce.number().int().min(0, 'Must be 0 or greater').max(10, 'Cannot exceed 10 retries'),
    retryBackoffMultiplier: z.coerce.number().min(1, 'Must be at least 1').max(5, 'Cannot exceed 5'),
  })
  .superRefine((value, ctx) => {
    const secretValue = value.secret?.trim() ?? ''

    if (value.mode === 'create' && secretValue.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['secret'],
        message: 'Secret is required and must be at least 8 characters',
      })
    }

    if (value.mode === 'edit' && secretValue.length > 0 && secretValue.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['secret'],
        message: 'If provided, secret must be at least 8 characters',
      })
    }
  })

export type WebhookFormValues = z.infer<typeof webhookFormSchema>
