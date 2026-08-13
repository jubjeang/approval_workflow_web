<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">Approval History</h2>
          <p class="page-subtitle">Summary of documents you have acted on and your documents with the latest activity.</p>
        </div>
        <button class="refresh-btn" @click="loadData" :disabled="loading">Refresh</button>
      </div>

      <div v-if="loading" class="state-card">Loading data...</div>
      <div v-else-if="errorMessage" class="state-card error">{{ errorMessage }}</div>
      <div v-else>
        <div class="summary-grid">
          <article class="summary-card approved">
            <div class="summary-label">Approved</div>
            <div class="summary-value">{{ summary.approved }}</div>
          </article>
          <article class="summary-card returned">
            <div class="summary-label">Returned</div>
            <div class="summary-value">{{ summary.returned }}</div>
          </article>
          <article class="summary-card rejected">
            <div class="summary-label">Rejected</div>
            <div class="summary-value">{{ summary.rejected }}</div>
          </article>
          <article class="summary-card inprocess">
            <div class="summary-label">In Progress</div>
            <div class="summary-value">{{ summary.inprocess }}</div>
          </article>
        </div>

        <div class="search-section">
          <div class="search-grid">
            <div class="search-field keyword-field inline-field">
              <label for="history-search">Search</label>
              <div class="field-control">
                <input
                  id="history-search"
                  v-model.trim="searchText"
                  type="text"
                  placeholder="Search document no., title, or requester"
                  @keyup.enter="applySearch"
                />
              </div>
            </div>
            <div class="search-field status-field inline-field">
              <label for="history-status-filter">Status</label>
              <div class="field-control">
                <select id="history-status-filter" v-model="statusFilter">
                  <option value="">All</option>
                  <option v-for="status in statusOptions" :key="status" :value="status">
                    {{ status }}
                  </option>
                </select>
              </div>
            </div>
            <div class="search-action">
              <button class="search-btn" type="button" @click="applySearch" aria-label="Search">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M10 4a6 6 0 104.472 10.001l4.763 4.764 1.414-1.414-4.764-4.763A6 6 0 0010 4zm0 2a4 4 0 110 8 4 4 0 010-8z"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div class="table-wrapper">
          <table class="modern-table">
            <thead>
              <tr>
                <th @click="sortBy('DocNo')">
                  Doc No.
                  <span class="sort-icon" v-if="sortKey === 'DocNo'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('DocType')">
                  Document Type
                  <span class="sort-icon" v-if="sortKey === 'DocType'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('ProjectTitle')">
                  Title
                  <span class="sort-icon" v-if="sortKey === 'ProjectTitle'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('RequesterName')">
                  Requester
                  <span class="sort-icon" v-if="sortKey === 'RequesterName'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('RequesterDepartment')">
                  Department
                  <span class="sort-icon" v-if="sortKey === 'RequesterDepartment'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('Amount')">
                  Amount
                  <span class="sort-icon" v-if="sortKey === 'Amount'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('LatestAction')">
                  Status
                  <span class="sort-icon" v-if="sortKey === 'LatestAction'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('LatestActionAt')">
                  Action Date
                  <span class="sort-icon" v-if="sortKey === 'LatestActionAt'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('LatestActorName')">
                  Actor
                  <span class="sort-icon" v-if="sortKey === 'LatestActorName'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th class="action-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="paginatedRows.length === 0">
                <td colspan="10" class="no-data">No approval history</td>
              </tr>
              <tr v-for="row in paginatedRows" :key="row.Id" @click="openDetail(row)">
                <td>{{ row.DocNo || '-' }}</td>
                <td>{{ row.DocType || '-' }}</td>
                <td>{{ row.ProjectTitle || '-' }}</td>
                <td>{{ row.RequesterName || row.RequesterUsername || '-' }}</td>
                <td>{{ row.RequesterDepartment || '-' }}</td>
                <td class="text-right-amount">{{ formatNumber(row.Amount) }}</td>
                <td>
                  <span class="status-badge" :class="badgeClass(row)">
                    {{ displayHistoryStatus(row) }}
                  </span>
                </td>
                <td>{{ formatDateTime(row.LatestActionAt || row.CreateDate) }}</td>
                <td>{{ row.LatestActorName || row.LatestActorUsername || '-' }}</td>
                <td class="action-col">
                  <button class="icon-btn open-btn" @click.stop="openDetail(row)">Open</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pagination">
          <div class="page-summary">Showing {{ rangeStart }}-{{ rangeEnd }} of {{ filteredRows.length }}</div>
          <div class="page-controls">
            <label>Total:
              <select v-model="pageSize">
                <option :value="5">5</option>
                <option :value="10">10</option>
                <option :value="20">20</option>
              </select>
            </label>
            <label>Go to page:
              <select v-model.number="currentPage">
                <option v-for="page in totalPages" :key="`jump-${page}`" :value="page">{{ page }}</option>
              </select>
            </label>
          </div>
          <div class="page-nav">
            <button class="page-nav-btn" @click="goToPage(1)" :disabled="currentPage === 1">«</button>
            <button class="page-nav-btn" @click="prevPage" :disabled="currentPage === 1">&lt;</button>
            <button
              v-for="page in pageNumbers"
              :key="`page-${page}`"
              class="page-number"
              :class="{ active: page === currentPage }"
              @click="goToPage(page)"
            >
              {{ page }}
            </button>
            <button class="page-nav-btn" @click="nextPage" :disabled="currentPage === totalPages">&gt;</button>
            <button class="page-nav-btn" @click="goToPage(totalPages)" :disabled="currentPage === totalPages">»</button>
          </div>
        </div>
      </div>
    </section>

    <div v-if="showModal" class="modal-backdrop">
      <div class="modal-xl">
        <div class="modal-header">
          <h3 class="modal-title">Approval Detail</h3>
          <button class="close-btn" @click="closeModal">Close</button>
        </div>

        <div class="modal-body" v-if="detailLoading">
          <div class="state-card">Loading details...</div>
        </div>

        <div class="modal-body" v-else-if="detailError">
          <div class="state-card error">{{ detailError }}</div>
        </div>

        <div v-else-if="detail" class="modal-body">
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
                <input :value="formatDateTime(detail.RequestDate || detail.CreateDate)" readonly />
              </div>
              <div class="form-row">
                <label>Department</label>
                <input :value="detail.Department || detail.RequesterDepartment || '-'" readonly />
              </div>
              <div class="form-row">
                <label>Document No.</label>
                <input :value="detail.DocNo || '-'" class="doc-no-input" readonly />
              </div>
            </div>

            <template v-if="!isCompareForm && !isFreeForm">
              <div class="textarea-block">
                <label>Project Title Description</label>
                <textarea :value="detail.ProjectTitle || '-'" readonly></textarea>
              </div>

              <div class="form-row spacing-top">
                <label>Pay-in to bank account of : Bank Name</label>
                <input :value="(detail.BankInfo || '').split('\n')[0] || '-'" readonly />
              </div>
              <div class="form-row spacing-top">
                <label>Account Number</label>
                <input :value="(detail.BankInfo || '').split('\n')[1] || '-'" readonly />
              </div>
              <div class="form-row spacing-top">
                <label>Notification e-mail</label>
                <input :value="detail.NotifyEmail || '-'" readonly />
              </div>
              <div class="form-row spacing-top">
                <label>Remark</label>
                <input :value="detail.Remark || '-'" readonly />
              </div>
              <div v-if="isPoNumberDocType" class="form-row spacing-top">
                <label>PO Number</label>
                <input :value="detail.PONumber || '-'" readonly />
              </div>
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

            <div class="table-shell">
              <!-- Settlement items table -->
              <table v-if="isAdvanceSettlement" class="item-table">
                <thead>
                  <tr>
                    <th style="width:10%">DATE</th>
                    <th style="width:46%">DESCRIPTION</th>
                    <th style="width:12%" class="text-center">AMOUNT</th>
                    <th style="width:10%" class="text-center">VAT 7%</th>
                    <th style="width:9%" class="text-center">( WHT )</th>
                    <th style="width:13%" class="text-center">TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(item, index) in detail.Items || []" :key="item.Id || index">
                    <td>{{ item.ItemDate || '-' }}</td>
                    <td>{{ item.ItemDescription || '-' }}</td>
                    <td class="text-right-amount">{{ formatNumber(item.Amount) }}</td>
                    <td class="text-right-amount">{{ Number(item.VatAmount) ? formatNumber(item.VatAmount) : '-' }}</td>
                    <td class="text-right-amount">{{ Number(item.WHT) ? formatNumber(item.WHT) : '-' }}</td>
                    <td class="text-right-amount fw-bold">{{ formatNumber(Number(item.Amount||0) + (Number(item.HasVat) ? Math.round(Number(item.Amount)*7)/100 : 0) - Number(item.WHT||0)) }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="5" class="text-end fw-bold">TOTAL AMOUNT:</td>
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

              <!-- Standard items table -->
              <table v-else class="item-table">
                <thead>
                  <tr>
                    <th style="width: 5%">No</th>
                    <th :style="{ width: isFreeForm ? '33%' : '55%' }">{{ isFreeForm ? 'Description' : 'Project Description' }}</th>
                    <th style="width: 8%">Qty</th>
                    <th style="width: 12%">Price</th>
                    <th v-if="isFreeForm" style="width: 10%">Unit</th>
                    <th v-if="isFreeForm" style="width: 15%">Remark</th>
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
                    <td class="text-right-amount">{{ formatNumber(item.Amount) }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td :colspan="isFreeForm ? 6 : 4" class="text-end fw-bold">Subtotal:</td>
                    <td class="text-right-amount fw-bold">{{ formatNumber(detailVatSummary.subTotalAmount) }}</td>
                  </tr>
                  <tr>
                    <td :colspan="isFreeForm ? 6 : 4" class="text-end fw-bold">VAT ({{ formatNumber(detailVatSummary.vatRate) }}%):</td>
                    <td class="text-right-amount fw-bold">{{ formatNumber(detailVatSummary.vatAmount) }}</td>
                  </tr>
                  <tr>
                    <td :colspan="isFreeForm ? 6 : 4" class="text-end fw-bold">Total Amount:</td>
                    <td class="text-right-amount fw-bold">{{ formatNumber(detailVatSummary.totalAmount) }}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div class="attach-section" v-if="attachmentRows.length">
            <div class="attach-label">Attach File</div>
            <div class="attach-card" v-for="file in attachmentRows" :key="file.name">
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

          <div class="history-section" v-if="detail.Actions?.length">
            <div class="block-head">Approval History</div>
            <div class="table-shell">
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
          </div>

          <div class="flow-section" v-if="flowSteps.length">
            <div class="flow-inner">
              <div class="flow-track" :style="flowTrackStyle(flowSteps)"></div>
              <div class="flow-grid">
              <div v-for="step in flowSteps" :key="step.id || `${step.step_no}-${step.approver_id}`" class="flow-node-wrap">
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
    </div>
  </MainLayout>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
import { fetchJson } from '@/services/api'
import { notifyError } from '@/services/notify'
import { useAuthStore } from '@/stores/auth'
import {
  normalizeApprovalStatus,
  normalizeOptionalApprovalStatus,
  normalizeWorkflowStepName,
  workflowStatusSymbol,
  groupWorkflowSteps,
} from '@/utils/workflowText'
import { formatDateTime } from '@/utils/dateUtils'
import { attachmentRowsFromRecord } from '@/utils/fileUtils'
import { getDetailVatSummary } from '@/utils/financialUtils'
import { resolveTemplateKey } from '@/utils/reportTemplate'
import DOMPurify from 'dompurify'

const router = useRouter()
const authStore = useAuthStore()
const API_BASE = import.meta.env.VITE_API_APP_URL

const rows = ref([])
const availableStatuses = ref([])
const loading = ref(false)
const errorMessage = ref('')
const showModal = ref(false)
const detail = ref(null)
const detailLoading = ref(false)
const detailError = ref('')
const searchText = ref('')
const searchKeyword = ref('')
const statusFilter = ref('')
const currentPage = ref(1)
const pageSize = ref(5)
const sortKey = ref('')
const sortOrder = ref('asc')

const applySearch = () => {
  searchKeyword.value = searchText.value.trim()
}

const sortBy = (key) => {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
    return
  }
  sortKey.value = key
  sortOrder.value = 'asc'
}

const displayApproveStatus = (value) => normalizeOptionalApprovalStatus(value) || '-'

const displayHistoryStatus = (row) =>
  normalizeOptionalApprovalStatus(row.LatestAction) ||
  normalizeOptionalApprovalStatus(row.ApproveStatus) ||
  normalizeOptionalApprovalStatus(row.DocStatus) ||
  '-'

const historyBucket = (row) => {
  const status = String(displayHistoryStatus(row) || '').trim().toUpperCase()
  if (status === 'APPROVE' || status === 'APPROVED') return 'approved'
  if (status === 'RETURN' || status === 'RETURNED') return 'returned'
  if (status === 'REJECT' || status === 'REJECTED') return 'rejected'
  return 'inprocess'
}

const rowStatuses = (row) =>
  [displayHistoryStatus(row), normalizeOptionalApprovalStatus(row.ApproveStatus), normalizeOptionalApprovalStatus(row.DocStatus)]
    .map((value) => String(value || '').trim())
    .filter(Boolean)

const statusOptions = computed(() =>
  availableStatuses.value.length
    ? [...new Set(availableStatuses.value.map((status) => normalizeOptionalApprovalStatus(status)).filter(Boolean))]
    : [...new Set(rows.value.flatMap((row) => rowStatuses(row)))]
)

const filteredRows = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  return rows.value.filter((row) => {
    const matchesKeyword =
      !keyword ||
      [row.DocNo, row.ProjectTitle, row.DocType, row.RequesterName, row.RequesterUsername]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword))

    const matchesStatus = !statusFilter.value || rowStatuses(row).includes(statusFilter.value)
    return matchesKeyword && matchesStatus
  })
})

