<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">Pending Approvals</h2>
          <p class="page-subtitle">Documents waiting for your action in the current workflow step.</p>
        </div>
        <button class="ghost-btn" type="button" @click="loadData" :disabled="loading">Refresh</button>
      </div>

      <div v-if="loading" class="state-card">Loading data...</div>
      <div v-else-if="errorMessage" class="state-card error">{{ errorMessage }}</div>
      <div v-else>
        <div class="search-section">
          <div class="search-grid">
            <div class="search-field keyword-field inline-field">
              <label for="waiting-search">Search</label>
              <div class="field-control">
                <input
                  id="waiting-search"
                  v-model.trim="searchText"
                  type="text"
                  placeholder="Search document no., title, requester, or department"
                  @keyup.enter="applySearch"
                />
              </div>
            </div>
            <div class="search-field doctype-field inline-field">
              <label for="waiting-doctype-filter">Type</label>
              <div class="field-control">
                <select id="waiting-doctype-filter" v-model="docTypeFilter">
                  <option value="">All</option>
                  <option v-for="docType in docTypeOptions" :key="docType" :value="docType">
                    {{ docType }}
                  </option>
                </select>
              </div>
            </div>
            <div class="search-field status-field inline-field">
              <label for="waiting-status-filter">Status</label>
              <div class="field-control">
                <select id="waiting-status-filter" v-model="statusFilter">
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
                  Document No.
                  <span class="sort-icon" v-if="sortKey === 'DocNo'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('DocType')">
                  Document Type
                  <span class="sort-icon" v-if="sortKey === 'DocType'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('ProjectTitle')">
                  Project Title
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
                <th @click="sortBy('ApproveStatus')">
                  Status
                  <span class="sort-icon" v-if="sortKey === 'ApproveStatus'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th @click="sortBy('StepName')">
                  Step
                  <span class="sort-icon" v-if="sortKey === 'StepName'">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th class="action-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="paginatedRows.length === 0">
                <td colspan="9" class="no-data">No pending approvals</td>
              </tr>
              <tr
                v-for="row in paginatedRows"
                :key="`${row.Id}-${row.StepId}`"
                @click="openApproval(row)"
              >
                <td>{{ row.DocNo || '-' }}</td>
                <td>{{ row.DocType || '-' }}</td>
                <td>{{ row.ProjectTitle || '-' }}</td>
                <td>{{ row.RequesterName || row.RequesterUsername || '-' }}</td>
                <td>{{ row.RequesterDepartment || '-' }}</td>
                <td class="text-right-amount">{{ formatNumber(row.Amount) }}</td>
                <td>{{ displayRowStatus(row) }}</td>
                <td>{{ flowStepLabel(row.StepName) }}</td>
                <td class="action-col">
                  <button class="icon-btn open-btn" @click.stop="openApproval(row)">Open</button>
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
                <label>{{ isPettyCashSettlement ? 'Date period' : 'Date request' }}</label>
                <input :value="formatDateForUI(detail.RequestDate || detail.CreateDate)" readonly />
              </div>
              <div class="form-row">
                <label>Department</label>
                <input :value="detail.Department || detail.RequesterDepartment || '-'" readonly />
              </div>
              <div class="form-row">
                <label>Document No.</label>
                <div class="copy-field">
                  <input :value="detail.DocNo || '-'" class="doc-no-input" readonly />
                  <CopyIconButton :text="detail.DocNo" title="Copy Document No." />
                </div>
              </div>
            </div>

            <template v-if="!isCompareForm && !isFreeForm">
              <div v-if="!isPettyCashSettlement" class="textarea-block">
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
                  <th style="width: 11%">ค่าใช้จ่ายก่อน VAT</th>
                  <th style="width: 11%">VAT 7%</th>
                  <th style="width: 11%">หัก WHT 3%/5%</th>
                  <th style="width: 12%">จ่ายสุทธิ</th>
                  <th style="width: 14%">Budget คงเหลือ</th>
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
                  <td class="pcs-budget-cell"></td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" class="text-end fw-bold">รวม / Total:</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(pettyCashSettlementTotals.amountBeforeVat) }}</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(pettyCashSettlementTotals.vatAmount) }}</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(pettyCashSettlementTotals.whtAmount) }}</td>
                  <td class="text-right-amount fw-bold">{{ formatNumber(pettyCashSettlementTotals.netAmount) }}</td>
                  <td
                    class="text-right-amount fw-bold pcs-budget-cell"
                    :class="{ 'pcs-budget-over': pettyCashSettlementBudgetRemaining < 0 }"
                  >
                    {{
                      pettyCashSettlementBudgetRemaining == null
                        ? '-'
                        : formatNumber(pettyCashSettlementBudgetRemaining)
                    }}
                    <span v-if="pettyCashSettlementBudget != null" class="pcs-budget-cap">
                      / {{ formatNumber(pettyCashSettlementBudget) }}
                    </span>
                  </td>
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

          <div class="attach-section" v-if="attachmentRows.length">
            <div class="attach-label">Attach File</div>
            <div class="attach-card" v-for="file in attachmentRows" :key="file.name">
              <div class="file-display">
                <a :href="`${API_BASE}/uploads/${file.name}`" target="_blank" class="file-name" :title="file.name">{{
                  file.displayName
                }}</a>
              </div>
            </div>
          </div>

          <div class="history-section" v-if="detail.Actions?.length">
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

          <div class="flow-section" v-if="flowSteps.length">
            <div class="flow-inner">
              <div class="flow-track" :style="flowTrackStyle(flowSteps)"></div>
              <div class="flow-grid">
              <div
                v-for="step in flowSteps"
                :key="step.id || `${step.step_no}-${step.approver_id}`"
                class="flow-node-wrap"
              >
                <div class="flow-node" :class="flowNodeClass(step)">
                  <span>{{ flowSymbol(step) }}</span>
                </div>
                <div class="flow-text">{{ flowStepLabel(step.step_name) }}</div>
                <div v-if="!isFreeForm" class="flow-subtext">{{ flowApprover(step) }}</div>
              </div>
            </div>
            </div>
          </div>
        </div>

        <div class="modal-footer" v-if="detail">
          <button class="btn green" @click="submitAction('APPROVE')" :disabled="actionLoading">
            Approve
          </button>
          <button class="btn orange" @click="submitAction('REJECT')" :disabled="actionLoading">
            Reject
          </button>
          <button class="btn blue" @click="submitAction('RETURN')" :disabled="actionLoading">
            Return
          </button>
          <button class="btn red" @click="closeModal" :disabled="actionLoading">Close</button>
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
import { closeLoadingNotification, notifyError, notifySuccess, showLoadingNotification } from '@/services/notify'
import { promptApprovalRemark } from '@/services/approvalActionDialog'
import {
  normalizeApprovalStatus,
  normalizeOptionalApprovalStatus,
  normalizeWorkflowStepName,
  workflowStatusSymbol,
  groupWorkflowSteps,
} from '@/utils/workflowText'
import { formatDateForUI, formatDateTime } from '@/utils/dateUtils'
import { attachmentRowsFromRecord } from '@/utils/fileUtils'
import { getDetailVatSummary } from '@/utils/financialUtils'
import { resolveTemplateKey, sortDocTypesForDisplay } from '@/utils/reportTemplate'
import DOMPurify from 'dompurify'
import CopyIconButton from '@/components/CopyIconButton.vue'

