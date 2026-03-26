import { z } from 'zod'

export const iotDeviceFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80, 'Name cannot exceed 80 characters'),
  deviceType: z.string().min(2, 'Device type must be at least 2 characters').max(60, 'Device type cannot exceed 60 characters'),
  warehouseId: z.string().min(1, 'Warehouse is required'),
  zone: z.string().max(60, 'Zone cannot exceed 60 characters').optional(),
  status: z.enum(['online', 'offline', 'maintenance']),
})

export type IoTDeviceFormValues = z.infer<typeof iotDeviceFormSchema>
