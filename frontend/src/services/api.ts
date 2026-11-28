const configuredApiUrl = import.meta.env.VITE_API_BASE_URL?.trim()

export const API_BASE_URL = configuredApiUrl || ''

export function buildApiUrl(path: string): string {
  const normalizedPath = path.replace(/^\/+/, '')

  if (import.meta.env.DEV) {
    return `/api/${normalizedPath}`
  }

  if (!API_BASE_URL) {
    return `/${normalizedPath}`
  }

  const normalizedBaseUrl = API_BASE_URL.endsWith('/')
    ? API_BASE_URL
    : `${API_BASE_URL}/`

  return new URL(normalizedPath, normalizedBaseUrl).toString()
}
