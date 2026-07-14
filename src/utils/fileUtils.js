const GENERATED_PREFIX_PATTERNS = [
  /^\d{8,14}_[0-9a-f]{12}_/i,
  /^\d{8,14}_[0-9a-f]{6,32}[-_ ]+/i,
  /^\d{8,14}[-_ ]+/,
  /^approval_\d+_\d+[-_ ]+/i,
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[-_ ]+/i,
  /^[0-9a-f]{24,32}[-_ ]+/i,
]

export const ATTACHMENT_FIELDS = ['File1', 'File2', 'File3', 'File4']
export const MAX_ATTACHMENT_COUNT = ATTACHMENT_FIELDS.length

const decodeLatin1Mojibake = (value) => {
  const text = String(value || '')
  if (!/[ÃÂàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿ]/i.test(text)) return text

  try {
    const bytes = Uint8Array.from([...text].map((char) => char.charCodeAt(0) & 0xff))
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    return decoded.includes('\uFFFD') ? text : decoded
  } catch {
    return text
  }
}

export const displayAttachmentName = (value) => {
  const rawName = String(value || '').split(/[\\/]/).pop() || ''
  if (!rawName) return '-'

  try {
    const decoded = decodeLatin1Mojibake(decodeURIComponent(rawName))
    return GENERATED_PREFIX_PATTERNS.reduce((name, pattern) => name.replace(pattern, ''), decoded)
  } catch {
    const decoded = decodeLatin1Mojibake(rawName)
    return GENERATED_PREFIX_PATTERNS.reduce((name, pattern) => name.replace(pattern, ''), decoded)
  }
}

export const emptyEditableAttachments = () => ATTACHMENT_FIELDS.map(() => ({ file: null, name: '' }))

export const editableAttachmentsFromRecord = (record) =>
  ATTACHMENT_FIELDS.map((field) => ({ file: null, name: record?.[field] || '' }))

export const attachmentRowsFromRecord = (record) =>
  ATTACHMENT_FIELDS.map((field) => record?.[field])
    .filter(Boolean)
    .map((name) => ({ name, displayName: displayAttachmentName(name) }))
