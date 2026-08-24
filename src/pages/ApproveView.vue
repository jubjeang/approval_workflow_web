<template>
  <component :is="layoutComponent">
    <section class="approve-shell" :class="{ public: isPublic }">
      <div class="approve-frame">
        <div class="approve-head">
          <div>
            <h2>Approval Detail</h2>
            <p v-if="detail">{{ isPublic ? 'Review the document from the approval email link.' : 'Review the details and take action for this step.' }}</p>
          </div>
          <button class="close-btn" @click="closeView">Close</button>
        </div>

        <div v-if="loading" class="state-card">Loading details...</div>
        <div v-else-if="errorMessage" class="state-card error">{{ errorMessage }}</div>

        <div v-else-if="detail" class="detail-shell">
          <div class="doc-type">
            <div class="doc-type-label">Document Type:</div>
            <div class="doc-type-options">
              <span v-if="!docTypes.length && displayDocType" class="doc-type-text">{{ displayDocType }}</span>
              <label
                v-for="docType in docTypes"
                :key="`doc-type-${docType.Id}`"
                class="radio-pill"
                :class="{ active: activeDocTypeId === docType.Id }"
              >
                <input type="radio" :checked="activeDocTypeId === docType.Id" disabled />
                <span>{{ docType.DocType }}</span>
              </label>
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

            <template v-if="!isCompareForm && !isFreeForm">
              <div class="textarea-block">
                <label>Project Title Description</label>
                <textarea :value="detail.ProjectTitle || '-'" readonly></textarea>
              </div>

              <template v-if="!isPettyCashSettlement">
                <div v-if="isPettyCash || isAdvanceSettlement" class="form-row spacing-top">
                  <label>Account Number</label>
                  <input :value="detail.BankInfo || '-'" readonly />
                </div>
                <div v-else class="form-row spacing-top">
                  <label>Vendor Name</label>
                  <input :value="detail.VendorName || '-'" readonly />
                </div>
              </template>
            </template>

            <template v-if="isFreeForm">
              <div class="form-row">
                <label>Urgency</label>
                <input :value="detailFreeFormMeta.urgency === 'urgent' ? 'Urgent' : 'Normal'" readonly />
              </div>
              <div class="form-row">
                <label>Subject</label>
                <input :value="detail.ProjectTitle || detailFreeFormMeta.subject || '-'" readonly />
              </div>
              <div class="form-row">
                <label>CC.</label>
                <input :value="freeFormData.ccList.map((c) => c.Name).join(', ') || '-'" readonly />
              </div>
              <div class="textarea-block">
                <label>Details</label>
                <div class="freeform-readonly-html" v-html="detailFreeFormDetailsHtml"></div>
              </div>
            </template>
          </div>

          <div class="item-section">
            <div class="block-head">Items</div>

            <!-- Settlement summary -->
            <div v-if="isAdvanceSettlement" class="settl-summary">
              <div class="settl-row"><span class="settl-lbl">Ref.Advance No.</span><span class="settl-val">{{ detailAdvMeta.refNo || '-' }}</span></div>
              <div class="settl-row settl-adv"><span class="settl-lbl">ADVANCED</span><span class="settl-val">{{ formatNumber(detailAdvMeta.advancedAmount) }}</span></div>
              <div class="settl-row settl-exp"><span class="settl-lbl">EXPENSES</span><span class="settl-val">{{ formatNumber(settlExpenses) }}</span></div>
              <div class="settl-row settl-ret"><span class="settl-lbl">Return/Add To Guardforce</span><span class="settl-val">{{ formatNumber(Math.abs(settlReturn)) }}{{ settlReturn < 0 ? ' (Add)' : '' }}</span></div>
            </div>

            <!-- Settlement items -->
            <table v-if="isAdvanceSettlement" class="item-table">
              <thead>
                <tr>
                  <th style="width:12%">DATE</th>
                  <th style="width:48%">DESCRIPTION</th>
                  <th style="width:14%" class="text-center">AMOUNT</th>
                  <th style="width:12%" class="text-center">VAT ({{ formatNumber(detailVatSummary.vatRate) }}%)</th>
                  <th style="width:14%" class="text-center">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in detail.Items || []" :key="item.Id || index">
                  <td>{{ item.ItemDate || '-' }}</td>
                  <td>{{ item.ItemDescription || '-' }}</td>
                  <td class="text-right-amount">{{ formatNumber(item.Amount) }}</td>
                  <td class="text-right-amount">{{ Number(item.VatAmount) ? formatNumber(item.VatAmount) : '-' }}</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(Number(item.Amount||0) + Number(item.VatAmount||0)) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="4" class="text-end fw-bold">TOTAL AMOUNT:</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(settlExpenses) }}</td>
                </tr>
              </tfoot>
            </table>

            <!-- DAR Cost/AD/NBV table -->
            <table v-else-if="isDar" class="dar-cost-table">
              <thead>
                <tr>
                  <th style="width:20%"></th>
                  <th style="width:27%" class="text-center">Original Cost</th>
                  <th style="width:27%" class="text-center">Revaluation</th>
                  <th style="width:26%" class="text-center">Balance</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="dar-row-lbl">Cost :</td>
                  <td class="text-right-amount">{{ darCostOrig ? formatNumber(darCostOrig) : '-' }}</td>
                  <td class="text-right-amount">{{ darCostReval ? formatNumber(darCostReval) : '-' }}</td>
                  <td class="text-right-amount fw-bold">{{ darCostBal ? formatNumber(darCostBal) : '-' }}</td>
                </tr>
                <tr>
                  <td class="dar-row-lbl">AD :</td>
                  <td class="text-right-amount">{{ darAdOrig ? formatNumber(darAdOrig) : '-' }}</td>
                  <td class="text-right-amount">{{ darAdReval ? formatNumber(darAdReval) : '-' }}</td>
                  <td class="text-right-amount fw-bold">{{ darAdBal ? formatNumber(darAdBal) : '-' }}</td>
                </tr>
                <tr class="dar-nbv-row">
                  <td class="dar-row-lbl fw-bold">NBV :</td>
                  <td class="text-right-amount fw-bold">{{ darNbvOrig ? formatNumber(darNbvOrig) : '-' }}</td>
                  <td class="text-right-amount fw-bold">{{ darNbvReval ? formatNumber(darNbvReval) : '-' }}</td>
                  <td class="text-right-amount fw-bold">{{ darNbvBal ? formatNumber(darNbvBal) : '-' }}</td>
                </tr>
              </tbody>
            </table>

            <!-- Compare Form (Price Comparison) -->
            <div v-else-if="isCompareForm" class="compare-form-section">
              <div class="form-grid">
                <div class="form-row">
                  <label>Category</label>
                  <input :value="detailCompareMeta.category || '-'" readonly />
                </div>
                <div class="form-row">
                  <label>Currency</label>
                  <input :value="detailCompareMeta.currency || '-'" readonly />
                </div>
              </div>

              <table class="item-table compare-table">
                <thead>
                  <tr>
                    <th style="width:3%">No</th>
                    <th style="width:9%">Item Code</th>
                    <th style="width:22%">Description</th>
                    <th style="width:6%">Unit</th>
                    <th style="width:6%">Qty</th>
                    <th style="width:6%">Current Price</th>
                    <th v-for="vendor in compareData.vendors" :key="`vh-${vendor.Id}`" colspan="2" class="text-center">
                      {{ vendor.VendorName || '-' }}
                    </th>
                    <th style="width:6%">Price Variance %</th>
                  </tr>
                  <tr>
                    <th colspan="6"></th>
                    <template v-for="vendor in compareData.vendors" :key="`vsub-${vendor.Id}`">
                      <th class="text-center">Price</th>
                      <th class="text-center">Total</th>
                    </template>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(item, index) in compareData.items" :key="item.Id || index">
                    <td class="text-center">{{ index + 1 }}</td>
                    <td>{{ item.ItemCode || '-' }}</td>
                    <td>{{ item.Description || '-' }}</td>
                    <td>{{ item.Unit || '-' }}</td>
                    <td class="text-right-amount">{{ item.Quantity ? formatNumber(item.Quantity) : '-' }}</td>
                    <td class="text-right-amount">{{ item.CurrentPrice ? formatNumber(item.CurrentPrice) : '-' }}</td>
                    <template v-for="vendor in compareData.vendors" :key="`vp-${vendor.Id}`">
                      <td class="text-right-amount">{{ formatNumber(getItemVendorPrice(item, vendor.Id)) }}</td>
                      <td class="text-right-amount">{{ formatNumber(getItemVendorTotal(item, vendor.Id)) }}</td>
                    </template>
                    <td class="text-right-amount">{{ item.PriceVariancePercent != null ? formatNumber(item.PriceVariancePercent) : '-' }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="6" class="text-end fw-bold">Total</td>
                    <template v-for="vendor in compareData.vendors" :key="`vt-${vendor.Id}`">
                      <td></td>
                      <td class="text-right-amount fw-bold">{{ formatNumber(compareVendorTotal(vendor.Id)) }}</td>
                    </template>
                    <td></td>
                  </tr>
                  <tr>
                    <td colspan="6" class="text-end fw-bold">VAT ({{ formatNumber(detail.VatRate) }}%)</td>
                    <template v-for="vendor in compareData.vendors" :key="`vvat-${vendor.Id}`">
                      <td></td>
                      <td class="text-right-amount fw-bold">{{ formatNumber(compareVendorVat(vendor.Id)) }}</td>
                    </template>
                    <td></td>
                  </tr>
                  <tr>
                    <td colspan="6" class="text-end fw-bold">Grand Total</td>
                    <template v-for="vendor in compareData.vendors" :key="`vgt-${vendor.Id}`">
                      <td></td>
                      <td class="text-right-amount fw-bold">{{ formatNumber(compareVendorGrandTotal(vendor.Id)) }}</td>
                    </template>
                    <td></td>
                  </tr>
                </tfoot>
              </table>

              <table class="item-table compare-terms-table">
                <thead>
                  <tr>
                    <th style="width:18%">Terms</th>
                    <th v-for="vendor in compareData.vendors" :key="`term-h-${vendor.Id}`" class="text-center">
                      {{ vendor.VendorName || '-' }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="fw-bold">Payment Term</td>
                    <td v-for="vendor in compareData.vendors" :key="`pt-${vendor.Id}`">{{ vendor.PaymentTerm || '-' }}</td>
                  </tr>
                  <tr>
                    <td class="fw-bold">Warranty</td>
                    <td v-for="vendor in compareData.vendors" :key="`wr-${vendor.Id}`">{{ vendor.Warranty || '-' }}</td>
                  </tr>
                  <tr>
                    <td class="fw-bold">Delivery Lead Time</td>
                    <td v-for="vendor in compareData.vendors" :key="`dl-${vendor.Id}`">{{ vendor.DeliveryLeadTime || '-' }}</td>
                  </tr>
                  <tr>
                    <td class="fw-bold">Price Validity</td>
                    <td v-for="vendor in compareData.vendors" :key="`pv-${vendor.Id}`">{{ vendor.PriceValidity || '-' }}</td>
                  </tr>
                  <tr>
                    <td class="fw-bold">Remark</td>
                    <td v-for="vendor in compareData.vendors" :key="`rk-${vendor.Id}`">{{ vendor.Remark || '-' }}</td>
                  </tr>
                </tbody>
              </table>

              <div class="textarea-block">
                <label>Procurement Comment ความเห็นของแผนกจัดซื้อ</label>
                <textarea :value="detailCompareMeta.procurementComment || '-'" readonly></textarea>
              </div>
            </div>

            <!-- Petty Cash Settlement expense table -->
            <table v-else-if="isPettyCashSettlement" class="item-table pcs-table">
              <thead>
                <tr>
                  <th style="width: 4%">No</th>
                  <th style="width: 26%">Description / รายละเอียด</th>
                  <th style="width: 12%">A/C Code</th>
                  <th style="width: 14%">ค่าใช้จ่ายก่อน VAT</th>
                  <th style="width: 14%">VAT 7%</th>
                  <th style="width: 14%">หัก WHT 3%/5%</th>
                  <th style="width: 16%">จ่ายสุทธิ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in pettyCashSettlementItems" :key="row.Id || index">
                  <td class="text-center">{{ index + 1 }}</td>
                  <td>{{ row.CategoryLabelTh || '-' }}<br /><span class="pcs-fixed-label-en">{{ row.CategoryLabelEn || '' }}</span></td>
                  <td>{{ row.ACCode || '-' }}</td>
                  <td class="text-right-amount">{{ formatNumber(row.AmountBeforeVat) }}</td>
                  <td class="text-right-amount">{{ formatNumber(row.VatAmount) }}</td>
                  <td class="text-right-amount">{{ formatNumber(row.WhtAmount) }}</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(row.NetAmount) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" class="text-end fw-bold">รวม / Total:</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(pettyCashSettlementTotals.amountBeforeVat) }}</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(pettyCashSettlementTotals.vatAmount) }}</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(pettyCashSettlementTotals.whtAmount) }}</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(pettyCashSettlementTotals.netAmount) }}</td>
                </tr>
              </tfoot>
            </table>

            <!-- Standard items -->
            <table v-else class="item-table">
              <thead>
                <tr>
                  <th style="width: 5%">No</th>
                  <th :style="{ width: isFreeForm ? '33%' : '55%' }">{{ isFreeForm ? 'Description' : 'Project Description' }}</th>
                  <th style="width: 8%">Qty</th>
                  <th style="width: 12%">Price</th>
                  <th v-if="isFreeForm" style="width: 10%">Unit</th>
                  <th v-if="isFreeForm" style="width: 15%">Remark</th>
                  <th v-if="!isFreeForm && !isPettyCash" style="width: 8%">Tax</th>
                  <th style="width: 15%">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in detail.Items || []" :key="item.Id || index">
                  <td class="text-center">{{ index + 1 }}</td>
                  <td>{{ item.ItemDescription || '-' }}</td>
                  <td class="text-right-amount">{{ Number(item.Qty || 0) }}</td>
                  <td class="text-right-amount">{{ formatNumber(item.Price) }}</td>
                  <td v-if="isFreeForm">{{ item.Unit || '-' }}</td>
                  <td v-if="isFreeForm">{{ item.Remark || '-' }}</td>
                  <td v-if="!isFreeForm && !isPettyCash" class="text-center">{{ itemTaxLabel(item) }}</td>
                  <td class="text-right-amount">{{ formatNumber(item.Amount) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td :colspan="itemsFooterColspan" class="text-end fw-bold">Subtotal:</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(detailVatSummary.subTotalAmount) }}</td>
                </tr>
                <tr>
                  <td :colspan="itemsFooterColspan" class="text-end fw-bold">VAT ({{ formatNumber(detailVatSummary.vatRate) }}%):</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(detailVatSummary.vatAmount) }}</td>
                </tr>
                <tr>
                  <td :colspan="itemsFooterColspan" class="text-end fw-bold">Total Amount:</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(detailVatSummary.totalAmount) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div v-if="attachmentRows.length" class="attach-section">
            <div class="attach-label">Attach File</div>
            <div v-for="file in attachmentRows" :key="file.name" class="attach-card">
              <div class="file-display">
                <a
                  :href="`${API_BASE}/uploads/${file.name}`"
                  target="_blank"
                  class="file-name"
                  :title="file.name"
                >{{ file.displayName }}</a>
              </div>
            </div>
          </div>

          <div v-if="detail.Actions?.length" class="history-section">
            <div class="block-head">Approval History</div>
            <table class="item-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Remark</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="action in detail.Actions" :key="action.action_id">
                  <td>{{ formatDateTime(action.action_at) }}</td>
                  <td>{{ action.ActorName || action.ActorUsername || '-' }}</td>
                  <td>{{ normalizeApprovalStatus(action.action) }}</td>
                  <td>{{ action.remark || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="flowSteps.length" class="flow-section">
            <div class="block-head">Approval Steps</div>
            <div class="flow-panel">
              <div class="flow-inner">
                <div class="flow-track" :style="flowTrackStyle(flowSteps)"></div>
                <div class="flow-grid">
                  <div
                    v-for="step in flowSteps"
                    :key="step.id || `${step.step_no}-${step.approver_id}`"
                    class="flow-node-wrap"
                  >
                    <div class="flow-node" :class="flowNodeClass(step)">
                      <span>{{ workflowSymbol(step) }}</span>
                    </div>
                    <div class="flow-text">{{ workflowStepLabel(step.step_name) }}</div>
                    <div class="flow-subtext">{{ flowApprover(step) }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

        <div v-if="detail" class="modal-footer">
          <button class="btn green" @click="submitAction('APPROVE')" :disabled="submitting || !canAct">Approve</button>
          <button class="btn orange" @click="submitAction('REJECT')" :disabled="submitting || !canAct">Reject</button>
          <button class="btn blue" @click="submitAction('RETURN')" :disabled="submitting || !canAct">Return</button>
          <button class="btn red" @click="closeView" :disabled="submitting">Close</button>
        </div>
      </div>
    </section>
  </component>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
import { fetchJson } from '@/services/api'
import { closeLoadingNotification, notifyError, notifySuccess, showLoadingNotification } from '@/services/notify'
import { promptApprovalRemark } from '@/services/approvalActionDialog'
import { useAuthStore } from '@/stores/auth'
import { groupWorkflowSteps, normalizeApprovalStatus, normalizeWorkflowStepName, workflowStatusSymbol } from '@/utils/workflowText'
import { formatDateForUI, formatDateTime } from '@/utils/dateUtils'
import { attachmentRowsFromRecord } from '@/utils/fileUtils'
import { getDetailVatSummary } from '@/utils/financialUtils'
import { resolveTemplateKey } from '@/utils/reportTemplate'
import DOMPurify from 'dompurify'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const API_BASE = import.meta.env.VITE_API_APP_URL

const loading = ref(false)
const submitting = ref(false)
const errorMessage = ref('')
const detail = ref(null)
const docTypes = ref([])

const isPublic = computed(() => Boolean(route.params.token))
const layoutComponent = computed(() => (isPublic.value ? 'div' : MainLayout))
const canAct = computed(() => {
  if (isPublic.value) return Boolean(detail.value?.PublicContext)
  if (authStore.can('approval:approve')) return true
  // Ad-hoc Free Form approvers have no Approver role, but are still the
  // directly assigned approver for the current pending step — let them act.
  const userId = Number(authStore.user?.user_id)
  return (detail.value?.Steps || []).some(
    (step) => step.status === 'PENDING' && Number(step.approver_id) === userId
  )
})

const activeDocTypeId = computed(() => {
  if (!detail.value) return null
  return resolveDocTypeId(detail.value)
})

const resolveDocTypeId = (record) => {
  // The public (unauthenticated) approve page can't call /api/doc-types, so
  // don't require confirmation against that list — trust the document's own
  // numeric DocTypeId when present.
  const value = record?.DocTypeId ?? record?.DocTypeID ?? record?.DocumentTypeId ?? record?.DocType
  const numeric = Number(value)
  if (!Number.isNaN(numeric) && Number.isInteger(numeric)) return numeric

  const label = String(record?.DocTypeName ?? record?.DocumentType ?? record?.DocType ?? '').trim()
  return docTypes.value.find((item) => String(item.DocType).trim() === label)?.Id ?? null
}

const attachmentRows = computed(() => {
  if (isAdvanceSettlement.value) return []
  const rows = attachmentRowsFromRecord(detail.value)
  return isFreeForm.value ? rows : rows.slice(0, 1)
})
const detailVatSummary = computed(() => getDetailVatSummary(detail.value, detail.value?.Items || []))
const isAdvanceSettlement = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'advancesettlement')
const isPettyCash = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'pettycash')
const isDar = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'dar')
const isCompareForm = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'compareform')
const isFreeForm = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'freeform')
const isPettyCashSettlement = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'pettycashsettlement')
const itemTaxLabel = (item) => {
  const taxType = item?.TaxType || (Number(item?.HasVat) ? 'VAT' : 'NONE')
  return taxType === 'VAT' ? 'VAT' : '–'
}
const itemsFooterColspan = computed(() => {
  if (isFreeForm.value) return 6
  return isPettyCash.value ? 4 : 5
})
const detailAdvMeta = computed(() => { try { return JSON.parse(detail.value?.AdvanceMeta || '{}') } catch { return {} } })
const detailCompareMeta = computed(() => { try { return JSON.parse(detail.value?.CompareMeta || '{}') } catch { return {} } })
const detailFreeFormMeta = computed(() => { try { return JSON.parse(detail.value?.FreeFormMeta || '{}') } catch { return {} } })
const detailFreeFormDetailsHtml = computed(() => DOMPurify.sanitize(detailFreeFormMeta.value.details || ''))
const freeFormData = ref({ ccList: [], approvers: [] })
const compareData = ref({ vendors: [], items: [] })
const pettyCashSettlementItems = ref([])
const pettyCashSettlementTotals = computed(() =>
  pettyCashSettlementItems.value.reduce(
    (acc, row) => {
      acc.amountBeforeVat += Number(row.AmountBeforeVat) || 0
      acc.vatAmount += Number(row.VatAmount) || 0
      acc.whtAmount += Number(row.WhtAmount) || 0
      acc.netAmount += Number(row.NetAmount) || 0
      return acc
    },
    { amountBeforeVat: 0, vatAmount: 0, whtAmount: 0, netAmount: 0 }
  )
)
const getItemVendorPrice = (item, vendorId) => item.prices?.find((p) => p.vendorId === vendorId)?.price || 0
const getItemVendorTotal = (item, vendorId) => item.prices?.find((p) => p.vendorId === vendorId)?.total || 0
const compareVendorTotal = (vendorId) =>
  (compareData.value.items || []).reduce((sum, item) => sum + getItemVendorTotal(item, vendorId), 0)
