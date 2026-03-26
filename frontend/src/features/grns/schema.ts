import { z } from 'zod'

export const rejectGrnSchema = z.object({
  rejectionReason: z.string().min(1).max(500),
})

export type RejectGrnForm = z.infer<typeof rejectGrnSchema>
