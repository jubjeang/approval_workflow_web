const API_BASE = import.meta.env.VITE_API_APP_URL
const SESSION_KEY = 'approval_workflow_session_id'

const getStoredAuthToken = () =>
  localStorage.getItem('access_token') ||
  localStorage.getItem('authToken') ||
  sessionStorage.getItem('access_token') ||
  sessionStorage.getItem('authToken') ||
  ''

const getSessionId = () => {
  let sessionId = sessionStorage.getItem(SESSION_KEY)
  if (!sessionId) {
    sessionId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`
    sessionStorage.setItem(SESSION_KEY, sessionId)
  }
  return sessionId
}

const getRoute = () => `${window.location.pathname}${window.location.search}`

const sanitizeDetails = (value, depth = 0) => {
  if (value === null || value === undefined) return value
  if (depth > 4) return '[MaxDepth]'
  if (typeof value === 'string') return value.length > 1000 ? `${value.slice(0, 1000)}...` : value
  if (typeof value !== 'object') return value
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => sanitizeDetails(item, depth + 1))

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      ['password', 'token', 'access_token', 'authtoken', 'authorization'].includes(String(key).toLowerCase())
        ? '[REDACTED]'
        : sanitizeDetails(item, depth + 1),
    ])
  )
}

export const logClientEvent = (entry = {}) => {
  const route = String(entry.route || '')
  if (!API_BASE || route.includes('/api/logs/client') || route.includes('/client-logs')) return

  const token = getStoredAuthToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const payload = {
    level: entry.level || 'INFO',
    eventType: entry.eventType || 'client_event',
    appArea: entry.appArea || 'frontend',
    route: entry.route || getRoute(),
    message: entry.message || 'Client event',
    statusCode: entry.statusCode || null,
    durationMs: entry.durationMs || null,
    sessionId: getSessionId(),
    correlationId: entry.correlationId || null,
    details: sanitizeDetails(entry.details || {}),
    stackTrace: entry.stackTrace || null,
  }

  fetch(`${API_BASE}/api/logs/client`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {})
}

export const logClientError = (error, details = {}) => {
  logClientEvent({
    level: 'ERROR',
    eventType: 'client_error',
    message: error?.message || String(error || 'Client error'),
    details,
    stackTrace: error?.stack || null,
  })
}

export const initApplicationLogger = () => {
  window.addEventListener('error', (event) => {
    logClientError(event.error || event.message, {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    })
  })

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason
    logClientError(reason instanceof Error ? reason : new Error(String(reason || 'Unhandled promise rejection')), {
      type: 'unhandledrejection',
    })
  })
}