const router = useRouter()
const API_BASE = import.meta.env.VITE_API_APP_URL

const rows = ref([])
const availableStatuses = ref([])
const docTypes = ref([])
const loading = ref(false)
const errorMessage = ref('')
const currentPage = ref(1)
const pageSize = ref(5)
const sortKey = ref('')
const sortOrder = ref('asc')
const searchText = ref('')
const searchKeyword = ref('')
const statusFilter = ref('')
const docTypeFilter = ref('')

const showModal = ref(false)
const selectedRow = ref(null)
const detail = ref(null)
const detailLoading = ref(false)
const detailError = ref('')
const actionLoading = ref(false)

const sortBy = (key) => {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
    return
  }
  sortKey.value = key
  sortOrder.value = 'asc'
}

const formatNumber = (value) =>
  Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const displayRowStatus = (row) =>
  normalizeOptionalApprovalStatus(row.ApproveStatus) || normalizeOptionalApprovalStatus(row.DocStatus) || '-'


const handleAuthError = (err) => {
  if (err?.status !== 401) return false
  localStorage.removeItem('user')
  localStorage.removeItem('authToken')
  localStorage.removeItem('access_token')
  router.replace('/')
  return true
}

const rowStatuses = (row) =>
  [displayRowStatus(row), normalizeOptionalApprovalStatus(row.DocStatus)]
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
      [
        row.DocNo,
        row.DocType,
        row.ProjectTitle,
        row.RequesterName,
        row.RequesterUsername,
        row.RequesterDepartment,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword))

    const matchesStatus = !statusFilter.value || rowStatuses(row).includes(statusFilter.value)
    const matchesDocType = !docTypeFilter.value || row.DocType === docTypeFilter.value

    return matchesKeyword && matchesStatus && matchesDocType
  })
})

