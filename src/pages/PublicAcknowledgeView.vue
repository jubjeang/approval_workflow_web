<template>
  <section class="approve-shell public">
    <div class="approve-frame">
      <div class="approve-head">
        <div>
          <h2>Document Acknowledgement</h2>
          <p>Confirm that you have seen this document from the email link.</p>
        </div>
        <button class="close-btn" @click="closeView">Close</button>
      </div>

      <div v-if="loading" class="state-card">Loading details...</div>
      <div v-else-if="errorMessage" class="state-card error">{{ errorMessage }}</div>

      <div v-else-if="detail" class="detail-shell">
        <div class="doc-type">
          <div class="doc-type-label">Document Type:</div>
          <div class="doc-type-options">
            <span class="doc-type-text">{{ displayDocType }}</span>
          </div>
        </div>

        <div class="form-section readonly-form">
          <div class="form-grid">
            <div class="form-row">
              <label>Country</label>
              <input :value="detail.Country || '-'" readonly />
            </div>
            <div class="form-row">
              <label>Company</label>
              <input :value="detail.Company || '-'" readonly />
            </div>
            <div class="form-row">
              <label>Business Unit</label>
              <input :value="detail.BusinessUnit || '-'" readonly />
            </div>
            <div class="form-row">
              <label>Date request</label>
              <input :value="formatDateForUI(detail.RequestDate || detail.CreateDate)" readonly />
            </div>
            <div class="form-row">
              <label>Department</label>
              <input :value="detail.Department || detail.RequesterDepartment || '-'" readonly />
            </div>
            <div class="form-row">
              <label>Document No.</label>
              <input :value="displayDocNo" class="doc-no-input" readonly />
            </div>
          </div>

          <div class="form-row">
            <label>Urgency</label>
            <input :value="freeFormMeta.urgency === 'urgent' ? 'Urgent' : 'Normal'" readonly />
          </div>
          <div class="form-row">
            <label>Subject</label>
            <input :value="detail.ProjectTitle || freeFormMeta.subject || '-'" readonly />
          </div>
          <div class="form-row">
            <label>To</label>
            <input :value="freeFormMeta.to || '-'" readonly />
          </div>
          <div class="form-row">
            <label>CC.</label>
            <input :value="ccNames || '-'" readonly />
          </div>
          <div class="textarea-block">
            <label>Details</label>
            <div class="freeform-readonly-html" v-html="freeFormDetailsHtml"></div>
          </div>
        </div>

        <div class="item-section">
          <div class="block-head">Items</div>
          <table class="item-table">
            <thead>
              <tr>
                <th style="width: 5%">No</th>
                <th style="width: 33%">Description</th>
                <th style="width: 8%">Qty</th>
                <th style="width: 12%">Price</th>
                <th style="width: 10%">Unit</th>
                <th style="width: 15%">Remark</th>
                <th style="width: 15%">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in detail.Items || []" :key="item.Id || index">
                <td class="text-center">{{ index + 1 }}</td>
                <td>{{ item.ItemDescription || '-' }}</td>
                <td class="text-right-amount">{{ Number(item.Qty || 0) }}</td>
                <td class="text-right-amount">{{ formatNumber(item.Price) }}</td>
                <td>{{ item.Unit || '-' }}</td>
                <td>{{ item.Remark || '-' }}</td>
                <td class="text-right-amount">{{ formatNumber(item.Amount) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td colspan="6" class="text-end fw-bold">Subtotal:</td>
                <td class="text-right-amount fw-bold">{{ formatNumber(vatSummary.subTotalAmount) }}</td>
              </tr>
              <tr>
                <td colspan="6" class="text-end fw-bold">VAT ({{ formatNumber(vatSummary.vatRate) }}%):</td>
                <td class="text-right-amount fw-bold">{{ formatNumber(vatSummary.vatAmount) }}</td>
              </tr>
              <tr>
                <td colspan="6" class="text-end fw-bold">Total Amount:</td>
                <td class="text-right-amount fw-bold">{{ formatNumber(vatSummary.totalAmount) }}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div v-if="attachmentRows.length" class="attach-section">
          <div class="attach-label">Attach File</div>
          <div v-for="file in attachmentRows" :key="file.name" class="attach-card">
            <div class="file-display">
              <a :href="`${API_BASE}/uploads/${file.name}`" target="_blank" class="file-name" :title="file.name">{{
                file.displayName
              }}</a>
            </div>
          </div>
        </div>
      </div>

      <div v-if="detail" class="modal-footer">
        <div v-if="detail.AcknowledgedAt" class="ack-done">
          Acknowledged on {{ formatDateTime(detail.AcknowledgedAt) }}
        </div>
        <button v-else class="btn green" :disabled="submitting" @click="acknowledge">
          {{ submitting ? 'Submitting...' : 'Acknowledge' }}
        </button>
        <button class="close-btn" @click="closeView" :disabled="submitting">Close</button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchJson } from '@/services/api'
import { notifyError } from '@/services/notify'
import { formatDateForUI, formatDateTime } from '@/utils/dateUtils'
import { attachmentRowsFromRecord } from '@/utils/fileUtils'
import { getDetailVatSummary } from '@/utils/financialUtils'
import DOMPurify from 'dompurify'

const route = useRoute()
const router = useRouter()
const API_BASE = import.meta.env.VITE_API_APP_URL

const loading = ref(true)
const submitting = ref(false)
const errorMessage = ref('')
const detail = ref(null)

const displayDocType = computed(() =>
  String(detail.value?.DocTypeName ?? detail.value?.DocumentType ?? detail.value?.DocType ?? '').trim()
)
const normalizeDocNo = (value) => {
  const text = String(value || '').trim()
  if (!text) return '-'
  return text.replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ')
}
const displayDocNo = computed(() => normalizeDocNo(detail.value?.DocNo))
const freeFormMeta = computed(() => {
  try {
    return JSON.parse(detail.value?.FreeFormMeta || '{}')
  } catch {
    return {}
  }
})
const freeFormDetailsHtml = computed(() => DOMPurify.sanitize(freeFormMeta.value.details || ''))
const ccNames = computed(() => (detail.value?.CcList || []).map((c) => c.Name).filter(Boolean).join(', '))
const attachmentRows = computed(() => attachmentRowsFromRecord(detail.value))
const vatSummary = computed(() => getDetailVatSummary(detail.value, detail.value?.Items || []))
const formatNumber = (value) =>
  Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const loadDetail = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    detail.value = await fetchJson(`${API_BASE}/public/freeform-ack/${route.params.token}`)
  } catch (err) {
    detail.value = null
    errorMessage.value = err.message || 'This acknowledgement link is invalid or expired.'
  } finally {
    loading.value = false
  }
}

