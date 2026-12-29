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

// For binding to <input type="date">, which requires a plain "YYYY-MM-DD"
// value - a raw ISO datetime (e.g. from a SQL DATETIME column) is converted
// to the Bangkok-local calendar date first so it doesn't shift a day off.
export const toDateInputValue = (value) => {
  if (!value) return ''
  const date = parseApiDate(value)
  if (isNaN(date.getTime())) return ''
  const p = getParts(date, { day: '2-digit', month: '2-digit', year: 'numeric' })
  return `${p.year}-${p.month}-${p.day}`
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
