import { logClientEvent } from '@/services/applicationLogger'

const getStoredAuthToken = () =>
  localStorage.getItem('access_token') ||
  localStorage.getItem('authToken') ||
  sessionStorage.getItem('access_token') ||
  sessionStorage.getItem('authToken') ||
  ''

export const buildAuthHeaders = (extraHeaders = {}) => {
  const token = getStoredAuthToken()

  return token
    ? {
        Authorization: `Bearer ${token}`,
        ...extraHeaders,
      }
    : { ...extraHeaders }
}

const buildErrorMessage = (data, fallback) => {
  if (typeof data === 'object' && data !== null) {
    const main = data.message || data.error || fallback || 'Request failed'
    return data.detail ? `${main}: ${data.detail}` : main
  }

  return data || fallback || 'Request failed'
}

export const fetchJson = async (url, options = {}) => {
  const startedAt = performance.now()
  const response = await fetch(url, {
    ...options,
    headers: buildAuthHeaders(options.headers || {}),
  })

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await response.json() : await response.text()

  if (!response.ok) {
    const error = new Error(buildErrorMessage(data, response.statusText))
    error.status = response.status
    error.data = data
    if (!String(url).includes('/api/logs/client')) {
      logClientEvent({
        level: response.status >= 500 ? 'ERROR' : 'WARN',
        eventType: 'api_error',
        appArea: 'api',
        route: String(url),
        statusCode: response.status,
        durationMs: Math.round(performance.now() - startedAt),
        message: error.message,
        details: {
          method: options.method || 'GET',
          response: data,
        },
      })
    }
    throw error
  }

  return data
}
