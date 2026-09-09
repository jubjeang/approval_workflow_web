import { computed, nextTick, ref, unref } from 'vue'
import { saveAs } from 'file-saver'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { fetchJson } from '@/services/api'
import { notifyError } from '@/services/notify'
import { normalizeOptionalApprovalStatus } from '@/utils/workflowText'
import {
  fillReportWorkbook,
  getTemplateForDocType,
  readTemplateWorkbook,
  reportWorkbookToHtml,
  buildReportPrintDocument,
  writeWorkbookBlob,
} from '@/utils/reportTemplate'

const API_BASE = import.meta.env.VITE_API_APP_URL

const isApproved = (record) => {
  const approveStatus = normalizeOptionalApprovalStatus(record?.ApproveStatus)
  const docStatus = normalizeOptionalApprovalStatus(record?.DocStatus)
  return approveStatus === 'Approved' || docStatus === 'Approved'
}

export const useApprovalReport = ({ approvalId, onUnauthorized } = {}) => {
  const loading = ref(true)
  const exportingPdf = ref(false)
  const errorMessage = ref('')
  const detail = ref(null)
  const workbook = ref(null)
  const sheetHtml = ref('')
  const reportSheetRef = ref(null)

  const canExport = computed(() => Boolean(detail.value && workbook.value && !loading.value && !errorMessage.value))

  const currentApprovalId = () => (typeof approvalId === 'function' ? approvalId() : unref(approvalId))

  const getFileBaseName = () => {
    const id = currentApprovalId()
    const docNo = String(detail.value?.DocNo || `approval-${id}`).replace(/[\\/:*?"<>|]+/g, '-')
    return `${docNo}-report`
  }

  const renderWorkbook = () => {
    sheetHtml.value = workbook.value && detail.value ? reportWorkbookToHtml(workbook.value, detail.value) : ''
  }

  const loadReport = async () => {
    loading.value = true
    errorMessage.value = ''

    try {
      const id = currentApprovalId()
      const data = await fetchJson(`${API_BASE}/api/approvals/${id}`)
      if (!isApproved(data)) {
        errorMessage.value = 'Report is available only for Approved documents.'
        return
      }

      const template = getTemplateForDocType(data.DocTypeName || data.DocumentType || data.DocType)
      if (!template) {
        errorMessage.value = 'No report template found for this document type.'
        return
      }

      let costSheet = { items: [] }
      try { costSheet = await fetchJson(`${API_BASE}/api/approvals/${id}/cost-sheet`) } catch (_) {}

      let compareData = { vendors: [], items: [] }
      try { compareData = await fetchJson(`${API_BASE}/api/approvals/${id}/compare-data`) } catch (_) {}

      let pettyCashSettlementItems = { items: [], categories: [] }
      try {
        const [itemsData, categories] = await Promise.all([
          fetchJson(`${API_BASE}/api/approvals/${id}/pettycash-settlement-items`),
          fetchJson(`${API_BASE}/api/pettycash-settlement/categories`),
        ])
        pettyCashSettlementItems = { items: itemsData.items || [], categories: categories || [] }
      } catch (_) {}

      const loadedWorkbook = await readTemplateWorkbook(template)
      detail.value = { ...data, costSheet, compareData, pettyCashSettlementItems }
      workbook.value = fillReportWorkbook(loadedWorkbook, detail.value)
      renderWorkbook()
    } catch (err) {
      console.error('Load report failed:', err)
      if (err?.status === 401) {
        onUnauthorized?.()
        return
      }
      errorMessage.value = err.message || 'Failed to load report.'
    } finally {
      loading.value = false
    }
  }

  const printReport = async () => {
    await nextTick()
    const frame = document.createElement('iframe')
    frame.setAttribute('title', 'Print report')
    frame.style.position = 'fixed'
    frame.style.right = '0'
    frame.style.bottom = '0'
    frame.style.width = '0'
    frame.style.height = '0'
    frame.style.border = '0'
    document.body.appendChild(frame)

    const printDoc = frame.contentWindow?.document
    if (!printDoc) {
      frame.remove()
      return
    }

    printDoc.open()
    printDoc.write(buildReportPrintDocument(sheetHtml.value, getFileBaseName()))
    printDoc.close()

    const cleanup = () => {
      frame.remove()
      window.removeEventListener('focus', cleanup)
    }

    setTimeout(() => {
      frame.contentWindow?.focus()
      frame.contentWindow?.print()
      window.addEventListener('focus', cleanup, { once: true })
      setTimeout(cleanup, 30000)
    }, 250)
  }

  const exportPdf = async () => {
    if (!reportSheetRef.value || exportingPdf.value) return
    exportingPdf.value = true
    try {
      await nextTick()
      const canvas = await html2canvas(reportSheetRef.value, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
      })
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const imageWidth = pageWidth
      const imageHeight = (canvas.height * imageWidth) / canvas.width
      let heightLeft = imageHeight
      let y = 0
      const imageData = canvas.toDataURL('image/png')

      pdf.addImage(imageData, 'PNG', 0, y, imageWidth, imageHeight)
      heightLeft -= pageHeight

      while (heightLeft > 0) {
        y = heightLeft - imageHeight
        pdf.addPage()
        pdf.addImage(imageData, 'PNG', 0, y, imageWidth, imageHeight)
        heightLeft -= pageHeight
      }

      pdf.save(`${getFileBaseName()}.pdf`)
    } catch (err) {
      console.error('Export PDF failed:', err)
      notifyError(err.message || 'Failed to export PDF.')
    } finally {
      exportingPdf.value = false
    }
  }

  const exportExcel = () => {
    if (!workbook.value) return
    saveAs(writeWorkbookBlob(workbook.value), `${getFileBaseName()}.xlsx`)
  }

  return {
    loading,
    exportingPdf,
    errorMessage,
    detail,
    workbook,
    sheetHtml,
    reportSheetRef,
    canExport,
    loadReport,
    printReport,
    exportPdf,
    exportExcel,
  }
}