const acknowledge = async () => {
  submitting.value = true
  try {
    const result = await fetchJson(`${API_BASE}/public/freeform-ack/${route.params.token}`, {
      method: 'POST',
    })
    detail.value = { ...detail.value, AcknowledgedAt: result.acknowledgedAt || new Date().toISOString() }
  } catch (err) {
    notifyError(err.message || 'Acknowledgement failed.')
  } finally {
    submitting.value = false
  }
}

const closeView = () => {
  if (window.opener) {
    window.close()
    return
  }
  if (window.history.length > 1) {
    router.back()
    return
  }
  window.close()
}

onMounted(loadDetail)
</script>

<style scoped>
.approve-shell {
  padding: 24px;
}

.approve-shell.public {
  min-height: 100vh;
  padding: 20px;
  background:
    radial-gradient(circle at top right, rgba(84, 196, 132, 0.14), transparent 28%),
    linear-gradient(180deg, #f7fbf8 0%, #eef6f1 100%);
}

.approve-frame {
  width: min(1280px, 100%);
  margin: 0 auto;
  background: #ffffff;
  border: 1px solid #dce7df;
  border-radius: 18px;
  box-shadow: 0 18px 42px rgba(23, 143, 67, 0.08);
  overflow: hidden;
}

.approve-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 24px;
  background: #e6ece9;
}

.approve-head h2 {
  margin: 0;
  font-size: 28px;
  color: #244131;
}

.approve-head p {
  margin: 6px 0 0;
  color: #5f7067;
}