const sortedRows = computed(() => {
  if (!sortKey.value) return filteredRows.value

  return [...filteredRows.value].sort((a, b) => {
    const valueA =
      sortKey.value === 'RequesterName'
        ? a.RequesterName || a.RequesterUsername || ''
        : sortKey.value === 'LatestActorName'
          ? a.LatestActorName || a.LatestActorUsername || ''
          : sortKey.value === 'LatestAction'
            ? displayHistoryStatus(a)
            : a[sortKey.value] ?? ''

    const valueB =
      sortKey.value === 'RequesterName'
        ? b.RequesterName || b.RequesterUsername || ''
        : sortKey.value === 'LatestActorName'
          ? b.LatestActorName || b.LatestActorUsername || ''
          : sortKey.value === 'LatestAction'
            ? displayHistoryStatus(b)
            : b[sortKey.value] ?? ''

    const dateA = sortKey.value === 'LatestActionAt' ? new Date(valueA).getTime() : Number.NaN
    const dateB = sortKey.value === 'LatestActionAt' ? new Date(valueB).getTime() : Number.NaN
    if (!Number.isNaN(dateA) && !Number.isNaN(dateB) && sortKey.value === 'LatestActionAt') {
      return sortOrder.value === 'asc' ? dateA - dateB : dateB - dateA
    }

    const numberA = Number(valueA)
    const numberB = Number(valueB)
    const bothNumbers = !Number.isNaN(numberA) && !Number.isNaN(numberB) && valueA !== '' && valueB !== ''
    if (bothNumbers) {
      return sortOrder.value === 'asc' ? numberA - numberB : numberB - numberA
    }

    return sortOrder.value === 'asc'
      ? String(valueA).localeCompare(String(valueB), 'th')
      : String(valueB).localeCompare(String(valueA), 'th')
  })
})

