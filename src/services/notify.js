import { reactive } from 'vue'

export const notifyState = reactive({
  dialog: null,
})

const openDialog = ({
  type = 'info',
  title = '',
  message = '',
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  showCancel = false,
} = {}) =>
  new Promise((resolve) => {
    notifyState.dialog = {
      type,
      title,
      message: String(message || ''),
      confirmLabel,
      cancelLabel,
      showCancel,
      resolve,
    }
  })

export const closeNotification = (result = true) => {
  const current = notifyState.dialog
  notifyState.dialog = null
  current?.resolve?.(result)
}

export const showLoadingNotification = (message, options = {}) => {
  notifyState.dialog = {
    type: 'loading',
    title: options.title || 'Processing',
    message: String(message || ''),
    confirmLabel: '',
    cancelLabel: '',
    showCancel: false,
    loading: true,
    resolve: null,
  }
}

export const closeLoadingNotification = () => {
  if (notifyState.dialog?.loading) {
    notifyState.dialog = null
  }
}

export const notifyInfo = (message, options = {}) =>
  openDialog({
    type: 'info',
    title: 'Information',
    message,
    ...options,
  })

export const notifySuccess = (message, options = {}) =>
  openDialog({
    type: 'success',
    title: 'Completed',
    message,
    ...options,
  })

export const notifyWarning = (message, options = {}) =>
  openDialog({
    type: 'warning',
    title: 'Please Check',
    message,
    ...options,
  })

export const notifyError = (message, options = {}) =>
  openDialog({
    type: 'error',
    title: 'Unable to Continue',
    message,
    ...options,
  })

export const notifyAlert = (message, options = {}) =>
  openDialog({
    type: options.type || 'info',
    title: options.title || 'Notice',
    message,
    ...options,
  })

export const notifyConfirm = (message, options = {}) =>
  openDialog({
    type: options.type || 'warning',
    title: options.title || 'Confirm Action',
    message,
    confirmLabel: options.confirmLabel || 'Confirm',
    cancelLabel: options.cancelLabel || 'Cancel',
    showCancel: true,
    ...options,
  })

export const runConfirmedAction = async (options, action) => {
  const confirmed = await notifyConfirm(options.confirmMessage, options.confirmOptions || {})
  if (!confirmed) return { confirmed: false }

  showLoadingNotification(options.loadingMessage || 'Please wait...', options.loadingOptions || {})
  try {
    const result = await action()
    return { confirmed: true, result }
  } finally {
    closeLoadingNotification()
  }
}