const compareVendorVat = (vendorId) => compareVendorTotal(vendorId) * (Number(detail.value?.VatRate || 0) / 100)
const compareVendorGrandTotal = (vendorId) => compareVendorTotal(vendorId) + compareVendorVat(vendorId)
const settlExpenses = computed(() => (detail.value?.Items || []).reduce((s, item) => {
  const amt = Number(item.Amount ?? 0)
  const vat = Number(item.VatAmount ?? 0)
  return s + amt + vat
}, 0))
const settlReturn = computed(() => Number(detailAdvMeta.value.advancedAmount || 0) - Number(detailAdvMeta.value.expenses || 0))
const darCostOrig  = computed(() => Number(detailAdvMeta.value.darCostOrig  ?? 0))
const darCostReval = computed(() => Number(detailAdvMeta.value.darCostReval ?? 0))
const darAdOrig    = computed(() => Number(detailAdvMeta.value.darAdOrig    ?? 0))
const darAdReval   = computed(() => Number(detailAdvMeta.value.darAdReval   ?? 0))
const darCostBal   = computed(() => darCostOrig.value + darCostReval.value)
const darAdBal     = computed(() => darAdOrig.value + darAdReval.value)
const darNbvOrig   = computed(() => darCostOrig.value + darAdOrig.value)
const darNbvReval  = computed(() => darCostReval.value + darAdReval.value)
const darNbvBal    = computed(() => darCostBal.value + darAdBal.value)