const totalPages = computed(() => Math.ceil(filteredRows.value.length / Number(pageSize.value)) || 1)
const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * Number(pageSize.value)
  return sortedRows.value.slice(start, start + Number(pageSize.value))
})
const rangeStart = computed(() => (sortedRows.value.length ? (currentPage.value - 1) * Number(pageSize.value) + 1 : 0))
const rangeEnd = computed(() => Math.min(currentPage.value * Number(pageSize.value), sortedRows.value.length))
const pageNumbers = computed(() => {
  const total = totalPages.value
  const start = Math.max(1, currentPage.value - 2)
  const end = Math.min(total, start + 4)
  const adjustedStart = Math.max(1, end - 4)
  return Array.from({ length: end - adjustedStart + 1 }, (_, index) => adjustedStart + index)
})

const summary = computed(() => ({
  approved: rows.value.filter((row) => historyBucket(row) === 'approved').length,
  returned: rows.value.filter((row) => historyBucket(row) === 'returned').length,
  rejected: rows.value.filter((row) => historyBucket(row) === 'rejected').length,
  inprocess: rows.value.filter((row) => historyBucket(row) === 'inprocess').length,
}))

const attachmentRows = computed(() => {
  return attachmentRowsFromRecord(detail.value)
})
const detailVatSummary = computed(() => getDetailVatSummary(detail.value, detail.value?.Items || []))
const isAdvanceSettlement = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'advancesettlement')
const isDar = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'dar')
// LAR/CAR/PAR only — see sql/2026-07-27_lar_car_par_workflow_redesign.sql. detail.DocType here is the
// numeric ApprovalDocTypes.Id (this page's detail fetch uses sp_GetApprovalWorkflowDetail's d.*).
const isPoNumberDocType = computed(() => [1, 2, 3].includes(Number(detail.value?.DocType)))
const isCompareForm = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'compareform')
const isFreeForm = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'freeform')
const detailAdvMeta = computed(() => { try { return JSON.parse(detail.value?.AdvanceMeta || '{}') } catch { return {} } })
const detailCompareMeta = computed(() => { try { return JSON.parse(detail.value?.CompareMeta || '{}') } catch { return {} } })
const detailFreeFormMeta = computed(() => { try { return JSON.parse(detail.value?.FreeFormMeta || '{}') } catch { return {} } })
const detailFreeFormDetailsHtml = computed(() => DOMPurify.sanitize(detailFreeFormMeta.value.details || ''))
const freeFormData = ref({ ccList: [], approvers: [] })
const compareData = ref({ vendors: [], items: [] })
const getItemVendorPrice = (item, vendorId) => item.prices?.find((p) => p.vendorId === vendorId)?.price || 0
const getItemVendorTotal = (item, vendorId) => item.prices?.find((p) => p.vendorId === vendorId)?.total || 0
const compareVendorTotal = (vendorId) =>
  (compareData.value.items || []).reduce((sum, item) => sum + getItemVendorTotal(item, vendorId), 0)
