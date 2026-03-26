import { lazy } from 'react'

const LoginForm = lazy(() => import('@/features/auth/components/LoginForm'))

export default function LoginPage() {
  return <LoginForm />
}

