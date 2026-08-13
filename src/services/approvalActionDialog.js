import { reactive } from 'vue'

export const approvalActionState = reactive({
  dialog: null,
})

const ACTION_LABELS = {
  APPROVE: { title: 'Approve Document', message: 'Approve this document?', confirmLabel: 'Approve' },
  REJECT: { title: 'Reject Document', message: 'Reject this document?', confirmLabel: 'Reject' },
  RETURN: { title: 'Return Document', message: 'Return this document to the requester?', confirmLabel: 'Return' },
}

export const promptApprovalRemark = (action, options = {}) =>
  new Promise((resolve) => {
    const labels = ACTION_LABELS[action] || {}
    approvalActionState.dialog = {
      action,
      title: labels.title || 'Confirm Action',
      message: labels.message || '',
      confirmLabel: labels.confirmLabel || 'Confirm',
      required: action === 'REJECT' || action === 'RETURN',
      remark: '',
      error: '',
      requirePoNumber: action === 'APPROVE' && Boolean(options.requirePoNumber),
      poNumber: '',
      poNumberError: '',
      resolve,
    }
  })

export const closeApprovalActionDialog = (result) => {
  const current = approvalActionState.dialog
  approvalActionState.dialog = null
  current?.resolve?.(result)
}