const compareVendorVat = (vendorId) => compareVendorTotal(vendorId) * (Number(detail.value?.VatRate || 0) / 100)
const compareVendorGrandTotal = (vendorId) => compareVendorTotal(vendorId) + compareVendorVat(vendorId)
const settlExpenses = computed(() => (detail.value?.Items || []).reduce((s, item) => {
  const amt = Number(item.Amount ?? 0)
  const vat = Number(item.VatAmount ?? 0)
  return s + amt + vat - Number(item.WHT ?? 0)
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

const flowSteps = computed(() => {
  if (!detail.value) return []
  const requesterName = detail.value.RequesterName || detail.value.RequesterUsername || '-'
  return groupWorkflowSteps([
    {
      id: 'requester-start',
      step_no: 0,
      step_name: 'Document Created',
      ApproverName: requesterName,
      ApproverUsername: detail.value.RequesterUsername || requesterName,
      status: 'CREATED',
    },
    ...(detail.value.Steps || []).filter((step) => step.status !== 'SKIPPED' && step.status !== 'APPROVED_BY_OTHER'),
  ])
})

watch([statusFilter, pageSize], () => {
  currentPage.value = 1
})

watch(searchKeyword, () => {
  currentPage.value = 1
})

const nextPage = () => {
  if (currentPage.value < totalPages.value) currentPage.value += 1
}

const prevPage = () => {
  if (currentPage.value > 1) currentPage.value -= 1
}

const goToPage = (page) => {
  currentPage.value = Math.min(Math.max(Number(page) || 1, 1), totalPages.value)
}

const formatNumber = (value) =>
  (Number(value) || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const workflowStepLabel = (stepName) => normalizeWorkflowStepName(stepName)

const workflowSymbol = (step) => workflowStatusSymbol(step.status)

const badgeClass = (row) => {
  return historyBucket(row)
}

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
    return { background: '#c8d8ea' }
  }

  const completedCount = visibleSteps.filter((step) => ['CREATED', 'APPROVED'].includes(step.status)).length
  const progress = Math.max(0, Math.min(100, (completedCount / (visibleSteps.length - 1)) * 100))
  return {
    background: `linear-gradient(90deg, #178f43 0%, #178f43 ${progress}%, #c8d8ea ${progress}%, #c8d8ea 100%)`,
  }
}

const flowApprover = (step) => step.ApproverName || step.ApproverUsername || step.status || '-'

const handleAuthError = (err) => {
  if (err?.status !== 401) return false
  localStorage.removeItem('user')
  localStorage.removeItem('authToken')
  localStorage.removeItem('access_token')
  notifyError('Your session has expired or you do not have permission.')
  router.replace('/')
  return true
}

const loadData = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/history`)
    rows.value = Array.isArray(data) ? data : []
  } catch (err) {
    console.error('Load approval history failed:', err)
    rows.value = []
    errorMessage.value = err.message || 'Failed to load approval history.'
    handleAuthError(err)
  } finally {
    loading.value = false
  }
}

const loadStatusOptions = async () => {
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/history/statuses`)
    availableStatuses.value = Array.isArray(data) ? data.filter(Boolean) : []
  } catch (err) {
    console.error('Load approval history statuses failed:', err)
    availableStatuses.value = []
    handleAuthError(err)
  }
}

