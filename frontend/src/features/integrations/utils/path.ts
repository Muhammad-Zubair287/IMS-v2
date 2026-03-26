export function getIntegrationIdFromPath(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean)
  const integrationsIndex = segments.findIndex((segment) => segment === 'integrations')

  if (integrationsIndex === -1) return ''

  const id = segments[integrationsIndex + 1]
  if (!id || id === 'amazon' || id === 'shopify' || id === 'erp') {
    return id ?? ''
  }

  return id
}