.detail-shell,
.state-card {
  padding: 22px 28px;
  background: #f4f6f5;
}

.state-card {
  text-align: center;
  color: #51645b;
}

.state-card.error {
  color: #b42318;
}

.doc-type {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 22px;
}

.doc-type-label {
  min-width: 130px;
  font-size: 14px;
  font-weight: 700;
  color: #214332;
}

.doc-type-options {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.doc-type-text {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 6px 14px;
  border: 1px solid #cfd8d4;
  border-radius: 20px;
  background: #ffffff;
  color: #214332;
  font-size: 13px;
  font-weight: 600;
}

.form-section {
  background: #ffffff;
  padding: 20px 24px;
  border-radius: 12px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px 40px;
}

.form-row {
  display: flex;
  align-items: center;
  margin-top: 10px;
}

.form-grid .form-row {
  margin-top: 0;
}

.form-row label {
  width: 160px;
  margin-right: 12px;
  text-align: right;
  font-weight: 600;
  font-size: 13px;
  color: #214332;
}

.form-row input {
  flex: 1;
  height: 36px;
  padding: 6px 10px;
  border: 1px solid #cfd8d4;
  border-radius: 8px;
  font-size: 13px;
  background: #fff;
}

.doc-no-input {
  background: #f1f3f2 !important;
  color: #52615a;
  cursor: not-allowed;
}

.textarea-block {
  margin: 18px 0;
}

.textarea-block label,
.attach-label {
  display: block;
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 700;
  color: #214332;
}

.freeform-readonly-html {
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  padding: 8px 10px;
  min-height: 80px;
  font-size: 13px;
  background: #f8faf9;
}
.freeform-readonly-html :deep(p) {
  margin: 0 0 6px;
}

.item-section,
.attach-section {
  margin-top: 22px;
  background: #ffffff;
  border: 1px solid #d6e4dc;
  border-radius: 12px;
  padding: 20px;
}

.block-head {
  display: block;
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 700;
  color: #214332;
}

.item-table {
  width: 100%;
  border-collapse: collapse;
  background: #ffffff;
  border: 1px solid #d6e4dc;
  border-radius: 8px;
  overflow: hidden;
}

.item-table thead th {
  padding: 10px;
  border: 1px solid #d6e4dc;
  background: #cfe4d8;
  text-align: center;
  font-size: 13px;
  font-weight: 600;
}

.item-table td {
  padding: 8px;
  border: 1px solid #e1ece6;
  font-size: 13px;
}

.item-table tfoot td {
  padding: 10px;
  border: 1px solid #d6e4dc;
  background: #f4f8f6;
  font-weight: 600;
}

.text-center {
  text-align: center;
}

.text-end {
  text-align: right;
}

.text-right-amount {
  text-align: right;
  padding-right: 12px;
  font-variant-numeric: tabular-nums;
}

.fw-bold {
  font-weight: 700;
}

.attach-card {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  padding: 10px 14px;
  border: 1px solid #dbe7e0;
  border-radius: 8px;
  background: #ffffff;
}

.file-display {
  flex: 1;
  font-size: 13px;
}

.file-name {
  color: #2e7d32;
  font-weight: 600;
  text-decoration: none;
}

.modal-footer {
  padding: 18px;
  background: #e6ece9;
  text-align: center;
}

.btn,
.close-btn {
  padding: 8px 22px;
  border: none;
  border-radius: 22px;
  font-size: 14px;
  cursor: pointer;
}

.btn {
  margin: 0 8px;
  color: #fff;
}

.close-btn {
  background: #ffffff;
  color: #244131;
  margin: 0 8px;
}

.btn:disabled,
.close-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.green {
  background: #2ecc71;
}

.ack-done {
  display: inline-block;
  margin: 0 8px;
  padding: 8px 22px;
  border-radius: 22px;
  background: #eaf7ee;
  color: #135c31;
  font-weight: 600;
  font-size: 14px;
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .modal-footer {
    padding-inline: 16px;
  }

  .btn,
  .close-btn,
  .ack-done {
    width: 100%;
    margin: 6px 0;
    box-sizing: border-box;
  }
}
</style>
