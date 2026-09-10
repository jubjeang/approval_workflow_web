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

const ADVANCE_SETTLEMENT_DOC_TYPE_ID = 7

// How many attachment slots (File1..File4) a doc type gets: Free Form and
// Petty Cash Settlement keep all 4, Advance Settlement gets none, everything
// else gets a single optional slot. `isFreeForm`/`isPettyCashSettlement`/
// `docTypeId` are all optional so existing call sites (mid-migration) keep
// working and default to the safe single-slot case.
const attachmentSlotCount = ({ isFreeForm = false, isPettyCashSettlement = false, docTypeId = null } = {}) => {
  if (isFreeForm || isPettyCashSettlement) return MAX_ATTACHMENT_COUNT
  if (docTypeId === ADVANCE_SETTLEMENT_DOC_TYPE_ID) return 0
  return 1
}

export const emptyEditableAttachments = (options = {}) =>
  ATTACHMENT_FIELDS.slice(0, attachmentSlotCount(options)).map(() => ({ file: null, name: '' }))

export const editableAttachmentsFromRecord = (record, options = {}) =>
  ATTACHMENT_FIELDS.slice(0, attachmentSlotCount(options)).map((field) => ({ file: null, name: record?.[field] || '' }))

export const attachmentRowsFromRecord = (record) =>
  ATTACHMENT_FIELDS.map((field) => record?.[field])
    .filter(Boolean)
    .map((name) => ({ name, displayName: displayAttachmentName(name) }))