const loadCompareData = async (approvalId) => {
  if (!approvalId) return
  try {
    compareData.value = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/compare-data`)
  } catch (err) {
    console.error('Failed to load compare data', err)
    compareData.value = { vendors: [], items: [] }
  }
}

const loadFreeFormData = async (approvalId) => {
  if (!approvalId) return
  try {
    freeFormData.value = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/free-form-data`)
  } catch (err) {
    console.error('Failed to load free form data', err)
    freeFormData.value = { ccList: [], approvers: [] }
  }
}

const openDetail = async (row) => {
  detailLoading.value = true
  detailError.value = ''
  showModal.value = true
  try {
    detail.value = await fetchJson(`${API_BASE}/api/approvals/${row.Id}`)
    if (resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'compareform') {
      await loadCompareData(row.Id)
    }
    if (resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'freeform') {
      await loadFreeFormData(row.Id)
    }
  } catch (err) {
    console.error('Load history detail failed:', err)
    detail.value = null
    detailError.value = err.message || 'Failed to load document details.'
    if (handleAuthError(err)) closeModal()
  } finally {
    detailLoading.value = false
  }
}

const closeModal = () => {
  showModal.value = false
  detail.value = null
  detailError.value = ''
}

onMounted(async () => {
  if (!authStore.user) {
    router.replace('/')
    return
  }
  await loadStatusOptions()
  await loadData()
})
</script>

