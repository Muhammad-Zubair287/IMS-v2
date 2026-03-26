export const API_KEYS_SETTINGS_PATH = '/settings/api-keys'
export const API_KEYS_ENABLE_ENV_KEY = 'VITE_ENABLE_API_KEYS'

export function isApiKeysBackendEnabled(): boolean {
  return import.meta.env[API_KEYS_ENABLE_ENV_KEY] === 'true'
}
