export interface PlatformUser {
  _id: string
  email: string
  name: string
  role: 'super_admin' | 'platform_admin' | 'support_agent' | 'billing_admin' | 'developer' | 'read_only'
  isActive: boolean
  createdAt?: string
}

export interface InvitePlatformUserInput {
  email: string
  name: string
  role: PlatformUser['role']
}