<style scoped>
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
.page-shell {
  display: flex;
  flex-direction: column;
  gap: 28px;
  min-width: 0;
}

.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.page-title {
  margin: 0;
  font-size: 28px;
  color: #244131;
}

.page-subtitle {
  margin: 6px 0 0;
  color: #607067;
}

.refresh-btn {
  border: none;
  border-radius: 12px;
  background: #178f43;
  color: #fff;
  padding: 10px 18px;
  font-weight: 700;
  cursor: pointer;
}

.state-card,
.search-section,
.summary-card,
.table-wrapper {
  background: #fff;
  border: 1px solid #dce7df;
  border-radius: 16px;
  box-shadow: 0 14px 32px rgba(23, 143, 67, 0.08);
}

.state-card {
  padding: 16px 18px;
}

.state-card.error {
  color: #b42318;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 10px;
}

.summary-card {
  padding: 18px 20px;
}

.summary-label {
  color: #607067;
  font-size: 13px;
  font-weight: 700;
}

.summary-value {
  margin-top: 8px;
  font-size: 28px;
  font-weight: 800;
  color: #214332;
}

.summary-card.approved {
  background: linear-gradient(135deg, #f5fff8, #ffffff);
}

.summary-card.returned {
  background: linear-gradient(135deg, #fff8ef, #ffffff);
}

.summary-card.rejected {
  background: linear-gradient(135deg, #fff5f5, #ffffff);
}

.summary-card.inprocess {
  background: linear-gradient(135deg, #f5fbff, #ffffff);
}

.search-section {
  padding: 16px 20px;
  width: min(100%, 1180px);
  align-self: flex-end;
  margin-left: auto;
  margin-top: 4px;
  margin-bottom: 12px;
}

.search-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 380px) 46px;
  gap: 12px 16px;
  align-items: center;
}

.search-field {
  display: grid;
  min-width: 0;
}

.search-field label {
  font-size: 13px;
  font-weight: 600;
  color: #244131;
  white-space: nowrap;
}

.inline-field {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  align-items: center;
  column-gap: 10px;
}

.field-control {
  min-width: 0;
}

.search-field input,
.search-field select,
.form-row input,
.textarea-block textarea {
  width: 100%;
  height: 42px;
  padding: 0 14px;
  border: 1px solid #cfd8d4;
  border-radius: 10px;
  background: #fff;
  font-size: 14px;
}

.doc-no-input {
  background: #f1f3f2 !important;
  color: #52615a;
  cursor: not-allowed;
}

.textarea-block textarea {
  height: 96px;
  padding: 12px 14px;
  resize: vertical;
}

.status-field {
  width: 100%;
  justify-self: end;
}

.search-action {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.search-btn {
  border: none;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #178f43;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 8px 18px rgba(23, 143, 67, 0.18);
}

.table-wrapper {
  overflow: hidden;
  overflow-x: auto;
}

.table-wrapper {
  margin-top: 2px;
}

.modern-table {
  width: 100%;
  border-collapse: collapse;
}

.modern-table {
  min-width: 1240px;
}

.modern-table th,
.modern-table td {
  padding: 12px 14px;
  border-bottom: 1px solid #edf2ee;
  text-align: left;
}
.modern-table th:first-child,
.modern-table td:first-child {
  width: 150px;
  min-width: 150px;
  white-space: nowrap;
}

.modern-table th {
  background: #2f8337;
  color: #fff;
  cursor: pointer;
}

.modern-table tbody tr:nth-child(even) {
  background: #f5fbf7;
}

.modern-table tbody tr:hover {
  background: #eef8f1;
  cursor: pointer;
}

.action-col {
  text-align: center;
}

.text-right-amount {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.no-data {
  text-align: center !important;
  color: #607067;
}

.sort-icon {
  margin-left: 6px;
  font-size: 12px;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 96px;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.status-badge.approved {
  background: #e9f8ee;
  color: #177d3c;
}

.status-badge.returned {
  background: #fff3e3;
  color: #b96b15;
}

.status-badge.rejected {
  background: #fdecec;
  color: #c53a36;
}

.status-badge.inprocess {
  background: #e9f1fb;
  color: #2c69b3;
}

.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 18px;
  padding-right: 6px;
}

.page-summary {
  color: #43594d;
  font-size: 14px;
}

.page-controls,
.page-nav {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.page-controls label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #43594d;
  font-size: 14px;
}

.page-controls select,
.page-nav-btn,
.page-number,
.icon-btn,
.close-btn {
  height: 36px;
  border-radius: 6px;
  border: 1px solid #cfd8d4;
  background: #fff;
  padding: 0 10px;
}

.page-nav-btn,
.page-number {
  min-width: 34px;
  cursor: pointer;
}

.page-nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-number.active {
  color: #1e63c4;
  border-color: #d3ddf8;
  background: #f5f8ff;
}

.icon-btn.open-btn {
  color: #215ea8;
  cursor: pointer;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  z-index: 1000;
}

.modal-xl {
  width: min(1280px, 96vw);
  max-height: 92vh;
  background: #ffffff;
  border-radius: 14px;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 24px;
  background: #e6ece9;
}

.modal-title {
  margin: 0;
  font-size: 18px;
  color: #244131;
}

.modal-body {
  padding: 22px 32px;
  background: #f4f6f5;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.readonly-form {
  background: #ffffff;
  padding: 20px 24px;
  border-radius: 8px;
  border: 1px solid #d6e4dc;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 18px;
}

.form-row {
  display: flex;
  align-items: center;
  gap: 14px;
}

.form-row label,
.textarea-block label,
.attach-label,
.block-head {
  font-weight: 700;
  color: #244131;
}

.form-row label {
  width: 140px;
  flex-shrink: 0;
}

.spacing-top {
  margin-top: 10px;
}

.textarea-block {
  margin-top: 16px;
  display: grid;
  gap: 10px;
}

.attach-section,
.history-section {
  background: #ffffff;
  border: 1px solid #d6e4dc;
  border-radius: 12px;
  padding: 18px 20px;
  box-shadow: none;
}

.attach-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  border: 1px solid #dbe7e0;
  border-radius: 8px;
  padding: 10px 14px;
  margin-bottom: 10px;
}

.file-name {
  color: #215ea8;
  text-decoration: none;
}

.flow-section {
  position: relative;
  background: #ffffff;
  border: 1px solid #d6e4dc;
  border-radius: 12px;
  padding: 26px 24px 20px;
  min-height: 148px;
  overflow-x: auto;
  overflow-y: visible;
  box-shadow: none;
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
  align-items: start;
  min-width: max-content;
}

.flow-node-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
  min-height: 100px;
  justify-content: flex-start;
  width: 190px;
  flex: 0 0 190px;
}

.flow-node {
  width: 38px;
  height: 38px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  position: relative;
  z-index: 1;
  background: #94a3b8;
}

.flow-node.created {
  background: #178f43;
}

.flow-node.approved,
.flow-node.pending {
  background: #2d7dd2;
}

.flow-node.rejected {
  background: #df625f;
}

.flow-node.returned {
  background: #ec9d4f;
}

.flow-text {
  font-weight: 600;
  color: #234131;
  line-height: 1.35;
  word-break: keep-all;
}

.flow-subtext {
  font-size: 12px;
  color: #5f7067;
}

.item-section {
  margin-top: 22px;
}

.table-shell {
  overflow-x: auto;
  background: #ffffff;
  border-radius: 8px;
  border: 1px solid #d6e4dc;
}

.settl-summary { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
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
  min-width: 640px;
  border-collapse: collapse;
  background: #ffffff;
}

.item-table thead th {
  background: #cfe4d8;
  text-align: center;
  font-weight: 600;
  font-size: 13px;
  padding: 10px;
  border: 1px solid #d6e4dc;
  color: #244131;
}

.item-table td {
  border: 1px solid #e1ece6;
  padding: 8px;
  font-size: 13px;
  text-align: left;
}

.item-table tfoot td {
  border: 1px solid #d6e4dc;
  padding: 10px;
  font-weight: 600;
  background: #f4f8f6;
}

@media (max-width: 1200px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .search-section {
    width: 100%;
    align-self: stretch;
  }

  .search-grid,
  .form-grid {
    grid-template-columns: 1fr;
  }

  .inline-field {
    grid-template-columns: 80px minmax(0, 1fr);
  }
}

@media (max-width: 768px) {
  .page-head {
    flex-direction: column;
    align-items: stretch;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    flex-direction: column;
    align-items: stretch;
  }

  .form-row label {
    width: auto;
  }

  .pagination,
  .page-controls,
  .page-nav {
    justify-content: flex-start;
  }

  .flow-track {
    display: none;
  }
}

@media (max-width: 640px) {
  .search-section,
  .summary-card,
  .attach-section,
  .history-section,
  .readonly-form {
    padding: 16px;
  }

  .inline-field,
  .form-row {
    grid-template-columns: 1fr;
  }

  .form-row {
    align-items: stretch;
  }

  .modal-header,
  .modal-body {
    padding: 16px;
  }
}
</style>