const docTypeOptions = computed(() =>
  [...new Set(docTypes.value.map((docType) => docType.DocType).filter(Boolean))]
)

const sortedRows = computed(() => {
  if (!sortKey.value) return filteredRows.value

  return [...filteredRows.value].sort((a, b) => {
    const valueA =
      sortKey.value === 'RequesterName'
        ? a.RequesterName || a.RequesterUsername || ''
        : sortKey.value === 'ApproveStatus'
          ? displayRowStatus(a)
          : a[sortKey.value] ?? ''
    const valueB =
      sortKey.value === 'RequesterName'
        ? b.RequesterName || b.RequesterUsername || ''
        : sortKey.value === 'ApproveStatus'
          ? displayRowStatus(b)
          : b[sortKey.value] ?? ''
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

const totalPages = computed(() => Math.ceil(filteredRows.value.length / pageSize.value) || 1)

const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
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

const displayDocType = computed(() =>
  String(detail.value?.DocTypeName ?? detail.value?.DocumentType ?? detail.value?.DocType ?? '').trim()
)

const attachmentRows = computed(() => {
  if (isAdvanceSettlement.value) return []
  const rows = attachmentRowsFromRecord(detail.value)
  return isFreeForm.value || isPettyCashSettlement.value ? rows : rows.slice(0, 1)
})
const detailVatSummary = computed(() => getDetailVatSummary(detail.value, detail.value?.Items || []))
const isAdvanceSettlement = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'advancesettlement')
const isPettyCash = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'pettycash')
const isDar = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'dar')
const isCompareForm = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'compareform')
const isFreeForm = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'freeform')
const isPettyCashSettlement = computed(() => resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'pettycashsettlement')
const pettyCashSettlementItems = ref([])
const pettyCashSettlementBudget = ref(null)
const pettyCashSettlementBudgetRemaining = computed(() =>
  pettyCashSettlementBudget.value == null
    ? null
    : pettyCashSettlementBudget.value - pettyCashSettlementTotals.value.netAmount
)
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
const itemTaxLabel = (item) => {
  const taxType = item?.TaxType || (Number(item?.HasVat) ? 'VAT' : 'NONE')
  return taxType === 'VAT' ? 'VAT' : 'Ex-VAT'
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

const flowSteps = computed(() => {
  if (!detail.value) return []

  const requesterName = detail.value.RequesterName || detail.value.RequesterUsername || '-'
  const createdStep = {
    id: 'requester-start',
    step_no: 0,
      step_name: 'Document Creator',
    ApproverName: requesterName,
    ApproverUsername: detail.value.RequesterUsername || requesterName,
    status: 'CREATED',
  }

  const visibleSteps = (detail.value.Steps || []).filter((step) => step.status !== 'SKIPPED' && step.status !== 'APPROVED_BY_OTHER')

  return groupWorkflowSteps([createdStep, ...visibleSteps])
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

const loadDocTypes = async () => {
  try {
    const data = await fetchJson(`${API_BASE}/api/doc-types`)
    const mapped = (Array.isArray(data) ? data : []).map((item) => ({
      Id: Number(item.Id),
      DocType: item.DocType,
    }))
    docTypes.value = sortDocTypesForDisplay(mapped, (dt) => dt.DocType)
  } catch (err) {
    console.error('Load doc types failed:', err)
    docTypes.value = []
  }
}

const loadStatusOptions = async () => {
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/waiting/statuses`)
    availableStatuses.value = Array.isArray(data) ? data.filter(Boolean) : []
  } catch (err) {
    console.error('Load waiting approval statuses failed:', err)
    availableStatuses.value = []
    handleAuthError(err)
  }
}

const loadData = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/waiting`)
    rows.value = Array.isArray(data) ? data : []
    if (currentPage.value > totalPages.value) {
      currentPage.value = totalPages.value
    }
  } catch (err) {
    console.error('Load waiting approvals failed:', err)
    rows.value = []
    if (!handleAuthError(err)) {
      errorMessage.value = err.message || 'Failed to load pending approvals.'
    }
  } finally {
    loading.value = false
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

const loadPettyCashSettlementItems = async (approvalId) => {
  if (!approvalId) return
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/pettycash-settlement-items`)
    pettyCashSettlementItems.value = data.items || []
  } catch (err) {
    console.error('Failed to load petty cash settlement items', err)
    pettyCashSettlementItems.value = []
  }
  try {
    const budgetData = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/pettycash-settlement-budget`)
    pettyCashSettlementBudget.value = Number(budgetData?.budgetAmount ?? null)
  } catch (err) {
    console.error('Failed to load petty cash settlement budget', err)
    pettyCashSettlementBudget.value = null
  }
}

const loadDetail = async (id) => {
  detailLoading.value = true
  detailError.value = ''
  detail.value = null
  try {
    detail.value = await fetchJson(`${API_BASE}/api/approvals/${id}`)
    if (resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'compareform') {
      await loadCompareData(id)
    }
    if (resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'freeform') {
      await loadFreeFormData(id)
    }
    if (resolveTemplateKey(detail.value?.DocType || detail.value?.DocTypeName || '') === 'pettycashsettlement') {
      await loadPettyCashSettlementItems(id)
    }
  } catch (err) {
    console.error('Load waiting approval detail failed:', err)
    if (!handleAuthError(err)) {
      detailError.value = err.message || 'Failed to load document details.'
    }
  } finally {
    detailLoading.value = false
  }
}

const openApproval = async (row) => {
  selectedRow.value = row
  showModal.value = true
  await loadDetail(row.Id)
}

const closeModal = () => {
  showModal.value = false
  selectedRow.value = null
  detail.value = null
  detailError.value = ''
}

const submitAction = async (action) => {
  if (!detail.value || actionLoading.value) return

  const prompt = await promptApprovalRemark(action)
  if (!prompt.confirmed) return

  actionLoading.value = true
  showLoadingNotification(
    action === 'APPROVE'
      ? 'Approving document...'
      : action === 'REJECT'
        ? 'Rejecting document...'
        : 'Returning document...'
  )
  try {
    await fetchJson(`${API_BASE}/api/approvals/${detail.value.Id}/action`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action,
        remark: prompt.remark,
        stepId: selectedRow.value?.StepId || null,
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
    closeModal()
    await loadData()
  } catch (err) {
    closeLoadingNotification()
    console.error('Approval action failed:', err)
    if (!handleAuthError(err)) {
      notifyError(err.message || 'Action failed.')
    }
  } finally {
    actionLoading.value = false
  }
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

const flowSymbol = (step) => workflowStatusSymbol(step.status)

const flowStepLabel = (stepName) => normalizeWorkflowStepName(stepName)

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

const applySearch = () => {
  searchKeyword.value = searchText.value.trim()
}

watch([statusFilter, docTypeFilter, pageSize], () => {
  currentPage.value = 1
})

watch(searchKeyword, () => {
  currentPage.value = 1
})

onMounted(async () => {
  await loadDocTypes()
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
  gap: 20px;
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
  color: #5d6f64;
}

.open-btn {
  border: none;
  border-radius: 10px;
  padding: 10px 16px;
  background: #178f43;
  color: #fff;
  cursor: pointer;
  font-weight: 600;
}

.open-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ghost-btn {
  border: 1px solid #cfd8d4;
  border-radius: 10px;
  padding: 10px 14px;
  background: #fff;
  color: #244131;
  cursor: pointer;
  font-weight: 600;
}

.ghost-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.table-wrapper {
  background: #ffffff;
  border-radius: 10px;
  border: 1px solid #d6e4dc;
  overflow: hidden;
  overflow-x: auto;
}

.modern-table {
  width: 100%;
  min-width: 1120px;
  border-collapse: collapse;
}

.modern-table thead {
  background: #2e7d32;
  color: white;
}

.modern-table th {
  padding: 12px;
  font-size: 13px;
  user-select: none;
  cursor: pointer;
}

.modern-table td {
  padding: 10px 12px;
  font-size: 13px;
  border-top: 1px solid #e6ece9;
}
.modern-table th:first-child,
.modern-table td:first-child {
  width: 160px;
  min-width: 160px;
  white-space: nowrap;
}

.modern-table tbody tr:nth-child(even) {
  background: #f6faf8;
}

.modern-table tbody tr:hover {
  background: #e8f5ee;
  transition: 0.2s;
  cursor: pointer;
}

.no-data {
  text-align: center;
  color: #607067;
}

.sort-icon {
  margin-left: 6px;
  font-size: 12px;
}

.action-col {
  text-align: center;
}

.text-right-amount {
  text-align: right;
  padding-right: 12px;
  font-variant-numeric: tabular-nums;
}

.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 18px;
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
.page-number {
  height: 36px;
  min-width: 34px;
  border-radius: 6px;
  border: 1px solid #cfd8d4;
  background: #fff;
  padding: 0 10px;
}

.page-nav-btn,
.page-number {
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

.state-card {
  background: #fff;
  border: 1px solid #dce7df;
  border-radius: 16px;
  box-shadow: 0 14px 32px rgba(23, 143, 67, 0.08);
  padding: 32px;
  text-align: center;
  color: #4f6058;
}

.state-card.error {
  color: #b42318;
}

.search-section {
  background: #fff;
  border: 1px solid #dce7df;
  border-radius: 16px;
  box-shadow: 0 14px 32px rgba(23, 143, 67, 0.08);
  padding: 16px 20px;
  margin-bottom: 18px;
  width: min(100%, 1240px);
  margin-left: auto;
}

.search-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(240px, 300px) minmax(240px, 300px) 46px;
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
.search-field select {
  width: 100%;
  height: 42px;
  padding: 0 14px;
  border: 1px solid #cfd8d4;
  border-radius: 10px;
  background: #fff;
  font-size: 14px;
}

.keyword-field {
  width: 100%;
}

.keyword-field input {
  width: 100%;
}

.doctype-field {
  width: 100%;
  justify-self: end;
}

.doctype-field select {
  width: 100%;
}

.status-field {
  width: 100%;
  justify-self: end;
}

.status-field select {
  width: 100%;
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
  transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
}

.search-btn:hover {
  background: #127338;
  box-shadow: 0 10px 22px rgba(23, 143, 67, 0.24);
}

.search-btn:active {
  transform: translateY(1px);
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.18);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1050;
}

.modal-xl {
  width: min(96vw, 1360px);
  max-width: 96vw;
  background: #ffffff;
  border-radius: 10px;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.15);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  background: #e6ece9;
  padding: 14px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-title {
  font-size: 20px;
  font-weight: 700;
}

.close-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 14px;
}

.modal-body {
  padding: 22px 32px;
  background: #f4f6f5;
  overflow-y: auto;
}

.doc-type {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 22px;
}

.doc-type-label {
  font-weight: 600;
  font-size: 14px;
  min-width: 130px;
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
  border-radius: 8px;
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
  text-align: right;
  font-weight: 600;
  font-size: 13px;
  margin-right: 12px;
}

.form-row input {
  flex: 1;
  height: 32px;
  padding: 6px 10px;
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}

.copy-field {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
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

.textarea-block label {
  display: block;
  font-weight: 600;
  font-size: 13px;
  margin: 0 0 8px;
}

.textarea-block textarea {
  width: 100%;
  min-height: 84px;
  padding: 8px 10px;
  border: 1px solid #cfd8d4;
  border-radius: 6px;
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

.settl-summary { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.pcs-fixed-label-en { font-size: 11px; color: #5d6f64; }
.pcs-budget-cell { color: #178f43; }
.pcs-budget-over { color: #dc2626; font-weight: 700; }
.pcs-budget-cap { margin-left: 4px; font-size: 11px; font-weight: 400; color: #5a7a6b; white-space: nowrap; }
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
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #d6e4dc;
}

.item-table thead th {
  background: #cfe4d8;
  text-align: center;
  font-weight: 600;
  font-size: 13px;
  padding: 10px;
  border: 1px solid #d6e4dc;
}

.item-table td {
  border: 1px solid #e1ece6;
  padding: 8px;
  font-size: 13px;
}

.item-table tfoot td {
  border: 1px solid #d6e4dc;
  padding: 10px;
  font-weight: 600;
  background: #f4f8f6;
}

.text-center {
  text-align: center;
}

.text-end {
  text-align: right;
}

.fw-bold {
  font-weight: 700;
}

.flow-section {
  position: relative;
  background: #ffffff;
  border: 1px solid #d6e4dc;
  border-radius: 12px;
  padding: 26px 24px 20px;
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
  font-weight: 600;
  color: #234131;
  line-height: 1.35;
  word-break: keep-all;
}

.flow-subtext {
  font-size: 12px;
  color: #5f7067;
}

.attach-label,
.block-head {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 12px;
  display: block;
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

.file-display {
  flex: 1;
  font-size: 13px;
}

.file-name {
  color: #2e7d32;
  font-weight: 500;
}

.modal-footer {
  background: #e6ece9;
  padding: 18px;
  text-align: center;
}

.btn {
  padding: 8px 22px;
  border-radius: 22px;
  border: none;
  margin: 0 8px;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

.btn:disabled {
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
  .modal-xl {
    width: 95vw;
  }

  .form-grid,
  .search-grid {
    grid-template-columns: 1fr;
  }
  .search-section {
    width: 100%;
  }
  .inline-field {
    grid-template-columns: 80px minmax(0, 1fr);
  }

  .form-row label {
    width: 130px;
  }
}

@media (max-width: 900px) {
  .page-head {
    flex-direction: column;
    align-items: stretch;
  }
  .modal-body {
    padding: 18px 16px;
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
  .search-section {
    padding: 14px 16px;
  }
  .inline-field,
  .form-row {
    grid-template-columns: 1fr;
  }
  .form-row {
    align-items: stretch;
  }
  .form-row label {
    width: auto;
    text-align: left;
    margin-right: 0;
    margin-bottom: 6px;
  }
  .modal-header,
  .modal-footer {
    padding-inline: 16px;
  }
  .btn {
    width: 100%;
    margin: 6px 0;
  }
}
</style>