const displayDocNo = computed(() => normalizeDocNo(detail.value?.DocNo))
const displayDocType = computed(() =>
  String(detail.value?.DocTypeName ?? detail.value?.DocumentType ?? detail.value?.DocType ?? '').trim()
)

const flowSteps = computed(() => {
  if (!detail.value) return []

  const requesterName = detail.value.RequesterName || detail.value.RequesterUsername || '-'
  const createdStep = {
    id: 'requester-start',
    step_no: 0,
    step_name: 'Document Created',
    ApproverName: requesterName,
    ApproverUsername: detail.value.RequesterUsername || requesterName,
    status: 'CREATED',
  }

  const visibleSteps = (detail.value.Steps || []).filter((step) => step.status !== 'SKIPPED' && step.status !== 'APPROVED_BY_OTHER')
  return groupWorkflowSteps([createdStep, ...visibleSteps])
})

const normalizeDocNo = (value) => {
  const text = String(value || '').trim()
  if (!text) return '-'
  return text.replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ')
}

const formatNumber = (value) =>
  Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const workflowStepLabel = (stepName) => normalizeWorkflowStepName(stepName)

const workflowSymbol = (step) => workflowStatusSymbol(step.status)

const flowNodeClass = (step) => {
  if (step.status === 'CREATED') return 'created'
  if (step.status === 'APPROVED') return 'approved'
  if (step.status === 'PENDING') return 'pending'
  if (step.status === 'REJECTED') return 'rejected'
  if (step.status === 'RETURNED') return 'returned'
  if (step.status === 'SKIPPED') return 'skipped'
  return 'waiting'
}


