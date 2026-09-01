const STEP_LABEL_MAP = {
  '\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'Approval',
  '\u0e2b\u0e31\u0e27\u0e2b\u0e19\u0e49\u0e32\u0e07\u0e32\u0e19\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'Manager Approval',
  '\u0e40\u0e25\u0e02\u0e32\u0e19\u0e38\u0e01\u0e32\u0e23\u0e1c\u0e39\u0e49\u0e2d\u0e33\u0e19\u0e27\u0e22\u0e01\u0e32\u0e23\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'Director Secretary Approval',
  '\u0e40\u0e25\u0e02\u0e32\u0e19\u0e32\u0e22\u0e43\u0e2b\u0e0d\u0e48\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'Director Secretary Approval',
  '\u0e40\u0e25\u0e02\u0e32\u0e19\u0e32\u0e22\u0e43\u0e2b\u0e0d\u0e48 Approval': 'Director Secretary Approval',
  'Director \u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'Director Approval',
  'CEO \u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'CEO Approval',
  'CFO \u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'CFO Approval',
  '\u0e1c\u0e39\u0e49\u0e08\u0e31\u0e14\u0e01\u0e32\u0e23\u0e1a\u0e31\u0e0d\u0e0a\u0e35\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'F&A Manager Approval',
  '\u0e1c\u0e39\u0e49\u0e08\u0e31\u0e14\u0e01\u0e32\u0e23\u0e08\u0e31\u0e14\u0e0b\u0e37\u0e49\u0e2d\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'Admin Approval',
}

const STATUS_LABEL_MAP = {
  APPROVE: 'Approved',
  APPROVED: 'Approved',
  REJECT: 'Rejected',
  REJECTED: 'Rejected',
  RETURN: 'Returned',
  RETURNED: 'Returned',
  DRAFT: 'Draft',
  INPROCESS: 'In Progress',
  INPROCESSING: 'In Progress',
  PENDING: 'Waiting for Approval',
  'IN PROGRESS': 'In Progress',
  'WAITING FOR APPROVAL': 'Waiting for Approval',
  '\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'Approve',
  '\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34\u0e41\u0e25\u0e49\u0e27': 'Approved',
  '\u0e44\u0e21\u0e48\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'Rejected',
  '\u0e15\u0e35\u0e01\u0e25\u0e31\u0e1a': 'Returned',
  '\u0e23\u0e2d\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34': 'Waiting for Approval',
}

export const decodeLegacyText = (value) => {
  const text = String(value || '').trim()
  if (!text) return ''

  try {
    const decoded = decodeURIComponent(escape(text))
    return /[\u0E00-\u0E7F]/.test(decoded) ? decoded : text
  } catch {
    return text
  }
}

export const normalizeWorkflowStepName = (value) => {
  const text = decodeLegacyText(value)
  if (!text) return '-'
  if (STEP_LABEL_MAP[text]) return STEP_LABEL_MAP[text]

  return text
    .replace('\u0e2b\u0e31\u0e27\u0e2b\u0e19\u0e49\u0e32\u0e07\u0e32\u0e19', 'Manager')
    .replace('\u0e40\u0e25\u0e02\u0e32\u0e19\u0e38\u0e01\u0e32\u0e23\u0e1c\u0e39\u0e49\u0e2d\u0e33\u0e19\u0e27\u0e22\u0e01\u0e32\u0e23', 'Director Secretary')
    .replace('\u0e40\u0e25\u0e02\u0e32\u0e19\u0e32\u0e22\u0e43\u0e2b\u0e0d\u0e48', 'Director Secretary')
    .replace(/\u0e1c\u0e39\u0e49\u0e08\u0e31\u0e14\u0e01\u0e32\u0e23\u0e1a\u0e31\u0e0d\u0e0a\u0e35\s*\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34/, 'F&A Manager Approval')
    .replace(/\u0e1c\u0e39\u0e49\u0e08\u0e31\u0e14\u0e01\u0e32\u0e23\u0e08\u0e31\u0e14\u0e0b\u0e37\u0e49\u0e2d\s*\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34/, 'Admin Approval')
    .replace('\u0e1c\u0e39\u0e49\u0e2d\u0e33\u0e19\u0e27\u0e22\u0e01\u0e32\u0e23', 'Director')
    .replace(/\s*\u0e2d\u0e19\u0e38\u0e21\u0e31\u0e15\u0e34/g, ' Approval')
    .trim()
}

export const normalizeApprovalStatus = (value) => {
  const text = decodeLegacyText(value)
  if (!text) return '-'

  const upper = text.toUpperCase()
  if (STATUS_LABEL_MAP[upper]) return STATUS_LABEL_MAP[upper]
  if (STATUS_LABEL_MAP[text]) return STATUS_LABEL_MAP[text]
  if (STEP_LABEL_MAP[text]) return STEP_LABEL_MAP[text]

  if (text.startsWith('\u0e23\u0e2d')) {
    const waitingTarget = text.replace(/^\u0e23\u0e2d\s*/, '').trim()
    const normalizedTarget = normalizeWorkflowStepName(waitingTarget)
    return normalizedTarget === 'Approval' ? 'Waiting for Approval' : `Waiting for ${normalizedTarget}`
  }

  return text
}

export const normalizeOptionalApprovalStatus = (value) => {
  const text = decodeLegacyText(value)
  return text ? normalizeApprovalStatus(text) : ''
}

const COMPLETED_STEP_STATUSES = new Set(['APPROVED', 'APPROVED_BY_OTHER', 'SKIPPED'])

const aggregateWorkflowStatus = (steps) => {
  const statuses = steps.map((step) => String(step.status || '').toUpperCase()).filter(Boolean)
  if (statuses.includes('REJECTED')) return 'REJECTED'
  if (statuses.includes('RETURNED')) return 'RETURNED'
  if (statuses.includes('PENDING')) return 'PENDING'
  if (statuses.length && statuses.every((s) => COMPLETED_STEP_STATUSES.has(s))) return 'APPROVED'
  return statuses[0] || ''
}

export const groupWorkflowSteps = (steps = []) => {
  const groups = new Map()

  for (const step of steps) {
    const label = normalizeWorkflowStepName(step.step_name)
    const key = step.id === 'requester-start' ? step.id : `${step.step_no ?? ''}|${label}`
    const approver = step.ApproverName || step.ApproverUsername || ''

    if (!groups.has(key)) {
      groups.set(key, {
        ...step,
        id: step.id || key,
        step_name: label,
        _steps: [],
        _approvers: [],
      })
    }

    const group = groups.get(key)
    group._steps.push(step)
    if (approver && !group._approvers.includes(approver)) {
      group._approvers.push(approver)
    }
  }

  return [...groups.values()].map(({ _steps, _approvers, ...step }) => ({
    ...step,
    status: aggregateWorkflowStatus(_steps),
    ApproverName: _approvers.join(', ') || step.ApproverName || step.ApproverUsername || step.status || '-',
  }))
}

export const workflowStatusSymbol = (status) => {
  if (status === 'CREATED') return '\u2713'
  if (status === 'APPROVED') return '\u2713'
  if (status === 'APPROVED_BY_OTHER') return '\u2713'
  if (status === 'PENDING') return '...'
  if (status === 'REJECTED') return '!'
  if (status === 'RETURNED') return '<'
  if (status === 'SKIPPED') return '-'
  return 'o'
}
