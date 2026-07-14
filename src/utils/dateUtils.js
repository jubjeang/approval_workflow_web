const TZ = 'Asia/Bangkok'

const parseApiDate = (value) => {
  if (!value) return null
  if (value instanceof Date) return value

  const text = String(value).trim()
  if (!text) return null

  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)
  const isDateTime = /^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}/.test(text)
  const normalized = isDateTime && !hasTimezone ? text.replace(' ', 'T') : text
  return new Date(normalized)
}

const getParts = (date, opts) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...opts })
      .formatToParts(date)
      .map(({ type, value }) => [type, value])
  )

export const formatDateForUI = (value) => {
  if (!value) return ''
  const date = parseApiDate(value)
  if (isNaN(date.getTime())) return ''
  const p = getParts(date, { day: '2-digit', month: '2-digit', year: 'numeric' })
  return `${p.day}-${p.month}-${p.year}`
}

export const formatDateTime = (value) => {
  if (!value) return '-'
  const date = parseApiDate(value)
  if (isNaN(date.getTime())) return '-'
  const p = getParts(date, {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  })
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`
}