const flowTrackStyle = (steps) => {
  const visibleSteps = Array.isArray(steps) ? steps : []
  if (visibleSteps.length <= 1) {
    return { background: '#c4d9ea' }
  }

  const completedCount = visibleSteps.filter((step) => ['CREATED', 'APPROVED'].includes(step.status)).length
  const progress = Math.max(0, Math.min(100, (completedCount / (visibleSteps.length - 1)) * 100))
  return {
    background: `linear-gradient(90deg, #178f43 0%, #178f43 ${progress}%, #c4d9ea ${progress}%, #c4d9ea 100%)`,
  }
}

const flowApprover = (step) => step.ApproverName || step.ApproverUsername || step.status || '-'

const handleAuthError = (err) => {
  if (err?.status !== 401 || isPublic.value) return false
  authStore.clearAuth()
  router.replace('/')
  return true
}

const loadDocTypes = async () => {
  try {
    const data = await fetchJson(`${API_BASE}/api/doc-types`)
    docTypes.value = (Array.isArray(data) ? data : []).map((item) => ({
      Id: Number(item.Id),
      DocType: item.DocType,
    }))
  } catch (err) {
    console.error('Load doc types failed:', err)
    docTypes.value = []
  }
}

const loadCompareData = async (approvalId) => {
  if (!approvalId || isPublic.value) return
  try {
    compareData.value = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/compare-data`)
  } catch (err) {
    console.error('Failed to load compare data', err)
    compareData.value = { vendors: [], items: [] }
  }
}

const loadFreeFormData = async (approvalId) => {
  if (!approvalId || isPublic.value) return
  try {
    freeFormData.value = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/free-form-data`)
  } catch (err) {
    console.error('Failed to load free form data', err)
    freeFormData.value = { ccList: [], approvers: [] }
  }
}

