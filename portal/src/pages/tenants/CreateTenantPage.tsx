import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from '@tanstack/react-router'
import { useCreateTenant } from '@/features/tenants/hooks/useTenants'

const createTenantSchema = z.object({
  name: z.string().min(2, 'Company name is required'),
  slug: z.string().min(2, 'Slug is required'),
  ownerEmail: z.string().email('Valid owner email is required'),
  adminFirstName: z.string().min(1, 'Admin first name is required'),
  adminLastName: z.string().min(1, 'Admin last name is required'),
  tier: z.enum(['starter', 'growth', 'enterprise']),
  industry: z.enum(['retail', 'manufacturing', 'wholesale', 'ecommerce', 'healthcare', 'distribution', 'other']),
  trialDays: z.coerce.number().int().min(0).max(90),
})

type CreateTenantValues = z.infer<typeof createTenantSchema>

export default function CreateTenantPage() {
  const router = useRouter()
  const createTenant = useCreateTenant()

  const form = useForm<CreateTenantValues>({
    resolver: zodResolver(createTenantSchema),
    defaultValues: {
      name: '',
      slug: '',
      ownerEmail: '',
      adminFirstName: '',
      adminLastName: '',
      tier: 'starter',
      industry: 'retail',
      trialDays: 14,
    },
  })

  const onSubmit = async (values: CreateTenantValues) => {
    await createTenant.mutateAsync(values)
    void router.navigate({ to: '/tenants' as never })
  }

  return (
    <div className="mx-auto max-w-screen-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Create Tenant</h1>
        <p className="mt-1 text-sm text-gray-500">Create a new tenant with plan and admin details.</p>
      </div>

      <form className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-6 shadow-card md:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)}>
        <input className="rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Company name" {...form.register('name')} />
        <input className="rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Slug" {...form.register('slug')} />
        <input className="rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Owner email" {...form.register('ownerEmail')} />
        <select className="rounded-lg border border-gray-200 px-3 py-2 text-sm" {...form.register('tier')}>
          <option value="starter">Starter</option>
          <option value="growth">Growth</option>
          <option value="enterprise">Enterprise</option>
        </select>
        <input className="rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Admin first name" {...form.register('adminFirstName')} />
        <input className="rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Admin last name" {...form.register('adminLastName')} />
        <select className="rounded-lg border border-gray-200 px-3 py-2 text-sm" {...form.register('industry')}>
          <option value="retail">Retail</option>
          <option value="manufacturing">Manufacturing</option>
          <option value="wholesale">Wholesale</option>
          <option value="ecommerce">Ecommerce</option>
          <option value="healthcare">Healthcare</option>
          <option value="distribution">Distribution</option>
          <option value="other">Other</option>
        </select>
        <input type="number" className="rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Trial days" {...form.register('trialDays')} />

        <div className="md:col-span-2 flex justify-end">
          <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50" disabled={createTenant.isPending}>
            {createTenant.isPending ? 'Creating...' : 'Create Tenant'}
          </button>
        </div>
      </form>
    </div>
  )
}