const loadPettyCashSettlementItems = async (approvalId) => {
  if (!approvalId || isPublic.value) return
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/pettycash-settlement-items`)
    pettyCashSettlementItems.value = data.items || []
  } catch (err) {
    console.error('Failed to load petty cash settlement items', err)
    pettyCashSettlementItems.value = []
  }
}

const loadDetail = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const url = isPublic.value
      ? `${API_BASE}/public/approvals/${route.params.token}`
      : `${API_BASE}/api/approvals/${route.params.id}`
    detail.value = await fetchJson(url)
    if (isPublic.value) {
      // The public link is unauthenticated, so the detail response already
      // inlines this data (see /public/approvals/:token) instead of relying
      // on the authenticated compare-data / free-form-data endpoints below.
      freeFormData.value = { ccList: detail.value?.CcList || [], approvers: [] }
      compareData.value = { vendors: detail.value?.CompareVendors || [], items: detail.value?.CompareItems || [] }
      pettyCashSettlementItems.value = detail.value?.PettyCashSettlementItems || []
    } else if (resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'compareform') {
      await loadCompareData(detail.value?.Id || route.params.id)
    } else if (resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'freeform') {
      await loadFreeFormData(detail.value?.Id || route.params.id)
    } else if (resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'pettycashsettlement') {
      await loadPettyCashSettlementItems(detail.value?.Id || route.params.id)
    }
  } catch (err) {
    console.error('Load approval detail failed:', err)
    detail.value = null
    if (!handleAuthError(err)) {
      errorMessage.value =
        isPublic.value && err.message === 'Approval link is invalid or expired'
          ? 'This document has already been approved.'
          : err.message || 'Failed to load document details.'
    }
  } finally {
    loading.value = false
  }
}

const submitAction = async (action) => {
  if (!canAct.value) return

  const prompt = await promptApprovalRemark(action)
  if (!prompt.confirmed) return

  submitting.value = true
  showLoadingNotification(
    action === 'APPROVE'
      ? 'Approving document...'
      : action === 'REJECT'
        ? 'Rejecting document...'
        : 'Returning document...'
  )
  try {
    const url = isPublic.value
      ? `${API_BASE}/public/approvals/${route.params.token}/action`
      : `${API_BASE}/api/approvals/${route.params.id}/action`

    await fetchJson(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action,
        remark: prompt.remark,
      }),
    })
    closeLoadingNotification()

    const successMessage =
      action === 'RETURN'
        ? 'Return to Requestor successfully'
        : action === 'REJECT'
          ? 'Rejected successfully'
          : 'Approved successfully'
    notifySuccess(successMessage)

    if (isPublic.value) {
      errorMessage.value = 'This link has already been used or the document has already been approved.'
      detail.value = null
    } else {
      await loadDetail()
    }
  } catch (err) {
    closeLoadingNotification()
    console.error('Approval action failed:', err)
    if (!handleAuthError(err)) {
      notifyError(err.message || 'Action failed.')
    }
  } finally {
    submitting.value = false
  }
}

const closeView = () => {
  if (isPublic.value) {
    if (window.opener) {
      window.close()
      return
    }
    if (window.history.length > 1) {
      router.back()
      return
    }
    window.close()
    return
  }
  router.push('/main/waiting')
}

onMounted(async () => {
  await loadDocTypes()
  await loadDetail()
})
</script>

<style scoped>
.approve-shell {
  padding: 24px;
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

.radio-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border: 1px solid #cfd8d4;
  border-radius: 20px;
  background: #ffffff;
  font-size: 13px;
}

.radio-pill.active {
  border-color: #9bc8ab;
  box-shadow: inset 0 0 0 1px #d6e9dc;
}

.radio-pill input[type='radio'] {
  accent-color: #2e7d32;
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

.spacing-top {
  margin-top: 10px;
}

.textarea-block {
  margin: 18px 0;
}

.textarea-block label,
.attach-label,
.block-head {
  display: block;
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 700;
  color: #214332;
}

.textarea-block textarea {
  width: 100%;
  min-height: 84px;
  padding: 10px 12px;
  border: 1px solid #cfd8d4;
  border-radius: 8px;
  font-size: 13px;
  background: #fff;
  resize: vertical;
}

.readonly-form textarea {
  min-height: 88px;
}

.item-section,
.history-section,
.attach-section,
.flow-section {
  margin-top: 22px;
}

.item-section,
.history-section,
.attach-section,
.flow-section {
  background: #ffffff;
  border: 1px solid #d6e4dc;
  border-radius: 12px;
  padding: 20px;
}

.settl-summary { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.pcs-fixed-label-en { font-size: 11px; color: #5d6f64; }
.settl-row { display: flex; align-items: center; gap: 8px; background: #f8faf9; border: 1px solid #cde0d4; border-radius: 6px; padding: 6px 12px; }
.settl-lbl { font-weight: 700; font-size: 12px; color: #244131; white-space: nowrap; }
.settl-val { font-size: 13px; font-weight: 600; }
.settl-adv .settl-lbl { color: #1a6b3c; }
.settl-exp .settl-lbl { color: #b55a00; }
.settl-ret .settl-lbl { color: #0055a5; }
.dar-cost-table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
.dar-cost-table th { background: #dce8e0; font-size: 12px; font-weight: 700; padding: 6px 10px; border: 1px solid #c0d6c8; }
.dar-cost-table td { border: 1px solid #d0ddd5; padding: 5px 10px; vertical-align: middle; font-size: 13px; }
.dar-row-lbl { font-weight: 700; white-space: nowrap; }
.dar-nbv-row td { border-top: 2px solid #6a9e80 !important; background: #f3f8f5; }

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

.flow-panel {
  position: relative;
  overflow-x: auto;
}

.flow-inner {
  position: relative;
  display: inline-block;
  width: max-content;
  min-width: max-content;
}

.flow-track {
  position: absolute;
  top: 44px;
  left: 19px;
  right: 19px;
  height: 4px;
  background: #c4d9ea;
}

.flow-grid {
  display: inline-flex;
  flex-wrap: nowrap;
  gap: 12px;
  position: relative;
  min-width: max-content;
}

.flow-node-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 190px;
  min-height: 100px;
  text-align: center;
  flex: 0 0 190px;
}

.flow-node {
  width: 38px;
  height: 38px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  z-index: 1;
  color: #fff;
  font-weight: 700;
}

.flow-node.created {
  background: #178f43;
}

.flow-node.approved,
.flow-node.pending {
  background: #2d7dd2;
}

.flow-node.rejected {
  background: #d14343;
}

.flow-node.returned {
  background: #f59e0b;
}

.flow-node.skipped,
.flow-node.waiting {
  background: #94a3b8;
}

.flow-text {
  color: #234131;
  font-weight: 600;
  line-height: 1.35;
  word-break: keep-all;
}

.flow-subtext {
  color: #5f7067;
  font-size: 12px;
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
}

.btn:disabled,
.close-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.green {
  background: #2ecc71;
}

.orange {
  background: #f39c12;
}

.blue {
  background: #2d7dd2;
}

.red {
  background: #e74c3c;
}

@media (max-width: 1200px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .approve-frame {
    width: 95vw;
  }
}

@media (max-width: 768px) {
  .approve-head {
    flex-direction: column;
    align-items: stretch;
  }

  .detail-shell,
  .state-card {
    padding: 18px 16px;
  }

  .flow-track {
    display: none;
  }
}

@media (max-width: 560px) {
  .approve-shell,
  .approve-shell.public {
    padding: 12px;
  }

  .doc-type,
  .form-row {
    flex-direction: column;
    align-items: stretch;
  }

  .form-row label {
    width: auto;
    margin-right: 0;
    margin-bottom: 6px;
    text-align: left;
  }

  .approve-head,
  .modal-footer {
    padding-inline: 16px;
  }

  .btn,
  .close-btn {
    width: 100%;
    margin: 6px 0;
  }
}
</style>
