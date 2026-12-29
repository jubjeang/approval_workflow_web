<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">{{ allMode ? 'All List' : 'My List' }}</h2>
          <p class="page-subtitle">
            {{
              allMode
                ? 'Read-only view of every submitted document in the company.'
                : 'Showing documents you requested or participate in approving.'
            }}
          </p>
        </div>
        <div class="page-actions">
          <button
            type="button"
            class="ghost-btn"
            :disabled="refreshing"
            title="Refresh"
            @click="refreshList"
          >
            {{ refreshing ? 'Refreshing...' : 'Refresh' }}
          </button>
          <button
            v-if="!allMode"
            class="refresh-btn"
            @click="openModal()"
            :disabled="!canCreate"
            :title="canCreate ? 'Create new request' : 'Only Requester role can create documents'"
          >
            Create Document
          </button>
        </div>
      </div>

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
            <label for="approval-search">Search</label>
            <div class="field-control">
              <input
                id="approval-search"
                v-model.trim="searchText"
                type="text"
                placeholder="Search document no., title, or document type"
                @keyup.enter="applySearch"
              />
            </div>
          </div>
          <div class="search-field doctype-field inline-field">
            <label for="approval-doctype-filter">Type</label>
            <div class="field-control">
              <select id="approval-doctype-filter" v-model="docTypeFilter">
                <option value="">All</option>
                <option v-for="docType in docTypeOptions" :key="docType" :value="docType">
                  {{ docType }}
                </option>
              </select>
            </div>
          </div>
          <div class="search-field status-field inline-field">
            <label for="approval-status-filter">Status</label>
            <div class="field-control">
              <select id="approval-status-filter" v-model="statusFilter">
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
                <span class="sort-icon" v-if="sortKey === 'DocNo'">{{
                  sortOrder === 'asc' ? '↑' : '↓'
                }}</span>
              </th>
              <th @click="sortBy('ProjectTitle')">
                Title
                <span class="sort-icon" v-if="sortKey === 'ProjectTitle'">{{
                  sortOrder === 'asc' ? '↑' : '↓'
                }}</span>
              </th>
              <th @click="sortBy('DocType')">
                Document Type
                <span class="sort-icon" v-if="sortKey === 'DocType'">{{
                  sortOrder === 'asc' ? '↑' : '↓'
                }}</span>
              </th>
              <th v-if="allMode" @click="sortBy('RequesterName')">
                Requester
                <span class="sort-icon" v-if="sortKey === 'RequesterName'">{{
                  sortOrder === 'asc' ? '↑' : '↓'
                }}</span>
              </th>
              <th v-if="allMode" @click="sortBy('RequesterDepartment')">
                Department
                <span class="sort-icon" v-if="sortKey === 'RequesterDepartment'">{{
                  sortOrder === 'asc' ? '↑' : '↓'
                }}</span>
              </th>
              <th @click="sortBy('TotalAmount')">
                Total Amount
                <span class="sort-icon" v-if="sortKey === 'TotalAmount'">{{
                  sortOrder === 'asc' ? '↑' : '↓'
                }}</span>
              </th>
              <th @click="sortBy('ApproveStatus')">
                Approval Status
                <span class="sort-icon" v-if="sortKey === 'ApproveStatus'">{{
                  sortOrder === 'asc' ? '↑' : '↓'
                }}</span>
              </th>
              <th class="action-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="paginatedRows.length === 0">
              <td :colspan="allMode ? 8 : 6" class="no-data">No data available</td>
            </tr>
            <tr v-for="row in paginatedRows" :key="row.Id" @click="openDetail(row)">
              <td>{{ row.DocNo || '-' }}</td>
              <td>{{ row.ProjectTitle || '-' }}</td>
              <td>{{ row.DocType || '-' }}</td>
              <td v-if="allMode">{{ row.RequesterName || '-' }}</td>
              <td v-if="allMode">{{ row.RequesterDepartment || '-' }}</td>
              <td class="text-right-amount">{{ formatNumber(row.TotalAmount) }}</td>
              <td>{{ displayApproveStatus(row.ApproveStatus) }}</td>
              <td class="action-col">
                <button
                  v-if="canOpenReport(row)"
                  class="icon-btn report-btn"
                  type="button"
                  title="Open report"
                  aria-label="Open report"
                  @click.stop="openReport(row)"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M6 2.75h8.1L19.25 7.9V21A1.25 1.25 0 0 1 18 22.25H6A1.25 1.25 0 0 1 4.75 21V4A1.25 1.25 0 0 1 6 2.75zm7.5 1.75v4h4L13.5 4.5zM8 12h8v1.5H8V12zm0 3h8v1.5H8V15zm0 3h5v1.5H8V18z"
                    />
                  </svg>
                </button>
                <button
                  v-if="!allMode"
                  class="icon-btn edit-btn"
                  @click.stop="editDoc(row)"
                  :disabled="row.DocStatus !== 'Draft'"
                >
                  Edit
                </button>
                <button
                  v-if="!allMode"
                  class="icon-btn delete-btn"
                  @click.stop="deleteDoc(row)"
                  :disabled="row.DocStatus !== 'Draft'"
                >
                  Delete
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination">
        <div class="page-summary">
          Showing {{ rangeStart }}-{{ rangeEnd }} of {{ sortedRows.length }}
        </div>
        <div class="page-controls">
          <label
            >Total:
            <select v-model="pageSize">
              <option :value="5">5</option>
              <option :value="10">10</option>
              <option :value="20">20</option>
            </select>
          </label>
          <label
            >Go to page:
            <select v-model.number="currentPage">
              <option v-for="page in totalPages" :key="`jump-${page}`" :value="page">
                {{ page }}
              </option>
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
          <button class="page-nav-btn" @click="nextPage" :disabled="currentPage === totalPages">
            >
          </button>
          <button
            class="page-nav-btn"
            @click="goToPage(totalPages)"
            :disabled="currentPage === totalPages"
          >
            »
          </button>
        </div>
      </div>
    </section>
    <div v-if="showModal" class="modal-backdrop">
      <div class="modal-xl">
        <div class="modal-header">
          <div class="modal-title-row">
            <button
              v-if="modalStep === 'form' && !selectedId && !isDetailMode"
              class="back-step-btn"
              @click="modalStep = 'picker'"
              title="Back to document type selection"
            >
              ←
            </button>
            <h3 class="modal-title">
              {{
                modalStep === 'picker'
                  ? 'Select Document Type'
                  : isDetailMode
                  ? 'Approval Detail'
                  : selectedId
                  ? 'Edit Form'
                  : 'Add Form'
              }}
            </h3>
          </div>
          <button class="close-btn" @click="closeModal">Close</button>
        </div>

        <div v-if="modalStep === 'picker'" class="modal-body picker-body">
          <div v-if="!docTypes.length" class="picker-empty">Loading document types...</div>
          <div v-else class="picker-grid">
            <button
              v-for="docType in docTypes"
              :key="`picker-${docType.Id}`"
              class="picker-card"
              :class="{ 'picker-card-disabled': !isDocTypeEnabled(docType.DocType) }"
              :disabled="!isDocTypeEnabled(docType.DocType)"
              @click="selectDocType(docType)"
            >
              <span class="picker-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path :d="getDocTypeIcon(docType.DocType)" />
                </svg>
              </span>
              <span class="picker-name">{{ docType.DocType }}</span>
              <span class="picker-desc">{{ getDocTypeDescription(docType.DocType) }}</span>
            </button>
          </div>
        </div>

        <div v-else class="modal-body">
          <div v-if="!isDar && !isCompareForm && !isFreeForm" class="tab-bar">
            <button
              class="tab-btn"
              :class="{ active: activeTab === 'form' }"
              type="button"
              @click="activeTab = 'form'"
            >
              Form
            </button>
            <button
              class="tab-btn"
              :class="{ active: activeTab === 'costSheet' }"
              type="button"
              @click="onCostSheetTabClick"
            >
              Cost Sheet
            </button>
          </div>
          <fieldset :disabled="isDetailMode">
            <div v-show="activeTab === 'form' || isDar || isCompareForm || isFreeForm">
              <div class="doc-type">
                <div class="doc-type-label">Document Type:</div>
                <div class="doc-type-badge">
                  {{ docTypes.find((dt) => dt.Id === activeDocTypeId)?.DocType || '' }}
                </div>
              </div>

              <div v-if="!isDetailMode && !selectedId" class="template-picker">
                <label for="request-template">Template</label>
                <select
                  id="request-template"
                  v-model="selectedTemplateId"
                  :disabled="!form.docType || loadingTemplates"
                  @change="applySelectedTemplate"
                >
                  <option value="">
                    {{ loadingTemplates ? 'Loading templates...' : 'No template' }}
                  </option>
                  <option
                    v-for="template in availableTemplates"
                    :key="template.TemplateId"
                    :value="String(template.TemplateId)"
                  >
                    {{ template.TemplateName }}
                  </option>
                </select>
                <span
                  v-if="form.docType && !loadingTemplates && availableTemplates.length === 0"
                  class="template-hint"
                >
                  No active template for this document type.
                </span>
              </div>

              <div class="form-section">
                <div class="form-grid">
                  <template v-if="!isCompareForm">
                    <div class="form-row">
                      <label>Country <span class="req">*</span></label
                      ><input v-model="form.country" readonly />
                    </div>
                    <div class="form-row">
                      <label>Company <span class="req">*</span></label
                      ><input v-model="form.company" readonly />
                    </div>
                    <div class="form-row">
                      <label>Business Unit <span class="req">*</span></label
                      ><input v-model="form.businessUnit" readonly />
                    </div>
                    <div class="form-row">
                      <label>{{ isPettyCashSettlement ? 'Date period' : 'Date request' }} <span class="req">*</span></label
                      ><input v-model="form.dateRequest" readonly />
                    </div>
                    <div v-if="isAdvance" class="form-row">
                      <label>Need Date <span class="req">*</span></label>
                      <input v-if="isDetailMode" :value="form.advanceNeedDate" readonly />
                      <input v-else type="date" v-model="form.advanceNeedDate" />
                    </div>
                    <div class="form-row">
                      <label>Department <span class="req">*</span></label
                      ><input v-model="form.department" readonly />
                    </div>
                    <div v-if="isLar" class="form-row lease-period-row">
                      <label>Lease Period <span class="req">*</span></label>
                      <span v-if="isDetailMode" class="settl-ref-text">{{
                        form.leasePeriodValue
                          ? `${form.leasePeriodValue} ${form.leasePeriodUnit || ''}`.trim()
                          : '-'
                      }}</span>
                      <div v-else class="lease-period-inputs">
                        <input
                          v-model="form.leasePeriodValue"
                          type="text"
                          inputmode="numeric"
                          maxlength="4"
                          placeholder="e.g. 12"
                          @input="onLeasePeriodInput"
                        />
                        <select v-model="form.leasePeriodUnit">
                          <option value="" disabled>Select</option>
                          <option value="Month">Month</option>
                          <option value="Year">Year</option>
                        </select>
                      </div>
                    </div>
                    <div v-if="isCompareRefApplicable" class="form-row compare-ref-row">
                      <label
                        >Compare No.
                        <span v-if="isCompareRefRequired" class="req">*</span></label
                      >
                      <div class="compare-ref-block">
                        <template v-if="isDetailMode">
                          <!-- <a>, not <button>: the surrounding <fieldset disabled> would block a button's click -->
                          <div v-if="form.compareFormRefNo" class="copy-field">
                            <a
                              href="#"
                              role="button"
                              class="compare-ref-link"
                              title="View Compare Form"
                              @click.prevent="compareFormPopupDocNo = form.compareFormRefNo"
                            >
                              {{ form.compareFormRefNo }}
                            </a>
                            <CopyIconButton :text="form.compareFormRefNo" title="Copy Compare No." />
                          </div>
                          <span v-else class="settl-ref-text">-</span>
                        </template>
                        <template v-else>
                          <div class="copy-field">
                            <input
                              v-model.trim="form.compareFormRefNo"
                              placeholder="e.g. CP-202607-01"
                              @input="onCompareFormRefInput"
                              @blur="verifyCompareFormRef"
                            />
                            <CopyIconButton :text="form.compareFormRefNo" title="Copy Compare No." />
                          </div>
                          <span v-if="compareRefStatus === 'checking'" class="compare-ref-hint"
                            >Checking...</span
                          >
                          <span
                            v-else-if="compareRefStatus === 'valid'"
                            class="compare-ref-hint valid"
                          >
                            ✓
                            {{
                              compareRefInfo?.projectTitle || compareRefInfo?.category || 'Approved'
                            }}
                            <template v-if="compareRefInfo?.department"
                              >({{ compareRefInfo.department }})</template
                            >
                          </span>
                          <span
                            v-else-if="compareRefStatus === 'invalid'"
                            class="compare-ref-hint invalid"
                          >
                            ✗ {{ compareRefError }}
                          </span>
                        </template>
                      </div>
                    </div>
                  </template>
                  <div class="form-row">
                    <label>Document No.</label>
                    <div class="copy-field">
                      <input v-model="form.docNo" class="doc-no-input" readonly />
                      <CopyIconButton :text="form.docNo" title="Copy Document No." />
                    </div>
                  </div>
                  <template v-if="isDar">
                    <div class="form-row">
                      <label>Asset class <span class="req">*</span></label>
                      <input v-if="isDetailMode" :value="form.darAssetClass" readonly />
                      <select v-else v-model="form.darAssetClass" @change="onDarAssetClassChange">
                        <option value="">-- Select Asset class --</option>
                        <option v-for="ac in darAssetClasses" :key="ac.Id" :value="ac.AssetClass">
                          {{ ac.AssetClass }}
                        </option>
                      </select>
                    </div>
                    <div class="form-row">
                      <label>Estimated life (years) <span class="req">*</span></label>
                      <input
                        v-model.number="form.darEstimatedLife"
                        type="number"
                        min="0"
                        readonly
                        class="dar-computed no-spinner"
                      />
                    </div>
                  </template>
                </div>

                <div v-if="isAdvanceSettlement" class="settl-summary">
                  <div class="settl-summary-row">
                    <label>Ref.Advance No. <span class="req">*</span></label>
                    <span v-if="isDetailMode" class="settl-ref-text">{{
                      form.advSettRefNo || '-'
                    }}</span>
                    <select
                      v-else
                      v-model="form.advSettRefNo"
                      @change="onAdvSettRefChange"
                      class="settl-ref-select"
                    >
                      <option value="">-- Select Advance No. --</option>
                      <option v-for="adv in approvedAdvances" :key="adv.Id" :value="adv.DocNo">
                        {{ adv.DocNo }}{{ adv.ProjectTitle ? ' – ' + adv.ProjectTitle : '' }}
                      </option>
                    </select>
                  </div>
                  <div class="settl-summary-row">
                    <label class="settl-lbl-adv">ADVANCED <span class="req">*</span></label>
                    <input
                      :value="formatNumber(form.advSettAdvancedAmount)"
                      readonly
                      class="text-right-input settl-disabled"
                    />
                  </div>
                  <div class="settl-summary-row">
                    <label class="settl-lbl-exp">EXPENSES <span class="req">*</span></label>
                    <input
                      v-if="isDetailMode"
                      :value="formatNumber(form.advSettExpenses)"
                      readonly
                      class="text-right-input settl-disabled"
                    />
                    <input
                      v-else
                      v-model.number="form.advSettExpenses"
                      type="number"
                      step="0.01"
                      min="0"
                      class="text-right-input no-spinner"
                      :class="{ 'settl-disabled': !form.advSettRefNo }"
                      :disabled="!form.advSettRefNo"
                      @keydown="preventInvalidDecimalKey"
                    />
                  </div>
                  <div class="settl-summary-row">
                    <label class="settl-lbl-ret"
                      >Return/Add To Guardforce <span class="req">*</span></label
                    >
                    <input
                      :value="
                        formatNumber(Math.abs(settlReturn)) + (settlReturn < 0 ? ' (Add)' : '')
                      "
                      readonly
                      class="text-right-input settl-disabled"
                    />
                  </div>
                </div>

                <div v-if="isFreeForm" class="freeform-header-section">
                  <h4 class="freeform-section-title">Approval Information</h4>
                  <div class="form-row">
                    <label>Requester <span class="req">*</span></label>
                    <input :value="requesterDisplay" readonly />
                  </div>
                  <div class="form-row">
                    <label>Urgency <span class="req">*</span></label>
                    <div class="freeform-urgency-options">
                      <label class="freeform-radio">
                        <input
                          type="radio"
                          value="normal"
                          v-model="form.freeFormUrgency"
                          :disabled="isDetailMode"
                        />
                        Normal
                      </label>
                      <label class="freeform-radio">
                        <input
                          type="radio"
                          value="urgent"
                          v-model="form.freeFormUrgency"
                          :disabled="isDetailMode"
                        />
                        Urgent
                      </label>
                    </div>
                  </div>
                  <div class="form-row">
                    <label>Subject <span class="req">*</span></label>
                    <input
                      v-model="form.freeFormSubject"
                      :readonly="isDetailMode"
                      placeholder="Subject"
                    />
                  </div>
                  <div class="form-row freeform-cc-row">
                    <label>Approver <span class="req">*</span></label>
                    <div class="freeform-search-block">
                      <div
                        v-if="!isDetailMode && manualApprovers.length < 4"
                        class="freeform-combobox"
                      >
                        <input
                          v-model="approverSearchText"
                          type="text"
                          placeholder="Search name..."
                          autocomplete="off"
                          @focus="approverDropdownOpen = true"
                          @click="approverDropdownOpen = true"
                          @input="approverDropdownOpen = true"
                          @blur="onApproverBlur"
                        />
                        <ul
                          v-if="approverDropdownOpen && approverFilteredUsers.length"
                          class="freeform-search-results"
                        >
                          <li
                            v-for="u in approverFilteredUsers"
                            :key="u.user_id"
                            @mousedown.prevent="addManualApprover(u)"
                          >
                            {{ userDisplayName(u) }}
                            <span class="freeform-search-email">{{ u.email }}</span>
                          </li>
                        </ul>
                        <p
                          v-else-if="approverDropdownOpen && !approverFilteredUsers.length"
                          class="freeform-empty-hint freeform-search-results-empty"
                        >
                          No matches
                        </p>
                      </div>
                      <p v-if="!manualApprovers.length" class="freeform-empty-hint">
                        No approvers added yet
                      </p>
                      <div v-else class="freeform-picked-list">
                        <div
                          v-for="(a, idx) in manualApprovers"
                          :key="a.userId"
                          class="freeform-picked-chip"
                        >
                          <span class="freeform-picked-num">{{ idx + 1 }}.</span>
                          <span class="freeform-picked-info"
                            >{{ a.name }}
                            <span class="freeform-search-email">{{ a.email }}</span></span
                          >
                          <button
                            v-if="!isDetailMode"
                            type="button"
                            class="icon-btn delete-btn"
                            @click="removeManualApprover(idx)"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="form-row freeform-cc-row">
                    <label>CC.</label>
                    <div class="freeform-search-block">
                      <div v-if="!isDetailMode" class="freeform-combobox">
                        <input
                          v-model="ccSearchText"
                          type="text"
                          placeholder="Search name..."
                          autocomplete="off"
                          @focus="ccDropdownOpen = true"
                          @click="ccDropdownOpen = true"
                          @input="ccDropdownOpen = true"
                          @blur="onCcBlur"
                        />
                        <ul
                          v-if="ccDropdownOpen && ccFilteredUsers.length"
                          class="freeform-search-results"
                        >
                          <li
                            v-for="u in ccFilteredUsers"
                            :key="u.user_id"
                            @mousedown.prevent="addCcUser(u)"
                          >
                            {{ userDisplayName(u) }}
                            <span class="freeform-search-email">{{ u.email }}</span>
                          </li>
                        </ul>
                        <p
                          v-else-if="ccDropdownOpen && !ccFilteredUsers.length"
                          class="freeform-empty-hint freeform-search-results-empty"
                        >
                          No matches
                        </p>
                      </div>
                      <p v-if="!ccList.length" class="freeform-empty-hint">
                        No recipients added yet
                      </p>
                      <div v-else class="freeform-picked-list">
                        <div
                          v-for="(c, idx) in ccList"
                          :key="c.userId"
                          class="freeform-picked-chip"
                        >
                          <span class="freeform-picked-num">{{ idx + 1 }}.</span>
                          <span class="freeform-picked-info"
                            >{{ c.name }}
                            <span class="freeform-search-email">{{ c.email }}</span></span
                          >
                          <button
                            v-if="!isDetailMode"
                            type="button"
                            class="icon-btn delete-btn"
                            @click="removeCcUser(idx)"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  v-if="!isCompareForm && !isFreeForm && !isPettyCashSettlement"
                  class="textarea-block"
                >
                  <label>Project Title Description <span class="req">*</span></label>
                  <textarea v-model="form.projectTitle"></textarea>
                </div>

                <div v-if="isFreeForm" class="textarea-block">
                  <label>Details <span class="req">*</span></label>
                  <div class="freeform-editor-toolbar" v-if="!isDetailMode">
                    <button
                      type="button"
                      @click="freeFormDetailsEditor?.chain().focus().toggleBold().run()"
                      :class="{ active: freeFormDetailsEditor?.isActive('bold') }"
                    >
                      <strong>B</strong>
                    </button>
                    <button
                      type="button"
                      @click="freeFormDetailsEditor?.chain().focus().toggleItalic().run()"
                      :class="{ active: freeFormDetailsEditor?.isActive('italic') }"
                    >
                      <em>I</em>
                    </button>
                    <button
                      type="button"
                      @click="freeFormDetailsEditor?.chain().focus().toggleUnderline().run()"
                      :class="{ active: freeFormDetailsEditor?.isActive('underline') }"
                    >
                      <u>U</u>
                    </button>
                    <button
                      type="button"
                      @click="
                        freeFormDetailsEditor?.chain().focus().unsetAllMarks().clearNodes().run()
                      "
                      title="Remove bold/italic/underline formatting - does not delete text"
                    >
                      Clear Formatting
                    </button>
                  </div>
                  <EditorContent
                    :editor="freeFormDetailsEditor"
                    class="freeform-rich-editor-wrap"
                  />
                </div>

                <template v-if="!isCompareForm && !isFreeForm && !isPettyCashSettlement">
                  <div v-if="isPettyCash || isAdvanceSettlement" class="form-row spacing-top">
                    <label>Account Number <span class="req">*</span></label
                    ><input v-model="form.bankAccountNo" placeholder="Account No. / หมายเลขบัญชี" />
                  </div>
                  <div v-else class="form-row spacing-top">
                    <label>Vendor Name</label>
                    <input v-model="form.vendorName" placeholder="Vendor Name" />
                  </div>
                </template>
              </div>

              <!-- ── ADVANCE SETTLEMENT items ── -->
              <div v-if="isAdvanceSettlement" class="item-section">
                <!-- Settlement items table -->
                <table class="item-table settl-table">
                  <thead>
                    <tr>
                      <th style="width: 10%">DATE</th>
                      <th style="width: 45%">DESCRIPTION</th>
                      <th style="width: 13%" class="text-center">AMOUNT</th>
                      <th style="width: 12%" class="text-center">TAX</th>
                      <th style="width: 13%" class="text-center">TOTAL</th>
                      <th style="width: 5%" class="text-center">
                        <button
                          v-if="!isDetailMode"
                          class="btn-add"
                          @click.prevent="settlementItems.push(createSettlementItem())"
                          type="button"
                        >
                          +
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(item, index) in settlementItems" :key="index">
                      <td>
                        <input
                          v-if="!isDetailMode"
                          type="date"
                          v-model="item.date"
                          class="small-input"
                        />
                        <span v-else>{{ formatDateForUI(item.date) }}</span>
                      </td>
                      <td>
                        <input v-if="!isDetailMode" v-model="item.desc" />
                        <span v-else>{{ item.desc }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          type="number"
                          step="0.01"
                          v-model.number="item.amount"
                          class="text-right-input small-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          formatNumber(item.amount)
                        }}</span>
                      </td>
                      <td>
                        <select v-if="!isDetailMode" v-model="item.taxType" class="small-input">
                          <option value="NONE">Ex-VAT</option>
                          <option value="VAT">VAT</option>
                        </select>
                        <span v-else>{{ item.taxType === 'VAT' ? 'VAT' : 'Ex-VAT' }}</span>
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ formatNumber(settlItemTotal(item)) }}
                      </td>
                      <td class="text-center">
                        <button
                          v-if="!isDetailMode && settlementItems.length > 1"
                          class="btn-remove"
                          @click.prevent="settlementItems.splice(index, 1)"
                          type="button"
                        >
                          -
                        </button>
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colspan="4" class="text-end fw-bold">TOTAL AMOUNT:</td>
                      <td class="text-right-amount fw-bold">{{ formatNumber(settlExpenses) }}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <!-- ── DAR Cost/AD/NBV ── -->
              <div v-else-if="isDar" class="item-section">
                <table class="dar-cost-table">
                  <thead>
                    <tr>
                      <th rowspan="2" style="width: 8%"></th>
                      <th colspan="3" class="text-center dar-proj-desc-head">
                        Project Description
                      </th>
                      <th class="text-center dar-capital-head" style="width: 10%">
                        Capital<br />THB
                      </th>
                      <th class="text-center dar-lease-head" style="width: 10%">Lease<br />THB</th>
                      <th class="text-center dar-expense-head" style="width: 12%">
                        Expense<br />THB<br /><span class="dar-ref-only">(Reference only)</span>
                      </th>
                    </tr>
                    <tr>
                      <th class="text-center" style="width: 16%">Original Cost</th>
                      <th class="text-center" style="width: 16%">Revaluation</th>
                      <th class="text-center" style="width: 18%">Balance</th>
                      <th></th>
                      <th></th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    <!-- Cost row + Capital/Lease inputs -->
                    <tr>
                      <td class="dar-row-lbl">Cost :</td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          type="number"
                          step="0.01"
                          v-model.number="form.darCostOrig"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          form.darCostOrig ? formatNumber(form.darCostOrig) : '-'
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          type="number"
                          step="0.01"
                          v-model.number="form.darCostReval"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          form.darCostReval ? formatNumber(form.darCostReval) : '-'
                        }}</span>
                      </td>
                      <td>
                        <input
                          :value="darCostBal ? formatNumber(darCostBal) : '-'"
                          readonly
                          class="text-right-input dar-computed"
                        />
                      </td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          type="number"
                          step="0.01"
                          v-model.number="form.darCapital"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          form.darCapital ? formatNumber(form.darCapital) : '-'
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          type="number"
                          step="0.01"
                          v-model.number="form.darLease"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          form.darLease ? formatNumber(form.darLease) : '-'
                        }}</span>
                      </td>
                      <td class="text-right-amount">
                        {{ darExpense ? formatNumber(darExpense) : '-' }}
                      </td>
                    </tr>
                    <!-- AD row -->
                    <tr>
                      <td class="dar-row-lbl">AD :</td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          type="number"
                          step="0.01"
                          v-model.number="form.darAdOrig"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          form.darAdOrig ? formatNumber(form.darAdOrig) : '-'
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          type="number"
                          step="0.01"
                          v-model.number="form.darAdReval"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          form.darAdReval ? formatNumber(form.darAdReval) : '-'
                        }}</span>
                      </td>
                      <td>
                        <input
                          :value="darAdBal ? formatNumber(darAdBal) : '-'"
                          readonly
                          class="text-right-input dar-computed"
                        />
                      </td>
                      <td></td>
                      <td></td>
                      <td></td>
                    </tr>
                    <!-- NBV row -->
                    <tr class="dar-nbv-row">
                      <td class="dar-row-lbl fw-bold">NBV :</td>
                      <td>
                        <input
                          :value="darNbvOrig ? formatNumber(darNbvOrig) : '-'"
                          readonly
                          class="text-right-input dar-computed fw-bold"
                        />
                      </td>
                      <td>
                        <input
                          :value="darNbvReval ? formatNumber(darNbvReval) : '-'"
                          readonly
                          class="text-right-input dar-computed fw-bold"
                        />
                      </td>
                      <td>
                        <input
                          :value="darNbvBal ? formatNumber(darNbvBal) : '-'"
                          readonly
                          class="text-right-input dar-computed fw-bold"
                        />
                      </td>
                      <td></td>
                      <td></td>
                      <td></td>
                    </tr>
                    <!-- Totals row -->
                    <tr class="dar-totals-row">
                      <td colspan="3"></td>
                      <td class="fw-bold">Totals:</td>
                      <td class="text-right-amount fw-bold">
                        {{ form.darCapital ? formatNumber(form.darCapital) : '-' }}
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ form.darLease ? formatNumber(form.darLease) : '-' }}
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ darExpense ? formatNumber(darExpense) : '-' }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- ── Compare Form (Price Comparison) ── -->
              <div v-else-if="isCompareForm" class="item-section compare-form-section">
                <div class="cs-table-wrap">
                  <div class="cs-company">
                    Guardforce Cash Solutions Security (Thailand) Company Limited
                  </div>
                  <div class="cs-heading">Price Comparison Form</div>

                  <div class="form-grid">
                    <div class="form-row">
                      <label>Category</label>
                      <input v-if="isDetailMode" :value="form.compareCategory" readonly />
                      <input v-else v-model="form.compareCategory" />
                    </div>
                    <div class="form-row">
                      <label>Currency</label>
                      <input v-if="isDetailMode" :value="form.compareCurrency" readonly />
                      <input v-else v-model="form.compareCurrency" />
                    </div>
                  </div>

                  <table class="item-table compare-table">
                    <thead>
                      <tr>
                        <th rowspan="2" style="width: 3%">No</th>
                        <th rowspan="2" style="width: 6%">Item Code</th>
                        <th rowspan="2" style="width: 21%">Description</th>
                        <th rowspan="2" style="width: 6%">Unit</th>
                        <th rowspan="2" style="width: 5%">Qty</th>
                        <th rowspan="2" style="width: 6%">Current Price</th>
                        <th
                          v-for="(vendor, vIndex) in compareVendors"
                          :key="`vh-${vIndex}`"
                          colspan="2"
                          class="text-center compare-vendor-head"
                        >
                          <input
                            v-if="!isDetailMode"
                            v-model="vendor.vendorName"
                            class="compare-vendor-input"
                            placeholder="Vendor name"
                          />
                          <span v-else>{{ vendor.vendorName || `Vendor ${vIndex + 1}` }}</span>
                          <button
                            v-if="!isDetailMode"
                            class="btn-remove compare-vendor-remove"
                            type="button"
                            :disabled="compareVendors.length <= 1"
                            @click="removeCompareVendor(vIndex)"
                          >
                            -
                          </button>
                        </th>
                        <th v-if="!isDetailMode" rowspan="2" style="width: 4%" class="text-center">
                          <button
                            class="btn-add"
                            type="button"
                            :disabled="compareVendors.length >= 3"
                            @click="addCompareVendor"
                          >
                            +V
                          </button>
                        </th>
                        <th rowspan="2" style="width: 6%">Price Variance %</th>
                        <th v-if="!isDetailMode" rowspan="2" style="width: 3%" class="text-center">
                          <button class="btn-add" type="button" @click="addCompareItem">+</button>
                        </th>
                      </tr>
                      <tr>
                        <template
                          v-for="(vendor, vIndex) in compareVendors"
                          :key="`vsub-${vIndex}`"
                        >
                          <th class="text-center">Price/Unit</th>
                          <th class="text-center">Total</th>
                        </template>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(item, index) in compareItems" :key="index">
                        <td class="text-center">{{ index + 1 }}</td>
                        <td>
                          <input v-if="!isDetailMode" v-model="item.itemCode" class="small-input" />
                          <span v-else>{{ item.itemCode || '-' }}</span>
                        </td>
                        <td>
                          <input v-if="!isDetailMode" v-model="item.description" />
                          <span v-else>{{ item.description || '-' }}</span>
                        </td>
                        <td>
                          <input v-if="!isDetailMode" v-model="item.unit" class="small-input" />
                          <span v-else>{{ item.unit || '-' }}</span>
                        </td>
                        <td>
                          <input
                            v-if="!isDetailMode"
                            type="number"
                            step="0.01"
                            v-model.number="item.quantity"
                            class="text-right-input small-input qty-input no-spinner"
                            @keydown="preventInvalidDecimalKey"
                            @input="compareVendors.forEach((v, vi) => syncCompareTotal(item, vi))"
                          />
                          <span v-else class="text-right-amount">{{
                            item.quantity ? formatNumber(item.quantity) : '-'
                          }}</span>
                        </td>
                        <td>
                          <input
                            v-if="!isDetailMode"
                            type="number"
                            step="0.01"
                            v-model.number="item.currentPrice"
                            class="text-right-input small-input no-spinner"
                            @keydown="preventInvalidDecimalKey"
                          />
                          <span v-else class="text-right-amount">{{
                            item.currentPrice ? formatNumber(item.currentPrice) : '-'
                          }}</span>
                        </td>
                        <template v-for="(vendor, vIndex) in compareVendors" :key="`vp-${vIndex}`">
                          <td>
                            <input
                              v-if="!isDetailMode"
                              type="number"
                              step="0.01"
                              v-model.number="item.prices[vIndex].price"
                              class="text-right-input small-input no-spinner"
                              @keydown="preventInvalidDecimalKey"
                              @input="syncCompareTotal(item, vIndex)"
                            />
                            <span v-else class="text-right-amount">{{
                              item.prices[vIndex]?.price
                                ? formatNumber(item.prices[vIndex].price)
                                : '-'
                            }}</span>
                          </td>
                          <td class="text-right-amount">
                            {{
                              item.prices[vIndex]?.total
                                ? formatNumber(item.prices[vIndex].total)
                                : '-'
                            }}
                          </td>
                        </template>
                        <td v-if="!isDetailMode"></td>
                        <td>
                          <input
                            v-if="!isDetailMode"
                            type="number"
                            step="0.01"
                            v-model.number="item.priceVariancePercent"
                            class="text-right-input small-input no-spinner"
                            @keydown="preventInvalidDecimalKey"
                          />
                          <span v-else class="text-right-amount">{{
                            item.priceVariancePercent != null
                              ? formatNumber(item.priceVariancePercent)
                              : '-'
                          }}</span>
                        </td>
                        <td v-if="!isDetailMode" class="text-center">
                          <button
                            class="btn-remove"
                            type="button"
                            @click="removeCompareItem(index)"
                            :disabled="compareItems.length <= 1"
                          >
                            -
                          </button>
                        </td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr class="cs-total-row">
                        <td colspan="6" class="text-end fw-bold">Total</td>
                        <template v-for="(vendor, vIndex) in compareVendors" :key="`vt-${vIndex}`">
                          <td></td>
                          <td class="text-right-amount fw-bold">
                            {{ formatNumber(compareVendorTotal(vIndex)) }}
                          </td>
                        </template>
                        <td v-if="!isDetailMode"></td>
                        <td></td>
                        <td v-if="!isDetailMode"></td>
                      </tr>
                      <tr class="cs-total-row">
                        <td colspan="6" class="text-end fw-bold">
                          VAT ({{ formatNumber(compareVendorVatRate) }}%)
                        </td>
                        <template
                          v-for="(vendor, vIndex) in compareVendors"
                          :key="`vvat-${vIndex}`"
                        >
                          <td></td>
                          <td class="text-right-amount fw-bold">
                            {{ formatNumber(compareVendorVat(vIndex)) }}
                          </td>
                        </template>
                        <td v-if="!isDetailMode"></td>
                        <td></td>
                        <td v-if="!isDetailMode"></td>
                      </tr>
                      <tr class="cs-total-row">
                        <td colspan="6" class="text-end fw-bold">Grand Total</td>
                        <template v-for="(vendor, vIndex) in compareVendors" :key="`vgt-${vIndex}`">
                          <td></td>
                          <td class="text-right-amount fw-bold">
                            {{ formatNumber(compareVendorGrandTotal(vIndex)) }}
                          </td>
                        </template>
                        <td v-if="!isDetailMode"></td>
                        <td></td>
                        <td v-if="!isDetailMode"></td>
                      </tr>
                    </tfoot>
                  </table>

                  <div class="textarea-block">
                    <label
                      >Procurement Comment ความเห็นของแผนกจัดซื้อ <span class="req">*</span></label
                    >
                    <textarea
                      v-if="!isDetailMode"
                      v-model="form.compareProcurementComment"
                    ></textarea>
                    <div v-else class="readonly-text">
                      {{ form.compareProcurementComment || '-' }}
                    </div>
                  </div>

                  <table class="item-table compare-terms-table">
                    <thead>
                      <tr>
                        <th style="width: 18%">Terms</th>
                        <th
                          v-for="(vendor, vIndex) in compareVendors"
                          :key="`term-h-${vIndex}`"
                          class="text-center"
                        >
                          {{ vendor.vendorName || `Vendor ${vIndex + 1}` }}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td class="fw-bold">Payment Term</td>
                        <td v-for="(vendor, vIndex) in compareVendors" :key="`pt-${vIndex}`">
                          <input
                            v-if="!isDetailMode"
                            v-model="vendor.paymentTerm"
                            class="small-input"
                          />
                          <span v-else>{{ vendor.paymentTerm || '-' }}</span>
                        </td>
                      </tr>
                      <tr>
                        <td class="fw-bold">Warranty</td>
                        <td v-for="(vendor, vIndex) in compareVendors" :key="`wr-${vIndex}`">
                          <input
                            v-if="!isDetailMode"
                            v-model="vendor.warranty"
                            class="small-input"
                          />
                          <span v-else>{{ vendor.warranty || '-' }}</span>
                        </td>
                      </tr>
                      <tr>
                        <td class="fw-bold">Delivery Lead Time</td>
                        <td v-for="(vendor, vIndex) in compareVendors" :key="`dl-${vIndex}`">
                          <input
                            v-if="!isDetailMode"
                            v-model="vendor.deliveryLeadTime"
                            class="small-input"
                          />
                          <span v-else>{{ vendor.deliveryLeadTime || '-' }}</span>
                        </td>
                      </tr>
                      <tr>
                        <td class="fw-bold">Price Validity</td>
                        <td v-for="(vendor, vIndex) in compareVendors" :key="`pv-${vIndex}`">
                          <input
                            v-if="!isDetailMode"
                            v-model="vendor.priceValidity"
                            class="small-input"
                          />
                          <span v-else>{{ vendor.priceValidity || '-' }}</span>
                        </td>
                      </tr>
                      <tr>
                        <td class="fw-bold">Remark</td>
                        <td v-for="(vendor, vIndex) in compareVendors" :key="`rk-${vIndex}`">
                          <input v-if="!isDetailMode" v-model="vendor.remark" class="small-input" />
                          <span v-else>{{ vendor.remark || '-' }}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <!-- ── Petty Cash Settlement expense table ── -->
              <div v-else-if="isPettyCashSettlement" class="item-section">
                <table class="item-table pcs-table">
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
                      <th v-if="!isDetailMode" style="width: 5%" class="text-center">
                        <button
                          class="btn-add"
                          @click.prevent="addPettyCashSettlementCustomRow"
                          type="button"
                        >
                          +
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, index) in pettyCashSettlementItems" :key="index">
                      <td class="text-center">{{ index + 1 }}</td>
                      <td>
                        <template v-if="row.categoryId">
                          <div class="pcs-fixed-label">{{ row.categoryLabelTh }}</div>
                          <div class="pcs-fixed-label-en">{{ row.categoryLabelEn }}</div>
                        </template>
                        <input
                          v-else-if="!isDetailMode"
                          v-model="row.customLabel"
                          placeholder="อื่น ๆ ( กรุณาระบุรายละเอียด )"
                        />
                        <span v-else>{{ row.customLabel || '-' }}</span>
                      </td>
                      <td>
                        <span v-if="row.categoryId">{{ row.acCode || '-' }}</span>
                        <input
                          v-else-if="!isDetailMode"
                          v-model="row.customACCode"
                          class="small-input"
                        />
                        <span v-else>{{ row.customACCode || '-' }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          :value="row.amountBeforeVatText"
                          inputmode="decimal"
                          pattern="[0-9,]*\.?[0-9]*"
                          class="text-right-input small-input"
                          @keydown="preventInvalidPriceKey"
                          @input="handlePcsAmountInput($event, row, 'amountBeforeVat')"
                          @blur="formatPcsAmount(row, 'amountBeforeVat')"
                        />
                        <span v-else class="text-right-amount">{{
                          formatNumber(row.amountBeforeVat)
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          :value="row.vatAmountText"
                          inputmode="decimal"
                          pattern="[0-9,]*\.?[0-9]*"
                          class="text-right-input small-input"
                          @keydown="preventInvalidPriceKey"
                          @input="handlePcsAmountInput($event, row, 'vatAmount')"
                          @blur="formatPcsAmount(row, 'vatAmount')"
                        />
                        <span v-else class="text-right-amount">{{
                          formatNumber(row.vatAmount)
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          :value="row.whtAmountText"
                          inputmode="decimal"
                          pattern="[0-9,]*\.?[0-9]*"
                          class="text-right-input small-input"
                          @keydown="preventInvalidPriceKey"
                          @input="handlePcsAmountInput($event, row, 'whtAmount')"
                          @blur="formatPcsAmount(row, 'whtAmount')"
                        />
                        <span v-else class="text-right-amount">{{
                          formatNumber(row.whtAmount)
                        }}</span>
                      </td>
                      <td class="text-right-amount fw-bold">{{ formatNumber(pcsRowNet(row)) }}</td>
                      <td class="pcs-budget-cell"></td>
                      <td v-if="!isDetailMode" class="text-center pcs-row-actions">
                        <template v-if="!row.categoryId">
                          <button
                            class="btn-remove"
                            @click.prevent="removePettyCashSettlementCustomRow(index)"
                            type="button"
                          >
                            -
                          </button>
                          <button
                            class="btn-add"
                            @click.prevent="addPettyCashSettlementCustomRow"
                            type="button"
                          >
                            +
                          </button>
                        </template>
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colspan="3" class="text-end fw-bold">รวม / Total:</td>
                      <td class="text-right-amount fw-bold">
                        {{ formatNumber(pettyCashSettlementTotals.amountBeforeVat) }}
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ formatNumber(pettyCashSettlementTotals.vatAmount) }}
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ formatNumber(pettyCashSettlementTotals.whtAmount) }}
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ formatNumber(pettyCashSettlementTotals.netAmount) }}
                      </td>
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
              </div>

              <!-- ── Standard items ── -->
              <div v-else class="item-section">
                <table class="item-table">
                  <thead>
                    <tr>
                      <th style="width: 5%">No</th>
                      <th :style="{ width: isFreeForm ? '29%' : '50%' }">
                        {{ isFreeForm ? 'Description' : 'Project Description' }}
                        <span v-if="!isFreeForm" class="req">*</span>
                      </th>
                      <th style="width: 8%">Qty <span v-if="!isFreeForm" class="req">*</span></th>
                      <th style="width: 12%">
                        Price <span v-if="!isFreeForm" class="req">*</span>
                      </th>
                      <th v-if="isFreeForm" style="width: 8%">Unit</th>
                      <th v-if="isFreeForm" style="width: 13%">Remark</th>
                      <th v-if="!isPettyCash" style="width: 10%">Tax</th>
                      <th :style="{ width: isFreeForm ? '10%' : '15%' }">Amount</th>
                      <th style="width: 5%" class="text-center">
                        <button class="btn-add" @click.prevent="addItem" type="button">+</button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(item, index) in items" :key="index">
                      <td class="text-center">{{ index + 1 }}</td>
                      <td><input v-model="item.desc" /></td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          v-model.number="item.qty"
                          class="text-right-input small-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                      </td>
                      <td>
                        <input
                          :value="item.priceText"
                          inputmode="decimal"
                          pattern="[0-9,]*\.?[0-9]*"
                          class="text-right-input small-input"
                          @keydown="preventInvalidPriceKey"
                          @input="handlePriceInput($event, item)"
                          @blur="formatPrice(item)"
                        />
                      </td>
                      <td v-if="isFreeForm"><input v-model="item.unit" /></td>
                      <td v-if="isFreeForm"><input v-model="item.remark" /></td>
                      <td v-if="!isPettyCash">
                        <select v-model="item.taxType" class="small-input">
                          <option value="NONE">Ex-VAT</option>
                          <option value="VAT">VAT</option>
                        </select>
                      </td>
                      <td class="text-right-amount">{{ formatNumber(item.qty * item.price) }}</td>
                      <td class="text-center">
                        <button class="btn-remove" @click.prevent="removeItem(index)" type="button">
                          -
                        </button>
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <td :colspan="isFreeForm ? 7 : isPettyCash ? 4 : 5" class="text-end fw-bold">
                        Subtotal:
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ formatNumber(vatSummary.subTotalAmount) }}
                      </td>
                      <td></td>
                    </tr>
                    <tr v-if="!isPettyCash">
                      <td :colspan="isFreeForm ? 7 : 5" class="text-end fw-bold">
                        VAT ({{ formatNumber(vatSummary.vatRate) }}%):
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ formatNumber(vatSummary.vatAmount) }}
                      </td>
                      <td></td>
                    </tr>
                    <tr>
                      <td :colspan="isFreeForm ? 7 : isPettyCash ? 4 : 5" class="text-end fw-bold">
                        Total Amount:
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ formatNumber(vatSummary.totalAmount) }}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <template v-if="!isFreeForm && !isAdvanceSettlement">
                <div v-if="isDetailMode && attachmentRows.length" class="attach-section">
                  <div class="attach-label">Attach File</div>
                  <div class="attach-card readonly" v-for="file in attachmentRows" :key="file.name">
                    <div class="file-display">
                      <a
                        :href="`${API_BASE}/uploads/${file.name}`"
                        target="_blank"
                        class="file-name"
                        :title="file.name"
                        >{{ file.displayName }}</a
                      >
                    </div>
                  </div>
                </div>

                <div v-else class="attach-section">
                  <div class="attach-label">
                    Attach File
                    <span v-if="isPettyCashSettlement" class="attach-hint"
                      >(max 10 MB combined for all files)</span
                    >
                  </div>
                  <div class="attach-card" v-for="(attachment, index) in attachments" :key="index">
                    <input
                      type="file"
                      :ref="(el) => (fileInputs[index] = el)"
                      class="hidden-input"
                      @change="handleFileChange($event, index)"
                    />
                    <button class="btn-upload" @click="triggerFile(index)" type="button">
                      Choose File
                    </button>
                    <div class="file-display">
                      <a
                        v-if="attachment.name"
                        :href="`${API_BASE}/uploads/${attachment.name}`"
                        target="_blank"
                        class="file-name"
                        :title="attachment.name"
                        >{{ displayAttachmentName(attachment.name) }}</a
                      >
                      <span v-else class="file-placeholder">No file selected</span>
                    </div>
                    <button
                      v-if="attachment.name"
                      class="btn-clear"
                      @click="clearFile(index)"
                      type="button"
                    >
                      x
                    </button>
                  </div>
                </div>
              </template>

              <template v-if="isFreeForm">
                <div v-if="isDetailMode && attachmentRows.length" class="attach-section">
                  <div class="attach-label">Attach File</div>
                  <div class="attach-card readonly" v-for="file in attachmentRows" :key="file.name">
                    <div class="file-display">
                      <a
                        :href="`${API_BASE}/uploads/${file.name}`"
                        target="_blank"
                        class="file-name"
                        :title="file.name"
                        >{{ file.displayName }}</a
                      >
                    </div>
                  </div>
                </div>

                <div v-else class="attach-section">
                  <div class="attach-label">
                    Attach File
                    <span class="attach-hint">(Max total 10 MB)</span>
                  </div>
                  <div class="attach-card" v-for="(attachment, index) in attachments" :key="index">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.xls,.xlsx,.doc,.docx,.ppt,.pptx"
                      :ref="(el) => (fileInputs[index] = el)"
                      class="hidden-input"
                      @change="handleFileChange($event, index)"
                    />
                    <button class="btn-upload" @click="triggerFile(index)" type="button">
                      Choose File
                    </button>
                    <div class="file-display">
                      <a
                        v-if="attachment.name"
                        :href="`${API_BASE}/uploads/${attachment.name}`"
                        target="_blank"
                        class="file-name"
                        :title="attachment.name"
                        >{{ displayAttachmentName(attachment.name) }}</a
                      >
                      <span v-else class="file-placeholder">No file selected</span>
                    </div>
                    <button
                      v-if="attachment.name"
                      class="btn-clear"
                      @click="clearFile(index)"
                      type="button"
                    >
                      x
                    </button>
                  </div>
                </div>
              </template>

              <div v-if="isDetailMode && detailData?.Actions?.length" class="history-section">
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
                    <tr v-for="action in detailData.Actions" :key="action.action_id">
                      <td>{{ formatDateTime(action.action_at) }}</td>
                      <td>{{ action.ActorName || action.ActorUsername || '-' }}</td>
                      <td>{{ normalizeApprovalStatus(action.action) }}</td>
                      <td>{{ action.remark || '-' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div v-if="isDetailMode && detailFlowSteps.length" class="flow-section">
                <div class="flow-inner">
                  <div class="flow-track" :style="flowTrackStyle(detailFlowSteps)"></div>
                  <div class="flow-grid">
                    <div
                      v-for="step in detailFlowSteps"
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
            <!-- /form tab -->

            <!-- ── Cost Sheet Tab ───────────────────────────────── -->
            <div
              v-show="activeTab === 'costSheet' && !isDar && !isFreeForm"
              class="cost-sheet-section"
            >
              <div class="cs-table-wrap">
                <div class="cs-company">
                  Guardforce Cash Solutions Security (Thailand) Company Limited
                </div>
                <div class="cs-heading">Cost Sheet</div>
                <table class="cs-table">
                  <thead>
                    <tr>
                      <th style="width: 36px" class="text-center">No</th>
                      <th>Service Type</th>
                      <th style="width: 110px" class="text-center">Cost Center</th>
                      <th style="width: 155px" class="text-right">Amount (THB)</th>
                      <th style="width: 190px">Location (Please circle)</th>
                      <th v-if="!isDetailMode" style="width: 36px" class="text-center">
                        <button class="btn-add" type="button" @click="addCostSheetRow">+</button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="!costSheetRows.length">
                      <td :colspan="isDetailMode ? 5 : 6" class="no-data">
                        {{ isDetailMode ? 'No cost sheet data.' : 'Click + to add a row.' }}
                      </td>
                    </tr>
                    <tr v-for="(row, index) in costSheetRows" :key="index">
                      <td class="text-center cs-no-cell">{{ index + 1 }}</td>
                      <td>
                        <select v-if="!isDetailMode" v-model="row.costCenterId" class="cs-select">
                          <option value="">-- Select --</option>
                          <option v-for="cc in costSheetCostCenters" :key="cc.Id" :value="cc.Id">
                            {{ cc.ServiceType }} [{{ cc.CostCenter }}]
                          </option>
                        </select>
                        <span v-else>{{ getCostCenterServiceType(row.costCenterId) || '-' }}</span>
                      </td>
                      <td class="text-center cs-cc-cell">
                        {{ getCostCenterNumber(row.costCenterId) || '-' }}
                      </td>
                      <td>
                        <input
                          v-if="!isDetailMode"
                          type="number"
                          step="0.01"
                          min="0"
                          v-model.number="row.amount"
                          class="text-right-input cs-amount-input no-spinner"
                          placeholder="0.00"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">
                          {{ row.amount > 0 ? formatNumber(row.amount) : '-' }}
                        </span>
                      </td>
                      <td>
                        <select v-if="!isDetailMode" v-model="row.locationId" class="cs-select">
                          <option value="">-- Select --</option>
                          <option v-for="loc in costSheetLocations" :key="loc.Id" :value="loc.Id">
                            {{ loc.LocationCode }} - {{ loc.LocationName }}
                          </option>
                        </select>
                        <span v-else>{{ getLocationDisplay(row.locationId) || '-' }}</span>
                      </td>
                      <td v-if="!isDetailMode" class="text-center">
                        <button
                          class="btn-remove"
                          type="button"
                          @click="costSheetRows.splice(index, 1)"
                          :disabled="costSheetRows.length <= 1"
                        >
                          -
                        </button>
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr class="cs-total-row">
                      <td :colspan="isDetailMode ? 3 : 4" class="text-end fw-bold">
                        Total Expenses
                      </td>
                      <td class="text-right-amount fw-bold">{{ formatNumber(costSheetTotal) }}</td>
                      <td :colspan="isDetailMode ? 1 : 2"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <!-- /cost-sheet tab -->
          </fieldset>
        </div>

        <div class="modal-footer" v-if="!isDetailMode && modalStep === 'form'">
          <button class="btn green" @click="submitForm('submit')" :disabled="submitting">
            Save & Submit
          </button>
          <button class="btn orange" @click="submitForm('draft')" :disabled="submitting">
            Save Draft
          </button>
          <button class="btn red" @click="closeModal" :disabled="submitting">Cancel</button>
        </div>
      </div>
    </div>
    <ApprovalReportModal
      v-if="selectedReportId"
      :approval-id="selectedReportId"
      @close="closeReport"
    />
    <CompareFormPopup
      v-if="compareFormPopupDocNo"
      :key="compareFormPopupDocNo"
      :doc-no="compareFormPopupDocNo"
      @close="compareFormPopupDocNo = ''"
    />
  </MainLayout>
</template>
<script setup>
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
import { fetchJson } from '@/services/api'
import { notifyError, notifySuccess, notifyWarning, runConfirmedAction } from '@/services/notify'
import { useAuthStore } from '@/stores/auth'
import {
  normalizeApprovalStatus,
  normalizeOptionalApprovalStatus,
  normalizeWorkflowStepName,
  workflowStatusSymbol,
  groupWorkflowSteps,
} from '@/utils/workflowText'
import { formatDateForUI, formatDateTime, toDateInputValue } from '@/utils/dateUtils'
import {
  attachmentRowsFromRecord,
  displayAttachmentName,
  editableAttachmentsFromRecord,
  emptyEditableAttachments,
} from '@/utils/fileUtils'
import { DEFAULT_VAT_RATE, calculateVatSummary } from '@/utils/financialUtils'
import { resolveTemplateKey, sortDocTypesForDisplay } from '@/utils/reportTemplate'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import DOMPurify from 'dompurify'

// Which document types can be picked in "Select Document Type", configured via
// VITE_ENABLED_DOC_TYPES (comma-separated doc-type keys, see .env).
const enabledDocTypeKeys = new Set(
  String(import.meta.env.VITE_ENABLED_DOC_TYPES || 'freeform,lar')
    .split(',')
    .map((key) => key.trim().toLowerCase())
    .filter(Boolean)
)

const router = useRouter()
const route = useRoute()

// All List (Admin / Secretary Director): same page, read only, every document in the company.
const props = defineProps({
  allMode: { type: Boolean, default: false },
})
const authStore = useAuthStore()
const API_BASE = import.meta.env.VITE_API_APP_URL
import CopyIconButton from '@/components/CopyIconButton.vue'
const CompareFormPopup = defineAsyncComponent(() => import('@/components/CompareFormPopup.vue'))
const compareFormPopupDocNo = ref('')
const ApprovalReportModal = defineAsyncComponent(() =>
  import('@/components/ApprovalReportModal.vue')
)

const rows = ref([])
const availableStatuses = ref([])
const showModal = ref(false)
const isDetailMode = ref(false)
const selectedId = ref(null)
const detailData = ref(null)
const lockedDocType = ref(null)
const searchText = ref('')
const searchKeyword = ref('')
const statusFilter = ref('')
const docTypeFilter = ref('')
const submitting = ref(false)
const requestKey = ref('')
const vatRate = ref(DEFAULT_VAT_RATE)
const selectedReportId = ref(null)

const attachments = ref(emptyEditableAttachments())
const fileInputs = []
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024

// ── Free Form ──────────────────────────────────────────────────────────────
const ccList = ref([])
const allUsers = ref([])
const ccSearchText = ref('')
const ccDropdownOpen = ref(false)

const manualApprovers = ref([])
const approverSearchText = ref('')
const approverDropdownOpen = ref(false)

const userDisplayName = (u) =>
  `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username || u.email

const loadAllUsers = async () => {
  if (allUsers.value.length) return
  try {
    allUsers.value = await fetchJson(`${API_BASE}/api/users`)
  } catch (err) {
    console.error('Failed to load user list', err)
    allUsers.value = []
  }
}

const ccFilteredUsers = computed(() => {
  const q = ccSearchText.value.trim().toLowerCase()
  const available = allUsers.value.filter((u) => !ccList.value.some((c) => c.userId === u.user_id))
  if (!q) return available
  return available.filter(
    (u) => userDisplayName(u).toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
  )
})

const addCcUser = (u) => {
  if (ccList.value.some((c) => c.userId === u.user_id)) return
  ccList.value.push({ userId: u.user_id, name: userDisplayName(u), email: u.email || '' })
  ccSearchText.value = ''
  ccDropdownOpen.value = false
}
const removeCcUser = (index) => ccList.value.splice(index, 1)

const onCcBlur = () => {
  setTimeout(() => {
    ccDropdownOpen.value = false
  }, 150)
}

const approverFilteredUsers = computed(() => {
  const q = approverSearchText.value.trim().toLowerCase()
  const available = allUsers.value.filter(
    (u) => !manualApprovers.value.some((a) => a.userId === u.user_id)
  )
  if (!q) return available
  return available.filter(
    (u) => userDisplayName(u).toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
  )
})

const addManualApprover = (u) => {
  if (manualApprovers.value.length >= 4) {
    notifyWarning('You can add up to 4 approvers')
    return
  }
  if (manualApprovers.value.some((a) => a.userId === u.user_id)) return
  manualApprovers.value.push({ userId: u.user_id, name: userDisplayName(u), email: u.email || '' })
  approverSearchText.value = ''
  approverDropdownOpen.value = false
}
const removeManualApprover = (index) => manualApprovers.value.splice(index, 1)

const onApproverBlur = () => {
  setTimeout(() => {
    approverDropdownOpen.value = false
  }, 150)
}

const freeFormDetailsEditor = useEditor({
  extensions: [StarterKit, Underline],
  content: '',
  editorProps: {
    attributes: { class: 'freeform-rich-editor' },
  },
})

const requesterDisplay = computed(() => {
  if (detailData.value) {
    const d = detailData.value
    const name = d.RequesterName || d.RequesterUsername || ''
    const parts = [name, d.RequesterEmail, d.RequesterDepartment, d.RequesterDivision].filter(
      Boolean
    )
    return [...new Set(parts)].join(' / ')
  }
  const user = authStore.user
  if (!user) return ''
  const name = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username
  const parts = [name, user.email, user.department, user.division_name].filter(Boolean)
  return [...new Set(parts)].join(' / ')
})

const resetFreeFormState = () => {
  ccList.value = []
  ccSearchText.value = ''
  ccDropdownOpen.value = false
  manualApprovers.value = []
  approverSearchText.value = ''
  approverDropdownOpen.value = false
  freeFormDetailsEditor.value?.commands.setContent('')
}

const loadFreeFormData = async (approvalId) => {
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/free-form-data`)
    ccList.value = (data.ccList || []).map((c) => ({
      userId: c.UserId,
      name: c.Name,
      email: c.Email,
    }))
    manualApprovers.value = (data.approvers || []).map((a) => ({
      userId: a.UserId,
      name: a.Name,
      email: a.Email,
    }))
  } catch {
    ccList.value = []
    manualApprovers.value = []
  }
}

const saveFreeFormData = async (approvalId) => {
  await fetchJson(`${API_BASE}/api/approvals/${approvalId}/free-form-data`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ccList: ccList.value }),
  })
}

const sortKey = ref('')
const sortOrder = ref('asc')
const currentPage = ref(1)
const pageSize = ref(5)

const docTypes = ref([])
const canCreate = computed(() => authStore.hasRole('Requester'))
const templates = ref([])
const loadingTemplates = ref(false)
const selectedTemplateId = ref('')
const modalStep = ref('picker')
const activeTab = ref('form')
const costSheetLocations = ref([])
const costSheetCostCenters = ref([])
const costSheetMasterLoaded = ref(false)
const costSheetRows = ref([])

const pickerIconPaths = {
  advance:
    'M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z',
  pettycash:
    'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z',
  pettycashsettlement:
    'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z',
  noncap:
    'M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96C5 16.1 6.9 18 9 18h12v-2H9.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63H19c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0023.47 5H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2S15.9 22 17 22s2-.9 2-2-.9-2-2-2z',
  car: 'M17 11V3H7v4H3v14h8v-4h2v4h8V11h-4zm-8 6H7v-2h2v2zm0-4H7v-2h2v2zm0-4H7V7h2v2zm4 4h-2v-2h2v2zm0-4h-2V7h2v2zm4 4h-2v-2h2v2zm0-4h-2v-2h2v2z',
  dar: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  lar: 'M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z',
  compareform:
    'M9 3v18l-6-3.35V6.35L9 3zm1 0l11 3v12l-11 3V3zm7.5 4.5l-3.5 3.5 3.5 3.5 1.5-1.5-2-2 2-2-1.5-1.5z',
  freeform:
    'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.89 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 12h8v1.5H8zm0 3h8v1.5H8zm0-6h5v1.5H8z',
  default:
    'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.89 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 15h8v2H8zm0-4h8v2H8zm0-4h5v2H8z',
}

const pickerDescriptions = {
  advance: 'Advanced Requisition Form',
  pettycash: 'Petty Cash Requistion Form',
  pettycashsettlement: 'Petty Cash Settlement Form',
  noncap: 'Request for Expenditure and/or Purchase  Authorization',
  car: 'Capital and Lease Appropriation Request and Authority',
  dar: 'Disposal of asset request',
  lar: 'Lease Appropriation Request and Authority',
  compareform: 'Price comparison form',
  freeform: 'General-purpose approval request',
  default: 'Advanced Settlement Form',
}

const getDocTypeIcon = (docTypeName) => {
  const key = resolveTemplateKey(docTypeName)
  return pickerIconPaths[key] || pickerIconPaths.default
}

const getDocTypeDescription = (docTypeName) => {
  const key = resolveTemplateKey(docTypeName)
  return pickerDescriptions[key] || pickerDescriptions.default
}

const isDocTypeEnabled = (docTypeName) => enabledDocTypeKeys.has(resolveTemplateKey(docTypeName))

const selectDocType = (docType) => {
  if (!isDocTypeEnabled(docType.DocType)) return
  form.value.docType = docType.Id
  items.value = [createItem()]
  resetAttachments()
  modalStep.value = 'form'
  if (resolveTemplateKey(docType.DocType) === 'pettycashsettlement') {
    loadPettyCashSettlementCategories()
    loadPettyCashSettlementBudget()
  }
}

const isActiveTemplate = (template) => {
  const value = template?.IsActive
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return normalized !== 'false' && normalized !== '0' && normalized !== 'inactive'
  }
  return Boolean(value)
}

const availableTemplates = computed(() => {
  const docTypeId = Number(form.value.docType)
  if (!docTypeId) return []
  return templates.value.filter(
    (template) => Number(template.DocTypeId) === docTypeId && isActiveTemplate(template)
  )
})

const sortBy = (key) => {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
    return
  }
  sortKey.value = key
  sortOrder.value = 'asc'
}

const applySearch = () => {
  searchKeyword.value = searchText.value.trim()
}

const displayApproveStatus = (value) => normalizeOptionalApprovalStatus(value) || '-'

const rowStatuses = (row) =>
  [
    normalizeOptionalApprovalStatus(row.ApproveStatus),
    normalizeOptionalApprovalStatus(row.DocStatus),
  ]
    .map((value) => String(value || '').trim())
    .filter(Boolean)

const canOpenReport = (row) => rowStatuses(row).includes('Approved')

const rowBucket = (row) => {
  const status = String(displayApproveStatus(row.ApproveStatus) || '')
    .trim()
    .toUpperCase()
  if (status === 'APPROVED') return 'approved'
  if (status === 'RETURNED') return 'returned'
  if (status === 'REJECTED') return 'rejected'
  return 'inprocess'
}

const summary = computed(() => ({
  approved: rows.value.filter((row) => rowBucket(row) === 'approved').length,
  returned: rows.value.filter((row) => rowBucket(row) === 'returned').length,
  rejected: rows.value.filter((row) => rowBucket(row) === 'rejected').length,
  inprocess: rows.value.filter((row) => rowBucket(row) === 'inprocess').length,
}))

const openReport = (row) => {
  if (!canOpenReport(row)) return
  selectedReportId.value = row.Id
}

const closeReport = () => {
  selectedReportId.value = null
}

const statusOptions = computed(() =>
  availableStatuses.value.length
    ? [
        ...new Set(
          availableStatuses.value
            .map((status) => normalizeOptionalApprovalStatus(status))
            .filter(Boolean)
        ),
      ]
    : [...new Set(rows.value.flatMap((row) => rowStatuses(row)))]
)

const filteredRows = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  return rows.value.filter((row) => {
    const matchesKeyword =
      !keyword ||
      [row.DocNo, row.ProjectTitle, row.DocType, row.RequesterDepartment, row.RequesterName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword))

    const matchesStatus = !statusFilter.value || rowStatuses(row).includes(statusFilter.value)
    const matchesDocType = !docTypeFilter.value || row.DocType === docTypeFilter.value
    return matchesKeyword && matchesStatus && matchesDocType
  })
})

const docTypeOptions = computed(() => [
  ...new Set(docTypes.value.map((docType) => docType.DocType).filter(Boolean)),
])

const sortedRows = computed(() => {
  if (!sortKey.value) return filteredRows.value

  return [...filteredRows.value].sort((a, b) => {
    const rawA =
      sortKey.value === 'ApproveStatus' ? displayApproveStatus(a[sortKey.value]) : a[sortKey.value]
    const rawB =
      sortKey.value === 'ApproveStatus' ? displayApproveStatus(b[sortKey.value]) : b[sortKey.value]
    const valA = rawA ?? ''
    const valB = rawB ?? ''
    return sortOrder.value === 'asc' ? (valA > valB ? 1 : -1) : valA < valB ? 1 : -1
  })
})

const totalPages = computed(() => Math.ceil(sortedRows.value.length / Number(pageSize.value)) || 1)
const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * Number(pageSize.value)
  return sortedRows.value.slice(start, start + Number(pageSize.value))
})
const rangeStart = computed(() =>
  sortedRows.value.length ? (currentPage.value - 1) * Number(pageSize.value) + 1 : 0
)
const rangeEnd = computed(() =>
  Math.min(currentPage.value * Number(pageSize.value), sortedRows.value.length)
)
const pageNumbers = computed(() => {
  const total = totalPages.value
  const start = Math.max(1, currentPage.value - 2)
  const end = Math.min(total, start + 4)
  const adjustedStart = Math.max(1, end - 4)
  return Array.from({ length: end - adjustedStart + 1 }, (_, index) => adjustedStart + index)
})

const activeDocTypeId = computed(() => Number(form.value.docType) || null)

// resolveTemplateKey() (src/utils/reportTemplate.js) maps both NONCAP and the literal 'PAR'
// DocType name to the same 'noncap' key, so isNoncap below is true for PAR too — that's fine
// for behavior intentionally shared between them, but wrong anywhere PAR must NOT be treated
// like NONCAP (e.g. Compare No visibility, where PAR stays optional and NONCAP is removed
// entirely). isNoncapOnly/isPar identify each doc type unambiguously by numeric Id instead.
const NONCAP_DOC_TYPE_ID = 5
const PAR_DOC_TYPE_ID = 3
const isNoncapOnly = computed(() => activeDocTypeId.value === NONCAP_DOC_TYPE_ID)
const isPar = computed(() => activeDocTypeId.value === PAR_DOC_TYPE_ID)

const isNoncap = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'noncap'
})

const isAdvance = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'advance'
})
const isAdvanceSettlement = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'advancesettlement'
})
const isDar = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'dar'
})
const isCar = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'car'
})
const isLar = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'lar'
})
// CAR/LAR must reference an Approved Compare Form before creation; DAR and PAR
// may optionally reference one. NONCAP does not show the field at all.
const isCompareRefRequired = computed(() => isCar.value || isLar.value)
const isCompareRefApplicable = computed(
  () => !isNoncapOnly.value && (isCompareRefRequired.value || isDar.value || isPar.value)
)
const isCompareForm = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'compareform'
})
const isPettyCash = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'pettycash'
})
const isPettyCashSettlement = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'pettycashsettlement'
})
const isFreeForm = computed(() => {
  const name = docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType || ''
  return resolveTemplateKey(name) === 'freeform'
})
const isReturnedEdit = computed(() => {
  if (isDetailMode.value || !selectedId.value) return false
  const approveStatus = displayApproveStatus(detailData.value?.ApproveStatus)
  return approveStatus === 'Returned'
})
const attachmentRows = computed(() => {
  return attachmentRowsFromRecord(detailData.value)
})
const detailFlowSteps = computed(() => {
  if (!detailData.value) return []
  const requesterName =
    detailData.value.RequesterName ||
    detailData.value.RequesterUsername ||
    authStore.user?.first_name ||
    '-'
  return groupWorkflowSteps([
    {
      id: 'requester-start',
      step_no: 0,
      step_name: 'Document Creator',
      ApproverName: requesterName,
      ApproverUsername: detailData.value.RequesterUsername || requesterName,
      status: 'CREATED',
    },
    ...(detailData.value.Steps || []).filter(
      (step) => step.status !== 'SKIPPED' && step.status !== 'APPROVED_BY_OTHER'
    ),
  ])
})

watch([statusFilter, docTypeFilter, pageSize], () => {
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

const triggerFile = (index) => {
  fileInputs[index]?.click()
}
const clearFile = (index) => {
  attachments.value[index] = { file: null, name: '' }
  if (fileInputs[index]) fileInputs[index].value = ''
}
const handleFileChange = (event, index) => {
  const file = event.target.files[0]
  if (!file) return
  if (file.size > MAX_ATTACHMENT_SIZE) {
    notifyWarning('File size must not exceed 10 MB.')
    event.target.value = ''
    return
  }
  if (isPettyCashSettlement.value || isFreeForm.value) {
    const othersTotal = attachments.value.reduce(
      (sum, attachment, i) => sum + (i !== index && attachment.file ? attachment.file.size : 0),
      0
    )
    if (othersTotal + file.size > MAX_ATTACHMENT_SIZE) {
      notifyWarning('Combined size of all attached files must not exceed 10 MB.')
      event.target.value = ''
      return
    }
  }
  attachments.value[index].file = file
  attachments.value[index].name = file.name
}
const resetAttachments = () => {
  attachments.value = emptyEditableAttachments({
    isFreeForm: isFreeForm.value,
    isPettyCashSettlement: isPettyCashSettlement.value,
    docTypeId: Number(form.value.docType),
  })
}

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
  if (props.allMode) {
    try {
      const data = await fetchJson(`${API_BASE}/api/approvals/all-list`)
      rows.value = Array.isArray(data) ? data : []
    } catch (err) {
      console.error('Load all list error:', err)
      rows.value = []
      handleAuthError(err)
    }
    return
  }
  try {
    const results = await Promise.allSettled([
      fetchJson(`${API_BASE}/api/approvals`),
      fetchJson(`${API_BASE}/api/approvals/waiting`),
      fetchJson(`${API_BASE}/api/approvals/history`),
    ])
    const mergedById = new Map()
    results.forEach((result) => {
      if (result.status !== 'fulfilled' || !Array.isArray(result.value)) return
      result.value.forEach((row) => {
        if (row?.Id != null)
          mergedById.set(Number(row.Id), { ...mergedById.get(Number(row.Id)), ...row })
      })
    })
    const list = [...mergedById.values()]
    const currentUserId = Number(authStore.user?.user_id)

    // The list endpoint is department-scoped. Narrow it to the signed-in user's
    // own requests and documents where that user appears anywhere in the flow.
    // Fetching the details also covers completed/future steps, not only the
    // currently pending approver.
    const scopedRows = await Promise.all(
      list.map(async (row) => {
        const requesterId = Number(row.requester_id ?? row.RequesterId ?? row.RequesterID)
        if (currentUserId && requesterId === currentUserId) return row

        try {
          const detail = await fetchJson(`${API_BASE}/api/approvals/${row.Id}`)
          const isRequester = Number(detail?.requester_id ?? detail?.RequesterId) === currentUserId
          const isApprover = (detail?.Steps || []).some(
            (step) => Number(step.approver_id ?? step.ApproverId ?? step.UserId) === currentUserId
          )
          return isRequester || isApprover ? row : null
        } catch (err) {
          console.error(`Failed to verify approval scope for ${row.Id}:`, err)
          return null
        }
      })
    )
    rows.value = scopedRows.filter(Boolean)
  } catch (err) {
    console.error('Load data error:', err)
    rows.value = []
    handleAuthError(err)
  }
}

const refreshing = ref(false)
const refreshList = async () => {
  refreshing.value = true
  try {
    await loadData()
  } finally {
    refreshing.value = false
  }
}

const loadDocTypes = async () => {
  try {
    const data = await fetchJson(`${API_BASE}/api/doc-types`)
    const mapped = (Array.isArray(data) ? data : []).map((docType) => ({
      Id: Number(docType.Id),
      DocType: docType.DocType,
    }))
    docTypes.value = sortDocTypesForDisplay(mapped, (dt) => dt.DocType)
  } catch (err) {
    console.error('Load doc types failed:', err)
    docTypes.value = []
    handleAuthError(err)
  }
}

const loadStatusOptions = async () => {
  try {
    const data = await fetchJson(
      props.allMode
        ? `${API_BASE}/api/approvals/all-list/statuses`
        : `${API_BASE}/api/approvals/statuses`
    )
    availableStatuses.value = Array.isArray(data) ? data.filter(Boolean) : []
  } catch (err) {
    console.error('Load approval statuses failed:', err)
    availableStatuses.value = []
    handleAuthError(err)
  }
}

const loadVatRate = async () => {
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/vat-rate`)
    vatRate.value = Number(data?.vatRate ?? DEFAULT_VAT_RATE)
  } catch (err) {
    console.error('Load VAT rate failed:', err)
    vatRate.value = DEFAULT_VAT_RATE
    handleAuthError(err)
  }
}

const loadTemplates = async () => {
  loadingTemplates.value = true
  try {
    const data = await fetchJson(`${API_BASE}/api/templates`)
    templates.value = Array.isArray(data) ? data : []
  } catch (err) {
    console.error('Load templates failed:', err)
    templates.value = []
    handleAuthError(err)
  } finally {
    loadingTemplates.value = false
  }
}

const getDocTypeId = (docTypeValue) => {
  if (docTypeValue === null || docTypeValue === undefined || docTypeValue === '') return null
  const asNumber = Number(docTypeValue)
  if (!Number.isNaN(asNumber) && docTypes.value.some((docType) => docType.Id === asNumber)) {
    return asNumber
  }
  return docTypes.value.find((docType) => docType.DocType === String(docTypeValue))?.Id ?? null
}

const getDefaultForm = () => {
  const user = authStore.user
  const date = new Date()
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()

  return {
    docType: null,
    country: 'Thailand',
    company: 'GFCS',
    businessUnit: user?.division_name || '',
    department: user?.department || '',
    dateRequest: `${dd}-${mm}-${yyyy}`,
    docNo: '',
    projectTitle: '',
    vendorName: '',
    bankAccountNo: '',
    noncapSupportJCS: false,
    noncapSupportOther: false,
    noncapSupportOtherText: '',
    noncapDocPriceComparison: false,
    noncapDocQuotation: false,
    noncapDocSpecSheet: false,
    noncapDocOther: false,
    noncapDocOtherText: '',
    advanceNeedDate: '',
    advSettRefNo: '',
    advSettAdvancedAmount: '',
    advSettExpenses: '',
    darCostOrig: '',
    darCostReval: '',
    darAdOrig: '',
    darAdReval: '',
    darAssetClass: '',
    darEstimatedLife: '',
    darCapital: '',
    darLease: '',
    compareCategory: '',
    compareCurrency: '',
    compareProcurementComment: '',
    freeFormUrgency: 'normal',
    freeFormSubject: '',
    freeFormTo: 'Chief Executive Officer',
    compareFormRefNo: '',
    leasePeriodValue: '',
    leasePeriodUnit: '',
  }
}

// Lease Period amount accepts digits only.
const onLeasePeriodInput = () => {
  form.value.leasePeriodValue = String(form.value.leasePeriodValue || '').replace(/\D/g, '')
}

const form = ref(getDefaultForm())

const clearTemplateAppliedValues = () => {
  form.value = {
    ...form.value,
    projectTitle: '',
    vendorName: '',
    bankAccountNo: '',
    darCostOrig: '',
    darCostReval: '',
    darAdOrig: '',
    darAdReval: '',
    darCapital: '',
    darLease: '',
    darAssetClass: '',
    darEstimatedLife: '',
    noncapSupportJCS: false,
    noncapSupportOther: false,
    noncapSupportOtherText: '',
    noncapDocPriceComparison: false,
    noncapDocQuotation: false,
    noncapDocSpecSheet: false,
    noncapDocOther: false,
    noncapDocOtherText: '',
  }
  items.value = [createItem()]
  settlementItems.value = [createSettlementItem()]
  resetCompareForm()
  // Free Form templates also fill subject / to / urgency / details / approvers / CC, so
  // choosing "No template" has to clear those too (otherwise the previous template's
  // data stays in the form while the dropdown says "No template").
  form.value.freeFormUrgency = 'normal'
  form.value.freeFormSubject = ''
  form.value.freeFormTo = 'Chief Executive Officer'
  form.value.freeFormDetails = ''
  resetFreeFormState()
}

watch(
  () => form.value.docType,
  (docTypeId) => {
    if (!selectedTemplateId.value) return
    const selectedTemplate = templates.value.find(
      (template) => String(template.TemplateId) === selectedTemplateId.value
    )
    if (!selectedTemplate || Number(selectedTemplate.DocTypeId) !== Number(docTypeId)) {
      selectedTemplateId.value = ''
      clearTemplateAppliedValues()
    }
  }
)

const createItem = (item = {}) => {
  const price = Number(item.price ?? item.Price ?? 0)
  return {
    desc: item.desc ?? item.ItemDescription ?? '',
    qty: Number(item.qty ?? item.Qty ?? (isFreeForm.value ? 0 : 1)),
    price,
    priceText: price ? formatPriceInput(price) : '',
    unit: item.unit ?? item.Unit ?? '',
    remark: item.remark ?? item.Remark ?? '',
    taxType: item.taxType ?? item.TaxType ?? 'NONE',
  }
}

const createSettlementItem = (item = {}) => ({
  date: toDateInputValue(item.date ?? item.ItemDate ?? ''),
  desc: item.desc ?? item.ItemDescription ?? '',
  amount: Number(item.amount ?? item.Amount ?? 0),
  taxType: item.taxType ?? item.TaxType ?? 'NONE',
})

const settlItemTotal = (item) => {
  const amount = Number(item.amount ?? 0)
  return amount + (item.taxType === 'VAT' ? (amount * vatRate.value) / 100 : 0)
}

const items = ref([createItem()])
const settlementItems = ref([createSettlementItem()])

const settlExpenses = computed(() =>
  settlementItems.value.reduce((s, item) => s + settlItemTotal(item), 0)
)
const settlReturn = computed(
  () => Number(form.value.advSettAdvancedAmount || 0) - Number(form.value.advSettExpenses || 0)
)

const darCostBal = computed(
  () => Number(form.value.darCostOrig || 0) + Number(form.value.darCostReval || 0)
)
const darAdBal = computed(
  () => Number(form.value.darAdOrig || 0) + Number(form.value.darAdReval || 0)
)
const darNbvOrig = computed(
  () => Number(form.value.darCostOrig || 0) + Number(form.value.darAdOrig || 0)
)
const darNbvReval = computed(
  () => Number(form.value.darCostReval || 0) + Number(form.value.darAdReval || 0)
)
const darNbvBal = computed(() => darCostBal.value + darAdBal.value)
const darExpense = computed(
  () => Number(form.value.darCapital || 0) + Number(form.value.darLease || 0)
)

const darAssetClasses = ref([])
const fetchDARAssetClasses = async () => {
  try {
    darAssetClasses.value = await fetchJson(`${API_BASE}/api/dar/asset-classes`)
  } catch (err) {
    console.error('Failed to fetch DAR asset classes', err)
  }
}
watch(
  isDar,
  (val) => {
    if (val && darAssetClasses.value.length === 0) fetchDARAssetClasses()
  },
  { immediate: true }
)
const onDarAssetClassChange = () => {
  const found = darAssetClasses.value.find((a) => a.AssetClass === form.value.darAssetClass)
  if (found && found.EstimatedLife != null)
    form.value.darEstimatedLife = String(found.EstimatedLife)
}

// ── Petty Cash Settlement ────────────────────────────────────────────────────
const PETTY_CASH_SETTLEMENT_MIN_CUSTOM_ROWS = 1
const pettyCashSettlementCategories = ref([])
const pettyCashSettlementCategoriesLoaded = ref(false)
const pettyCashSettlementItems = ref([])

// Per-document budget cap for the logged-in user's own department (not a monthly
// pool - every new document starts fresh against the full amount). Null until
// loaded, so the submit-time check below is skipped rather than false-blocking.
const pettyCashSettlementBudget = ref(null)
const pettyCashSettlementBudgetLoaded = ref(false)
const loadPettyCashSettlementBudget = async () => {
  if (pettyCashSettlementBudgetLoaded.value) return
  try {
    const data = await fetchJson(`${API_BASE}/api/pettycash-settlement/budget`)
    pettyCashSettlementBudget.value = Number(data?.budgetAmount ?? 10000)
    pettyCashSettlementBudgetLoaded.value = true
  } catch (err) {
    console.error('Failed to load petty cash settlement budget', err)
  }
}
const pettyCashSettlementBudgetRemaining = computed(() =>
  pettyCashSettlementBudget.value == null
    ? null
    : pettyCashSettlementBudget.value - pettyCashSettlementTotals.value.netAmount
)

// Category 20 ("Other (please specify)") has no ACCode - it's a free-text bucket,
// not a real fixed category - so it's excluded from the fixed/non-removable rows
// and folded into the addable/removable custom rows instead (avoids showing the
// same "please specify" wording twice: once as a static fixed row, once as a
// custom row's placeholder).
const fixedPettyCashSettlementCategories = computed(() =>
  pettyCashSettlementCategories.value.filter((c) => c.ACCode)
)

const createPettyCashSettlementRow = (category = null) => ({
  categoryId: category?.Id ?? null,
  categoryLabelTh: category?.CategoryLabelTh ?? '',
  categoryLabelEn: category?.CategoryLabelEn ?? '',
  acCode: category?.ACCode ?? '',
  customLabel: '',
  customACCode: '',
  amountBeforeVat: 0,
  vatAmount: 0,
  whtAmount: 0,
  amountBeforeVatText: '',
  vatAmountText: '',
  whtAmountText: '',
})

const syncPcsRowAmountTexts = (row) => {
  row.amountBeforeVatText = row.amountBeforeVat ? formatNumber(row.amountBeforeVat) : ''
  row.vatAmountText = row.vatAmount ? formatNumber(row.vatAmount) : ''
  row.whtAmountText = row.whtAmount ? formatNumber(row.whtAmount) : ''
}

const handlePcsAmountInput = (event, row, field) => {
  const text = formatPriceInput(event.target.value)
  row[`${field}Text`] = text
  event.target.value = text
  row[field] = parseCurrencyInput(text)
}

const formatPcsAmount = (row, field) => {
  row[field] = Number((Number(row[field]) || 0).toFixed(2))
  row[`${field}Text`] = row[field] ? formatNumber(row[field]) : ''
}

// All 3 amounts are typed by the user (no reliable universal VAT/WHT-rate-per-category
// rule exists) - only the net "จ่ายสุทธิ" column is derived.
const pcsRowNet = (row) =>
  (Number(row.amountBeforeVat) || 0) + (Number(row.vatAmount) || 0) - (Number(row.whtAmount) || 0)

const pettyCashSettlementTotals = computed(() =>
  pettyCashSettlementItems.value.reduce(
    (acc, row) => {
      acc.amountBeforeVat += Number(row.amountBeforeVat) || 0
      acc.vatAmount += Number(row.vatAmount) || 0
      acc.whtAmount += Number(row.whtAmount) || 0
      acc.netAmount += pcsRowNet(row)
      return acc
    },
    { amountBeforeVat: 0, vatAmount: 0, whtAmount: 0, netAmount: 0 }
  )
)
const pettyCashSettlementNetTotal = computed(() => pettyCashSettlementTotals.value.netAmount)

// Petty Cash Settlement has no standalone "Project Title" field (its expense
// table already describes the document) - the submitted ProjectTitle is
// derived from the first line item with an amount, same approach as Compare
// Form deriving it from its first item's description.
const pettyCashSettlementProjectTitle = computed(() => {
  const row = pettyCashSettlementItems.value.find((r) => (Number(r.amountBeforeVat) || 0) > 0)
  return row ? row.categoryLabelEn || row.customLabel || '' : ''
})

const resetPettyCashSettlementRows = () => {
  const fixedRows = fixedPettyCashSettlementCategories.value.map((c) =>
    createPettyCashSettlementRow(c)
  )
  const customRows = Array.from({ length: PETTY_CASH_SETTLEMENT_MIN_CUSTOM_ROWS }, () =>
    createPettyCashSettlementRow(null)
  )
  pettyCashSettlementItems.value = [...fixedRows, ...customRows]
}

const ensurePettyCashSettlementCustomRow = () => {
  if (!pettyCashSettlementItems.value.some((row) => !row.categoryId)) {
    pettyCashSettlementItems.value.push(createPettyCashSettlementRow(null))
  }
}

const addPettyCashSettlementCustomRow = () => {
  pettyCashSettlementItems.value.push(createPettyCashSettlementRow(null))
}

const removePettyCashSettlementCustomRow = (index) => {
  const customRowCount = pettyCashSettlementItems.value.filter((row) => !row.categoryId).length
  if (customRowCount > PETTY_CASH_SETTLEMENT_MIN_CUSTOM_ROWS) {
    pettyCashSettlementItems.value.splice(index, 1)
  }
}

const loadPettyCashSettlementCategories = async () => {
  if (pettyCashSettlementCategoriesLoaded.value) return
  try {
    const data = await fetchJson(`${API_BASE}/api/pettycash-settlement/categories`)
    pettyCashSettlementCategories.value = Array.isArray(data) ? data : []
    pettyCashSettlementCategoriesLoaded.value = true
    if (!pettyCashSettlementItems.value.length) resetPettyCashSettlementRows()
  } catch (err) {
    console.error('Failed to load petty cash settlement categories', err)
  }
}

const loadApprovalPettyCashSettlementItems = async (approvalId) => {
  if (!approvalId || !isPettyCashSettlement.value) return
  try {
    await loadPettyCashSettlementCategories()
    const data = await fetchJson(
      `${API_BASE}/api/approvals/${approvalId}/pettycash-settlement-items`
    )
    const savedItems = data.items || []
    const byCategoryId = new Map(
      savedItems.filter((i) => i.CategoryId).map((i) => [Number(i.CategoryId), i])
    )
    const customItems = savedItems.filter((i) => !i.CategoryId)

    const fixedRows = fixedPettyCashSettlementCategories.value.map((category) => {
      const saved = byCategoryId.get(category.Id)
      const row = createPettyCashSettlementRow(category)
      if (saved) {
        row.amountBeforeVat = Number(saved.AmountBeforeVat || 0)
        row.vatAmount = Number(saved.VatAmount || 0)
        row.whtAmount = Number(saved.WhtAmount || 0)
        syncPcsRowAmountTexts(row)
      }
      return row
    })
    const customRows = customItems.length
      ? customItems.map((saved) => {
          const row = createPettyCashSettlementRow(null)
          row.customLabel = saved.CategoryLabelTh || ''
          row.customACCode = saved.ACCode || ''
          row.amountBeforeVat = Number(saved.AmountBeforeVat || 0)
          row.vatAmount = Number(saved.VatAmount || 0)
          row.whtAmount = Number(saved.WhtAmount || 0)
          syncPcsRowAmountTexts(row)
          return row
        })
      : Array.from({ length: PETTY_CASH_SETTLEMENT_MIN_CUSTOM_ROWS }, () =>
          createPettyCashSettlementRow(null)
        )
    pettyCashSettlementItems.value = [...fixedRows, ...customRows]
  } catch (err) {
    console.error('Failed to load petty cash settlement items', err)
    if (!isDetailMode.value) resetPettyCashSettlementRows()
  }
}

const savePettyCashSettlementItems = async (approvalId) => {
  if (!isPettyCashSettlement.value || !approvalId) return
  const items = pettyCashSettlementItems.value
    .filter((row) => row.categoryId || String(row.customLabel || '').trim())
    .map((row) => ({
      categoryId: row.categoryId || null,
      customLabel: row.categoryId ? '' : row.customLabel || '',
      customACCode: row.categoryId ? '' : row.customACCode || '',
      amountBeforeVat: Number(row.amountBeforeVat || 0),
      vatAmount: Number(row.vatAmount || 0),
      whtAmount: Number(row.whtAmount || 0),
      netAmount: pcsRowNet(row),
    }))
  try {
    await fetchJson(`${API_BASE}/api/approvals/${approvalId}/pettycash-settlement-items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    })
  } catch (err) {
    console.error('Failed to save petty cash settlement items', err)
  }
}

// ── Compare Form (Price Comparison) ─────────────────────────────────────────
const compareVendors = ref([])
const compareItems = ref([])

const createCompareVendor = (vendor = {}) => ({
  vendorName: vendor.vendorName || vendor.VendorName || '',
  paymentTerm: vendor.paymentTerm || vendor.PaymentTerm || '',
  warranty: vendor.warranty || vendor.Warranty || '',
  deliveryLeadTime: vendor.deliveryLeadTime || vendor.DeliveryLeadTime || '',
  priceValidity: vendor.priceValidity || vendor.PriceValidity || '',
  remark: vendor.remark || vendor.Remark || '',
})
const createComparePrice = () => ({ price: 0, total: 0 })
const createCompareItem = (vendorCount, item = {}) => ({
  itemCode: item.itemCode || '',
  description: item.description || '',
  unit: item.unit || '',
  quantity: Number(item.quantity ?? 0),
  currentPrice: item.currentPrice != null ? Number(item.currentPrice) : null,
  priceVariancePercent:
    item.priceVariancePercent != null ? Number(item.priceVariancePercent) : null,
  prices:
    item.prices && item.prices.length
      ? item.prices.map((p) => ({ price: Number(p.price || 0), total: Number(p.total || 0) }))
      : Array.from({ length: vendorCount }, createComparePrice),
})

const resetCompareForm = () => {
  compareVendors.value = [createCompareVendor(), createCompareVendor()]
  compareItems.value = [createCompareItem(2)]
}

const addCompareVendor = () => {
  if (compareVendors.value.length >= 3) return
  compareVendors.value.push(createCompareVendor())
  compareItems.value.forEach((item) => item.prices.push(createComparePrice()))
}
const removeCompareVendor = (vIndex) => {
  if (compareVendors.value.length <= 1) return
  compareVendors.value.splice(vIndex, 1)
  compareItems.value.forEach((item) => item.prices.splice(vIndex, 1))
}
const addCompareItem = () => {
  compareItems.value.push(createCompareItem(compareVendors.value.length))
}
const removeCompareItem = (index) => {
  if (compareItems.value.length > 1) compareItems.value.splice(index, 1)
}
const syncCompareTotal = (item, vIndex) => {
  const priceRow = item.prices[vIndex]
  if (!priceRow) return
  priceRow.total = Number((Number(item.quantity || 0) * Number(priceRow.price || 0)).toFixed(2))
}
const compareVendorTotal = (vIndex) =>
  compareItems.value.reduce((sum, item) => sum + Number(item.prices[vIndex]?.total || 0), 0)
const compareVendorVatRate = computed(() => vatRate.value)
const compareVendorVat = (vIndex) => compareVendorTotal(vIndex) * (compareVendorVatRate.value / 100)
const compareVendorGrandTotal = (vIndex) => compareVendorTotal(vIndex) + compareVendorVat(vIndex)

const loadApprovalCompareData = async (approvalId) => {
  if (!approvalId || !isCompareForm.value) return
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/compare-data`)
    const vendors = data.vendors || []
    compareVendors.value = vendors.length
      ? vendors.map((v) => createCompareVendor(v))
      : [createCompareVendor(), createCompareVendor()]
    const vendorCount = compareVendors.value.length
    const vendorIdToIndex = new Map(vendors.map((v, i) => [v.Id, i]))
    const items = data.items || []
    compareItems.value = items.length
      ? items.map((item) => {
          const prices = Array.from({ length: vendorCount }, createComparePrice)
          ;(item.prices || []).forEach((p) => {
            const idx = vendorIdToIndex.get(p.vendorId)
            if (idx != null && prices[idx])
              prices[idx] = { price: Number(p.price || 0), total: Number(p.total || 0) }
          })
          return createCompareItem(vendorCount, {
            itemCode: item.ItemCode,
            description: item.Description,
            unit: item.Unit,
            quantity: item.Quantity,
            currentPrice: item.CurrentPrice,
            priceVariancePercent: item.PriceVariancePercent,
            prices,
          })
        })
      : [createCompareItem(vendorCount)]
  } catch (err) {
    console.error('Failed to load compare data', err)
    if (!isDetailMode.value) resetCompareForm()
  }
}

const saveCompareData = async (approvalId) => {
  if (!isCompareForm.value || !approvalId) return
  const vendors = compareVendors.value.map((v) => ({
    vendorName: v.vendorName || '',
    paymentTerm: v.paymentTerm || '',
    warranty: v.warranty || '',
    deliveryLeadTime: v.deliveryLeadTime || '',
    priceValidity: v.priceValidity || '',
    remark: v.remark || '',
  }))
  const items = compareItems.value
    .filter((item) => item.description)
    .map((item) => ({
      itemCode: item.itemCode || '',
      description: item.description,
      unit: item.unit || '',
      quantity: Number(item.quantity || 0),
      currentPrice: item.currentPrice != null ? Number(item.currentPrice) : null,
      priceVariancePercent:
        item.priceVariancePercent != null ? Number(item.priceVariancePercent) : null,
      prices: item.prices.map((p, vIndex) => ({
        vendorIndex: vIndex,
        price: Number(p.price || 0),
        total: Number(p.total || 0),
      })),
    }))
  await fetchJson(`${API_BASE}/api/approvals/${approvalId}/compare-data`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vendors, items }),
  })
}

const costSheetTotal = computed(() =>
  costSheetRows.value.reduce((sum, r) => sum + Number(r.amount || 0), 0)
)
const createCostSheetRow = () => ({ costCenterId: '', amount: 0, locationId: '' })
const addCostSheetRow = () => costSheetRows.value.push(createCostSheetRow())
const getCostCenterNumber = (costCenterId) =>
  costSheetCostCenters.value.find((cc) => cc.Id === Number(costCenterId))?.CostCenter ?? ''
const getCostCenterServiceType = (costCenterId) =>
  costSheetCostCenters.value.find((cc) => cc.Id === Number(costCenterId))?.ServiceType ?? ''
const getLocationDisplay = (locationId) => {
  const loc = costSheetLocations.value.find((l) => l.Id === Number(locationId))
  return loc ? `${loc.LocationCode} - ${loc.LocationName}` : ''
}
const loadCostSheetMasterData = async () => {
  if (costSheetMasterLoaded.value) return
  try {
    const [locs, ccs] = await Promise.all([
      fetchJson(`${API_BASE}/api/cost-sheet/locations`),
      fetchJson(`${API_BASE}/api/cost-sheet/cost-centers`),
    ])
    costSheetLocations.value = Array.isArray(locs) ? locs : []
    costSheetCostCenters.value = Array.isArray(ccs) ? ccs : []
    costSheetMasterLoaded.value = true
  } catch (err) {
    console.error('Failed to load cost sheet master data', err)
  }
}
const loadApprovalCostSheet = async (approvalId) => {
  if (!approvalId) return
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/${approvalId}/cost-sheet`)
    const mapped = (data.items || []).map((item) => ({
      costCenterId: item.CostCenterId || '',
      amount: Number(item.Amount || 0),
      locationId: item.LocationId || '',
    }))
    costSheetRows.value =
      mapped.length === 0 && !isDetailMode.value ? [createCostSheetRow()] : mapped
  } catch (err) {
    console.error('Failed to load cost sheet', err)
    costSheetRows.value = isDetailMode.value ? [] : [createCostSheetRow()]
  }
}
const resetCostSheet = () => {
  costSheetRows.value = [createCostSheetRow()]
  activeTab.value = 'form'
}
const saveCostSheetData = async (approvalId) => {
  if (isDar.value || isFreeForm.value || !approvalId) return
  const items = costSheetRows.value
    .filter((r) => r.costCenterId)
    .map((r) => ({
      costCenterId: Number(r.costCenterId),
      amount: Number(r.amount || 0),
      locationId: r.locationId ? Number(r.locationId) : null,
    }))
  console.log('[CostSheet] saving', items.length, 'items for approval', approvalId, items)
  await fetchJson(`${API_BASE}/api/approvals/${approvalId}/cost-sheet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
  console.log('[CostSheet] saved OK')
}
const onCostSheetTabClick = () => {
  activeTab.value = 'costSheet'
  loadCostSheetMasterData()
}

const approvedAdvances = ref([])
const fetchApprovedAdvances = async () => {
  try {
    approvedAdvances.value = await fetchJson(`${API_BASE}/api/approvals/approved-advances`)
  } catch (err) {
    console.error('Failed to fetch approved advances', err)
  }
}
watch(
  isAdvanceSettlement,
  (val) => {
    if (val && approvedAdvances.value.length === 0) fetchApprovedAdvances()
  },
  { immediate: true }
)

watch(isDar, (val) => {
  if (val && activeTab.value === 'costSheet') activeTab.value = 'form'
})
watch(isFreeForm, (val) => {
  if (val && activeTab.value === 'costSheet') activeTab.value = 'form'
})

const onAdvSettRefChange = () => {
  const selected = approvedAdvances.value.find((a) => a.DocNo === form.value.advSettRefNo)
  form.value.advSettAdvancedAmount = selected ? String(selected.TotalAmount) : ''
  form.value.advSettExpenses = ''
}

// CAR/DAR (required) and LAR/NONCAP/PAR (optional) reference an existing,
// Approved Compare Form by DocNo. Purchasing/IT create the Compare Form
// (creation stays IT/Admin-only) and hand the requester its DocNo to type
// in here — there is no picker, since most requesters can't see other
// departments' Compare Forms.
const compareRefStatus = ref('idle') // idle | checking | valid | invalid
const compareRefInfo = ref(null)
const compareRefError = ref('')

const verifyCompareFormRef = async () => {
  const docNo = form.value.compareFormRefNo.trim()
  if (!docNo) {
    compareRefStatus.value = 'idle'
    compareRefInfo.value = null
    compareRefError.value = ''
    return
  }
  compareRefStatus.value = 'checking'
  compareRefError.value = ''
  try {
    const excludeId = selectedId.value ? `&excludeId=${encodeURIComponent(selectedId.value)}` : ''
    const info = await fetchJson(
      `${API_BASE}/api/approvals/compare-form-lookup?docNo=${encodeURIComponent(docNo)}${excludeId}`
    )
    compareRefInfo.value = info
    compareRefStatus.value = 'valid'
  } catch (err) {
    compareRefInfo.value = null
    compareRefStatus.value = 'invalid'
    compareRefError.value = err.message || 'Compare Form not found.'
  }
}

const onCompareFormRefInput = () => {
  compareRefStatus.value = 'idle'
  compareRefInfo.value = null
  compareRefError.value = ''
}

const resetForm = () => {
  form.value = getDefaultForm()
  items.value = [createItem()]
  settlementItems.value = [createSettlementItem()]
  resetCompareForm()
  resetPettyCashSettlementRows()
  resetFreeFormState()
  freeFormDetailsEditor.value?.setEditable(true)
  compareRefStatus.value = 'idle'
  compareRefInfo.value = null
  compareRefError.value = ''
}

const mapDataToForm = (data) => {
  const meta = (() => {
    try {
      return JSON.parse(data.NoncapMeta || '{}')
    } catch {
      return {}
    }
  })()
  const advMeta = (() => {
    try {
      return JSON.parse(data.AdvanceMeta || '{}')
    } catch {
      return {}
    }
  })()
  const compareMeta = (() => {
    try {
      return JSON.parse(data.CompareMeta || '{}')
    } catch {
      return {}
    }
  })()
  const freeFormMeta = (() => {
    try {
      return JSON.parse(data.FreeFormMeta || '{}')
    } catch {
      return {}
    }
  })()
  const docTypeId = getDocTypeId(data.DocTypeId ?? data.DocType)
  const docTypeName =
    docTypes.value.find((dt) => dt.Id === docTypeId)?.DocType || data.DocType || ''
  const usesAccountNumber = ['pettycash', 'advancesettlement'].includes(
    resolveTemplateKey(docTypeName)
  )
  return {
    docType: docTypeId,
    country: data.Country,
    company: data.Company,
    businessUnit: data.BusinessUnit,
    department: data.Department || data.RequesterDepartment,
    dateRequest: formatDateForUI(data.RequestDate || data.CreateDate),
    docNo: data.DocNo,
    projectTitle: data.ProjectTitle,
    // Petty Cash / Advance Settlement keep "Account Number" (stored in BankInfo, historically
    // "BankName\nAccountNo" — take the last line so old two-line records still resolve to just
    // the account number). Every other in-scope doc type shows Vendor Name instead.
    vendorName: usesAccountNumber ? '' : data.VendorName || '',
    bankAccountNo: usesAccountNumber ? (data.BankInfo || '').split('\n').pop() || '' : '',
    noncapSupportJCS: meta.supportJCS || false,
    noncapSupportOther: meta.supportOther || false,
    noncapSupportOtherText: meta.supportOtherText || '',
    noncapDocPriceComparison: meta.docPriceComparison || false,
    noncapDocQuotation: meta.docQuotation || false,
    noncapDocSpecSheet: meta.docSpecSheet || false,
    noncapDocOther: meta.docOther || false,
    noncapDocOtherText: meta.docOtherText || '',
    advanceNeedDate: advMeta.needDate || '',
    advSettRefNo: advMeta.refNo || '',
    advSettAdvancedAmount: advMeta.advancedAmount != null ? String(advMeta.advancedAmount) : '',
    advSettExpenses: advMeta.expenses != null ? String(advMeta.expenses) : '',
    darCostOrig: advMeta.darCostOrig != null ? String(advMeta.darCostOrig) : '',
    darCostReval: advMeta.darCostReval != null ? String(advMeta.darCostReval) : '',
    darAdOrig: advMeta.darAdOrig != null ? String(advMeta.darAdOrig) : '',
    darAdReval: advMeta.darAdReval != null ? String(advMeta.darAdReval) : '',
    darAssetClass: advMeta.darAssetClass || '',
    darEstimatedLife: advMeta.darEstimatedLife != null ? String(advMeta.darEstimatedLife) : '',
    darCapital: advMeta.darCapital != null ? String(advMeta.darCapital) : '',
    darLease: advMeta.darLease != null ? String(advMeta.darLease) : '',
    compareCategory: compareMeta.category || '',
    compareCurrency: compareMeta.currency || '',
    compareProcurementComment: compareMeta.procurementComment || '',
    freeFormUrgency: freeFormMeta.urgency || 'normal',
    freeFormSubject: freeFormMeta.subject || '',
    freeFormTo: freeFormMeta.to || 'Chief Executive Officer',
    freeFormDetails: freeFormMeta.details || '',
    compareFormRefNo: advMeta.compareFormRefNo || meta.compareFormRefNo || '',
    leasePeriodValue: advMeta.leasePeriodValue != null ? String(advMeta.leasePeriodValue) : '',
    leasePeriodUnit: advMeta.leasePeriodUnit || '',
  }
}

const openModal = (presetDocTypeId = null) => {
  if (!canCreate.value) {
    notifyWarning('Only Requester role can create documents')
    return
  }
  selectedId.value = null
  detailData.value = null
  isDetailMode.value = false
  resetForm()
  resetCostSheet()
  resetAttachments()
  selectedTemplateId.value = ''
  requestKey.value = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`
  lockedDocType.value = null
  if (presetDocTypeId !== null) {
    form.value.docType = getDocTypeId(presetDocTypeId)
    items.value = [createItem()]
    resetAttachments()
    modalStep.value = 'form'
  } else {
    modalStep.value = 'picker'
  }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  detailData.value = null
  isDetailMode.value = false
  selectedId.value = null
  lockedDocType.value = null
  requestKey.value = ''
  selectedTemplateId.value = ''
  modalStep.value = 'picker'
  resetForm()
  resetCostSheet()
  resetAttachments()
}

const addItem = () => {
  items.value.push(createItem())
}
const removeItem = (index) => {
  if (items.value.length > 1) items.value.splice(index, 1)
}

// Petty Cash has no Tax selector (its items always default to taxType 'NONE') and keeps its
// pre-existing fixed-0%-rate/hidden-VAT-row behavior untouched. Every other doc type reaching
// this table — including Advance — now uses the real VAT rate so the per-line VAT/No-VAT
// selector (see the items table below) actually has an effect on the computed totals.
const vatSummary = computed(() =>
  calculateVatSummary(items.value, isPettyCash.value ? 0 : vatRate.value)
)

const formatNumber = (value) =>
  (Number(value) || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

function parseCurrencyInput(value) {
  return Number(String(value || '').replace(/,/g, '')) || 0
}

function formatPriceInput(value) {
  const text = String(value ?? '')
    .replace(/,/g, '')
    .replace(/[^\d.]/g, '')
  if (!text) return ''

  const [integerPart, ...decimalParts] = text.split('.')
  const formattedInteger = (Number(integerPart) || 0).toLocaleString('en-US')
  const decimalPart = decimalParts.join('').slice(0, 2)
  if (text.endsWith('.') && decimalPart === '') return `${formattedInteger}.`
  return decimalPart ? `${formattedInteger}.${decimalPart}` : formattedInteger
}

const preventInvalidPriceKey = (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const allowedControlKeys = [
    'Backspace',
    'Delete',
    'Tab',
    'Enter',
    'Escape',
    'ArrowLeft',
    'ArrowRight',
    'Home',
    'End',
  ]
  if (allowedControlKeys.includes(event.key)) return
  if (!/^[0-9.,]$/.test(event.key)) event.preventDefault()
}

const handlePriceInput = (event, item) => {
  item.priceText = formatPriceInput(event.target.value)
  event.target.value = item.priceText
  item.price = parseCurrencyInput(item.priceText)
}

const formatPrice = (item) => {
  item.price = Number((Number(item.price) || 0).toFixed(2))
  item.priceText = item.price ? formatNumber(item.price) : ''
}

// For plain type="number" fields (Compare Form's Qty / Current Price / Price-Unit /
// Price Variance %) that keep v-model.number instead of the priceText masking above -
// blocks letters/e/+/- and a 3rd decimal digit at the keydown level, since step="0.01"
// alone doesn't stop the browser from accepting more precision than that.
const preventInvalidDecimalKey = (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const allowedControlKeys = [
    'Backspace',
    'Delete',
    'Tab',
    'Enter',
    'Escape',
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'Home',
    'End',
  ]
  if (allowedControlKeys.includes(event.key)) return
  const value = event.target.value || ''
  if (event.key === '.') {
    if (value.includes('.')) event.preventDefault()
    return
  }
  if (!/^[0-9]$/.test(event.key)) {
    event.preventDefault()
    return
  }
  const dotIndex = value.indexOf('.')
  if (dotIndex === -1) return
  const selectionStart = event.target.selectionStart ?? value.length
  const decimalsSoFar = value.length - dotIndex - 1
  if (selectionStart > dotIndex && decimalsSoFar >= 2) event.preventDefault()
}

const applyTemplateDetail = (template) => {
  if (!template) return
  form.value.docType = getDocTypeId(template.DocTypeId ?? template.DocType)
  form.value.projectTitle = template.ProjectTitle || ''
  if (isPettyCashSettlement.value) {
    form.value.bankAccountNo = ''
    form.value.vendorName = ''
  } else if (isPettyCash.value || isAdvanceSettlement.value) {
    form.value.bankAccountNo = (template.BankInfo || '').split('\n').pop() || ''
    form.value.vendorName = ''
  } else {
    form.value.vendorName = template.VendorName || ''
    form.value.bankAccountNo = ''
  }
  items.value = (template.Items || []).map((item) => createItem(item))
  if (!items.value.length) items.value = [createItem()]

  const meta = (() => {
    try {
      return JSON.parse(template.AdvanceMeta || '{}')
    } catch {
      return {}
    }
  })()
  if (meta.needDate) form.value.advanceNeedDate = meta.needDate

  // NONCAP: the template stores the Support / Document check boxes in AdvanceMeta.
  if (isNoncap.value) {
    form.value.noncapSupportJCS = !!meta.supportJCS
    form.value.noncapSupportOther = !!meta.supportOther
    form.value.noncapSupportOtherText = meta.supportOtherText || ''
    form.value.noncapDocPriceComparison = !!meta.docPriceComparison
    form.value.noncapDocQuotation = !!meta.docQuotation
    form.value.noncapDocSpecSheet = !!meta.docSpecSheet
    form.value.noncapDocOther = !!meta.docOther
    form.value.noncapDocOtherText = meta.docOtherText || ''
  }

  // DAR: the template stores the asset/cost figures in AdvanceMeta (see TemplatePage buildAdvanceMeta).
  if (isDar.value) {
    const darText = (v) => (v != null && v !== '' ? String(v) : '')
    form.value.darCostOrig = darText(meta.darCostOrig)
    form.value.darCostReval = darText(meta.darCostReval)
    form.value.darAdOrig = darText(meta.darAdOrig)
    form.value.darAdReval = darText(meta.darAdReval)
    form.value.darCapital = darText(meta.darCapital)
    form.value.darLease = darText(meta.darLease)
    form.value.darAssetClass = meta.darAssetClass || ''
    form.value.darEstimatedLife = darText(meta.darEstimatedLife)
  }
  const csItems = meta.costSheetItems || []
  if (csItems.length) {
    costSheetRows.value = csItems.map((r) => ({
      costCenterId: r.costCenterId || '',
      amount: Number(r.amount || 0),
      locationId: r.locationId || '',
    }))
    loadCostSheetMasterData()
  } else {
    costSheetRows.value = [createCostSheetRow()]
  }

  form.value.compareCategory = meta.compareCategory || ''
  form.value.compareCurrency = meta.compareCurrency || ''
  form.value.compareProcurementComment = meta.compareProcurementComment || ''
  const compareVendorsMeta = meta.compareVendors || []
  const compareItemsMeta = meta.compareItems || []
  if (compareVendorsMeta.length) {
    compareVendors.value = compareVendorsMeta.map((v) => createCompareVendor(v))
  } else {
    compareVendors.value = [createCompareVendor(), createCompareVendor()]
  }
  const vendorCount = compareVendors.value.length
  compareItems.value = compareItemsMeta.length
    ? compareItemsMeta.map((item) => createCompareItem(vendorCount, item))
    : [createCompareItem(vendorCount)]

  const pcsItemsMeta = meta.pettyCashSettlementItems || []
  if (pcsItemsMeta.length) {
    pettyCashSettlementItems.value = pcsItemsMeta.map((row) => {
      const category = row.categoryId
        ? pettyCashSettlementCategories.value.find((c) => c.Id === Number(row.categoryId))
        : null
      const newRow = createPettyCashSettlementRow(category)
      newRow.customLabel = row.customLabel || ''
      newRow.customACCode = row.customACCode || ''
      newRow.amountBeforeVat = Number(row.amountBeforeVat || 0)
      newRow.vatAmount = Number(row.vatAmount || 0)
      newRow.whtAmount = Number(row.whtAmount || 0)
      syncPcsRowAmountTexts(newRow)
      return newRow
    })
    ensurePettyCashSettlementCustomRow()
  } else {
    loadPettyCashSettlementCategories().then(resetPettyCashSettlementRows)
  }

  if (isFreeForm.value) {
    form.value.freeFormUrgency = meta.urgency || 'normal'
    form.value.freeFormSubject = meta.subject || ''
    form.value.freeFormTo = meta.to || 'Chief Executive Officer'
    form.value.freeFormDetails = meta.details || ''
    freeFormDetailsEditor.value?.commands.setContent(meta.details || '')
    ccList.value = (meta.ccList || []).map((c) => ({
      userId: c.userId,
      name: c.name,
      email: c.email || '',
    }))
    manualApprovers.value = (meta.approvers || []).map((a) => ({
      userId: a.userId,
      name: a.name,
      email: a.email || '',
    }))
  }
}

const applySelectedTemplate = async () => {
  if (!selectedTemplateId.value) {
    clearTemplateAppliedValues()
    return
  }

  try {
    const detail = await fetchJson(`${API_BASE}/api/templates/${selectedTemplateId.value}`)
    applyTemplateDetail(detail)
  } catch (err) {
    console.error('Apply template failed:', err)
    notifyError(err.message || 'Failed to apply template.')
    selectedTemplateId.value = ''
  }
}

const validateForm = () => {
  if (!form.value.docType) {
    notifyWarning('Please select a document type.')
    return false
  }

  if (isAdvance.value && !form.value.advanceNeedDate) {
    notifyWarning('Need Date required')
    return false
  }

  if (!isCompareForm.value && !isFreeForm.value && !isPettyCashSettlement.value) {
    if (!form.value.projectTitle) {
      notifyWarning('Project Title required')
      return false
    }
    if ((isPettyCash.value || isAdvanceSettlement.value) && !form.value.bankAccountNo) {
      notifyWarning('Account Number required')
      return false
    }
  }

  if (isFreeForm.value) {
    if (!form.value.freeFormSubject) {
      notifyWarning('Subject required')
      return false
    }
    if (freeFormDetailsEditor.value?.isEmpty) {
      notifyWarning('Details required')
      return false
    }
    if (!manualApprovers.value.length) {
      notifyWarning('Please select at least one Approver')
      return false
    }
  }

  if (isLar.value) {
    const leaseValue = String(form.value.leasePeriodValue || '').trim()
    if (!leaseValue || Number(leaseValue) <= 0) {
      notifyWarning('Lease Period required')
      return false
    }
    if (!form.value.leasePeriodUnit) {
      notifyWarning('Please select Lease Period unit (Month/Year)')
      return false
    }
  }

  if (isCompareRefApplicable.value) {
    const refNo = form.value.compareFormRefNo.trim()
    if (!refNo) {
      if (isCompareRefRequired.value) {
        notifyWarning('Compare No. required')
        return false
      }
    } else if (compareRefStatus.value !== 'valid') {
      notifyWarning(
        compareRefStatus.value === 'checking'
          ? 'Please wait, still checking the Compare No.'
          : compareRefError.value || 'Compare No. is invalid. Please enter an approved Compare Form document number.'
      )
      return false
    }
  }

  if (isAdvanceSettlement.value) {
    if (!form.value.advSettRefNo) {
      notifyWarning('Please select a Ref.Advance No.')
      return false
    }
    if (!form.value.advSettExpenses || Number(form.value.advSettExpenses) <= 0) {
      notifyWarning('EXPENSES must be greater than 0.')
      return false
    }
    for (const item of settlementItems.value) {
      if (!item.desc) {
        notifyWarning('Please enter an item description.')
        return false
      }
      if (!item.date) {
        notifyWarning('Please enter a date for each settlement item.')
        return false
      }
      if (!item.amount || item.amount <= 0) {
        notifyWarning('Amount must be greater than 0 for each settlement item.')
        return false
      }
    }
  } else if (isDar.value) {
    if (!form.value.darAssetClass) {
      notifyWarning('Asset class required')
      return false
    }
    if (!form.value.darCostOrig || Number(form.value.darCostOrig) <= 0) {
      notifyWarning('Cost (Original Cost) must be greater than 0.')
      return false
    }
  } else if (isCompareForm.value) {
    if (!String(form.value.compareProcurementComment || '').trim()) {
      notifyWarning('Procurement Comment required')
      return false
    }
    if (!compareVendors.value.some((v) => v.vendorName)) {
      notifyWarning('Price Comparison: Please enter at least one vendor name.')
      return false
    }
    const compareRowHasInput = (item) =>
      Boolean(item.itemCode || item.description || item.quantity || item.currentPrice)
    if (!compareItems.value.some(compareRowHasInput)) {
      notifyWarning('Price Comparison: Please enter at least one item.')
      return false
    }
    for (const [index, item] of compareItems.value.entries()) {
      if (!compareRowHasInput(item)) continue
      const rowNo = index + 1
      if (!item.description) {
        notifyWarning(`Price Comparison row ${rowNo}: Description is required.`)
        return false
      }
      if (!item.unit) {
        notifyWarning(`Price Comparison row ${rowNo}: Unit is required.`)
        return false
      }
      if (!item.quantity || Number(item.quantity) <= 0) {
        notifyWarning(`Price Comparison row ${rowNo}: Qty must be greater than 0.`)
        return false
      }
      if (!item.currentPrice || Number(item.currentPrice) <= 0) {
        notifyWarning(`Price Comparison row ${rowNo}: Current Price is required.`)
        return false
      }
      const filledVendorPrices = item.prices.filter((p) => Number(p.price) > 0).length
      if (filledVendorPrices < 2) {
        notifyWarning(`Price Comparison row ${rowNo}: Please enter Price from at least 2 vendors.`)
        return false
      }
    }
  } else if (isPettyCashSettlement.value) {
    if (pettyCashSettlementTotals.value.netAmount <= 0) {
      notifyWarning('Please enter at least one expense amount.')
      return false
    }
    if (
      pettyCashSettlementBudget.value != null &&
      pettyCashSettlementTotals.value.netAmount > pettyCashSettlementBudget.value + 0.01
    ) {
      notifyWarning(
        `Total (${formatNumber(
          pettyCashSettlementTotals.value.netAmount
        )}) exceeds the department budget (${formatNumber(pettyCashSettlementBudget.value)}).`
      )
      return false
    }
    const attachedFilesTotal = attachments.value.reduce(
      (sum, attachment) => sum + (attachment.file ? attachment.file.size : 0),
      0
    )
    if (attachedFilesTotal > MAX_ATTACHMENT_SIZE) {
      notifyWarning('Combined size of all attached files must not exceed 10 MB.')
      return false
    }
  } else if (isFreeForm.value) {
    // Items are optional for Free Form.
    const attachedFilesTotal = attachments.value.reduce(
      (sum, attachment) => sum + (attachment.file ? attachment.file.size : 0),
      0
    )
    if (attachedFilesTotal > MAX_ATTACHMENT_SIZE) {
      notifyWarning('Combined size of all attached files must not exceed 10 MB.')
      return false
    }
  } else {
    for (const item of items.value) {
      if (!item.desc) {
        notifyWarning('Please enter an item description.')
        return false
      }
      if (!item.qty || item.qty <= 0) {
        notifyWarning('Qty must be greater than 0.')
        return false
      }
      if (!item.price || item.price <= 0) {
        notifyWarning('Price must be greater than 0.')
        return false
      }
    }
  }

  if (!isDar.value && !isCompareForm.value && !isFreeForm.value) {
    const hasValidCostSheet = costSheetRows.value.some((r) => r.costCenterId)
    if (!hasValidCostSheet) {
      notifyWarning('Cost Sheet: Please select at least one Service Type.')
      return false
    }
    const costSheetFormTotal = isAdvanceSettlement.value
      ? Number(form.value.advSettExpenses || 0)
      : isPettyCashSettlement.value
      ? pettyCashSettlementTotals.value.netAmount
      : vatSummary.value.totalAmount
    if (Math.abs(costSheetTotal.value - costSheetFormTotal) > 0.01) {
      notifyWarning(
        `Cost Sheet total (${formatNumber(
          costSheetTotal.value
        )}) must match the Form total (${formatNumber(costSheetFormTotal)}).`
      )
      return false
    }
  }

  return true
}

const editDoc = async (row) => {
  try {
    if (row.DocStatus !== 'Draft') {
      notifyWarning('Only Draft document can be edited')
      return
    }

    const data = await fetchJson(`${API_BASE}/api/approvals/${row.Id}`)
    detailData.value = data
    vatRate.value = Number(data.VatRate ?? vatRate.value)
    form.value = mapDataToForm(data)
    const docTypeName =
      docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType ||
      data.DocType ||
      ''
    if (resolveTemplateKey(docTypeName) === 'advancesettlement') {
      settlementItems.value = (data.Items || []).map((item) => createSettlementItem(item))
      if (settlementItems.value.length === 0) settlementItems.value = [createSettlementItem()]
    } else {
      items.value = (data.Items || []).map((item) => createItem(item))
      if (items.value.length === 0) items.value = [createItem()]
    }
    attachments.value = editableAttachmentsFromRecord(data, {
      isFreeForm: isFreeForm.value,
      isPettyCashSettlement: isPettyCashSettlement.value,
      docTypeId: Number(form.value.docType),
    })
    selectedId.value = row.Id
    requestKey.value = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`
    lockedDocType.value =
      displayApproveStatus(data.ApproveStatus) === 'Returned' ? form.value.docType : null
    isDetailMode.value = false
    modalStep.value = 'form'
    activeTab.value = 'form'
    showModal.value = true
    loadCostSheetMasterData()
    loadApprovalCostSheet(row.Id)
    loadApprovalCompareData(row.Id)
    loadApprovalPettyCashSettlementItems(row.Id)
    resetFreeFormState()
    if (isFreeForm.value) {
      freeFormDetailsEditor.value?.setEditable(true)
      freeFormDetailsEditor.value?.commands.setContent(form.value.freeFormDetails || '')
      loadFreeFormData(row.Id)
    }
    if (form.value.compareFormRefNo) verifyCompareFormRef()
  } catch (err) {
    console.error(err)
    if (handleAuthError(err)) return
    notifyError('Failed to load data.')
  }
}

const submitForm = async (action) => {
  if (submitting.value) return
  if (!canCreate.value) {
    notifyWarning('Only Requester role can create or edit documents')
    return
  }

  try {
    if (!validateForm()) return
  } catch (err) {
    console.error('Validation failed unexpectedly:', err)
    notifyError(err.message || 'Validation failed unexpectedly.')
    return
  }

  submitting.value = true
  let savedApprovalId = selectedId.value || null
  let missingApprovers = []
  try {
    const confirmed = await runConfirmedAction(
      {
        confirmMessage:
          action === 'draft' ? 'Save this document as draft?' : 'Save and submit this document?',
        confirmOptions: {
          confirmLabel: action === 'draft' ? 'Save Draft' : 'Submit',
        },
        loadingMessage: action === 'draft' ? 'Saving draft...' : 'Submitting document...',
      },
      async () => {
        const user = authStore.user
        const formData = new FormData()
        formData.append(
          'DocType',
          isReturnedEdit.value ? lockedDocType.value || form.value.docType : form.value.docType
        )
        formData.append('Country', form.value.country)
        formData.append('Company', form.value.company)
        formData.append('BusinessUnit', form.value.businessUnit)
        formData.append('Department', form.value.department)
        formData.append(
          'ProjectTitle',
          isCompareForm.value
            ? compareItems.value.find((item) => item.description)?.description || ''
            : isFreeForm.value
            ? form.value.freeFormSubject
            : isPettyCashSettlement.value
            ? pettyCashSettlementProjectTitle.value
            : form.value.projectTitle
        )

        const [dd, mm, yyyy] = form.value.dateRequest.split('-')
        formData.append('RequestDate', `${yyyy}-${mm}-${dd}`)
        if (!isCompareForm.value && !isFreeForm.value && !isPettyCashSettlement.value) {
          if (isPettyCash.value || isAdvanceSettlement.value) {
            formData.append('BankInfo', form.value.bankAccountNo || '')
          } else {
            formData.append('VendorName', form.value.vendorName || '')
          }
        }
        if (isNoncap.value) {
          formData.append(
            'NoncapMeta',
            JSON.stringify({
              supportJCS: form.value.noncapSupportJCS,
              supportOther: form.value.noncapSupportOther,
              supportOtherText: form.value.noncapSupportOtherText || '',
              docPriceComparison: form.value.noncapDocPriceComparison,
              docQuotation: form.value.noncapDocQuotation,
              docSpecSheet: form.value.noncapDocSpecSheet,
              docOther: form.value.noncapDocOther,
              docOtherText: form.value.noncapDocOtherText || '',
              compareFormRefNo: form.value.compareFormRefNo || '',
            })
          )
        }
        if (isCar.value || isLar.value) {
          formData.append(
            'AdvanceMeta',
            JSON.stringify({
              compareFormRefNo: form.value.compareFormRefNo || '',
              ...(isLar.value
                ? {
                    leasePeriodValue: form.value.leasePeriodValue || '',
                    leasePeriodUnit: form.value.leasePeriodUnit || '',
                  }
                : {}),
            })
          )
        }
        if (isAdvance.value) {
          formData.append(
            'AdvanceMeta',
            JSON.stringify({
              needDate: form.value.advanceNeedDate || '',
            })
          )
        }
        if (isDar.value) {
          formData.append(
            'AdvanceMeta',
            JSON.stringify({
              darCostOrig: Number(form.value.darCostOrig) || 0,
              darCostReval: Number(form.value.darCostReval) || 0,
              darAdOrig: Number(form.value.darAdOrig) || 0,
              darAdReval: Number(form.value.darAdReval) || 0,
              darAssetClass: form.value.darAssetClass || '',
              darEstimatedLife: form.value.darEstimatedLife || '',
              darCapital: Number(form.value.darCapital) || 0,
              darLease: Number(form.value.darLease) || 0,
              compareFormRefNo: form.value.compareFormRefNo || '',
            })
          )
        }
        if (isAdvanceSettlement.value) {
          formData.append(
            'AdvanceMeta',
            JSON.stringify({
              refNo: form.value.advSettRefNo || '',
              advancedAmount: Number(form.value.advSettAdvancedAmount) || 0,
              expenses: Number(form.value.advSettExpenses) || 0,
            })
          )
        }
        if (isCompareForm.value) {
          formData.append(
            'CompareMeta',
            JSON.stringify({
              category: form.value.compareCategory || '',
              currency: form.value.compareCurrency || '',
              procurementComment: form.value.compareProcurementComment || '',
            })
          )
        }
        if (isFreeForm.value) {
          formData.append(
            'FreeFormMeta',
            JSON.stringify({
              urgency: form.value.freeFormUrgency || 'normal',
              subject: form.value.freeFormSubject || '',
              to: form.value.freeFormTo || '',
              details: DOMPurify.sanitize(freeFormDetailsEditor.value?.getHTML() || ''),
            })
          )
          formData.append('FreeFormApprovers', JSON.stringify(manualApprovers.value))
        }

        if (selectedId.value) {
          formData.append('ModifiedBy', user.employee_id)
        } else {
          formData.append('CreatedBy', user.employee_id)
        }

        formData.append('Action', action)
        if (isDar.value) {
          formData.append('SubTotalAmount', darNbvBal.value)
          formData.append('VatRate', 0)
          formData.append('VatAmount', 0)
          formData.append('Amount', darNbvBal.value)
          formData.append('Items', JSON.stringify([]))
        } else if (isAdvanceSettlement.value) {
          const expAmt = Number(form.value.advSettExpenses) || 0
          formData.append('SubTotalAmount', expAmt)
          formData.append('VatRate', 0)
          formData.append('VatAmount', 0)
          formData.append('Amount', expAmt)
          formData.append(
            'Items',
            JSON.stringify(
              settlementItems.value.map((item) => ({
                ItemDescription: item.desc,
                ItemDate: item.date,
                Qty: 1,
                Price: Number(item.amount || 0),
                TaxType: item.taxType,
              }))
            )
          )
        } else if (isCompareForm.value) {
          formData.append('SubTotalAmount', 0)
          formData.append('VatRate', 0)
          formData.append('VatAmount', 0)
          formData.append('Amount', 0)
          formData.append('Items', JSON.stringify([]))
        } else if (isFreeForm.value) {
          const filledItems = items.value.filter((item) => item.desc)
          formData.append('SubTotalAmount', vatSummary.value.subTotalAmount)
          formData.append('VatRate', vatSummary.value.vatRate)
          formData.append('VatAmount', vatSummary.value.vatAmount)
          formData.append('Amount', vatSummary.value.totalAmount)
          formData.append(
            'Items',
            JSON.stringify(
              filledItems.map((item) => ({
                ItemDescription: item.desc,
                Qty: Number(item.qty || 0),
                Price: Number(item.price || 0),
                Unit: item.unit || '',
                Remark: item.remark || '',
                TaxType: item.taxType || 'NONE',
              }))
            )
          )
        } else if (isPettyCashSettlement.value) {
          // The real per-row data (categories, VAT/WHT breakdown) is saved separately to the
          // dedicated pettycash-settlement-items endpoint after this main save succeeds (see
          // below). The server always recomputes Amount/SubTotalAmount/VatAmount from the
          // generic Items array (never trusts these top-level fields), and that recomputed
          // value also drives workflow amount-tier routing - so a single synthetic row carrying
          // the already-netted total is submitted here, exactly like Advance Settlement does.
          const netTotal = pettyCashSettlementTotals.value.netAmount
          formData.append('SubTotalAmount', netTotal)
          formData.append('VatRate', 0)
          formData.append('VatAmount', 0)
          formData.append('Amount', netTotal)
          formData.append(
            'Items',
            JSON.stringify([
              {
                ItemDescription: 'Petty Cash Settlement',
                Qty: 1,
                Price: netTotal,
                TaxType: 'NONE',
              },
            ])
          )
        } else {
          formData.append('SubTotalAmount', vatSummary.value.subTotalAmount)
          formData.append('VatRate', vatSummary.value.vatRate)
          formData.append('VatAmount', vatSummary.value.vatAmount)
          formData.append('Amount', vatSummary.value.totalAmount)
          formData.append(
            'Items',
            JSON.stringify(
              items.value.map((item) => ({
                ItemDescription: item.desc,
                Qty: Number(item.qty || 0),
                Price: Number(item.price || 0),
                Unit: '',
                TaxType: item.taxType,
              }))
            )
          )
        }
        formData.append('ClientRequestKey', requestKey.value)

        const attachmentNames = attachments.value.map((attachment) => attachment.name || '')
        formData.append('AttachmentNames', JSON.stringify(attachmentNames))
        attachmentNames.forEach((name, index) => {
          formData.append(`File${index + 1}`, name)
        })

        const uploadSlots = []
        attachments.value.forEach((attachment, index) => {
          if (attachment.file) {
            formData.append('files', attachment.file, attachment.name || attachment.file.name)
            uploadSlots.push(index + 1)
          }
        })
        formData.append('AttachmentUploadSlots', JSON.stringify(uploadSlots))

        const url = selectedId.value
          ? `${API_BASE}/api/approvals/update/${selectedId.value}`
          : `${API_BASE}/api/approvals/add`
        const method = selectedId.value ? 'PUT' : 'POST'
        const saveResult = await fetchJson(url, { method, body: formData })
        missingApprovers = Array.isArray(saveResult?.missingApprovers) ? saveResult.missingApprovers : []
        if (!selectedId.value) {
          savedApprovalId = saveResult?.id || saveResult?.Id || null
        }
      }
    )
    if (!confirmed.confirmed) return
    if (!isDar.value && !isCompareForm.value && !isFreeForm.value && savedApprovalId) {
      try {
        await saveCostSheetData(savedApprovalId)
      } catch (err) {
        console.error('Cost sheet save failed:', err)
        notifyError('Cost sheet could not be saved: ' + (err.message || 'Unknown error'))
      }
    }
    if (isCompareForm.value && savedApprovalId) {
      try {
        await saveCompareData(savedApprovalId)
      } catch (err) {
        console.error('Price comparison save failed:', err)
        notifyError('Price comparison could not be saved: ' + (err.message || 'Unknown error'))
      }
    }
    if (isPettyCashSettlement.value && savedApprovalId) {
      try {
        await savePettyCashSettlementItems(savedApprovalId)
      } catch (err) {
        console.error('Petty Cash Settlement items save failed:', err)
        notifyError(
          'Petty Cash Settlement items could not be saved: ' + (err.message || 'Unknown error')
        )
      }
    }
    if (isFreeForm.value && savedApprovalId) {
      try {
        await saveFreeFormData(savedApprovalId)
      } catch (err) {
        console.error('Free Form data save failed:', err)
        notifyError('Free Form data could not be saved: ' + (err.message || 'Unknown error'))
      }
    }
    notifySuccess(
      action === 'draft' ? 'Draft saved successfully.' : 'Saved and submitted successfully.'
    )
    if (action !== 'draft' && missingApprovers.length) {
      notifyWarning(
        'Submitted, but these approval steps were skipped because no active user is assigned to the role: ' +
          missingApprovers.map((m) => m.stepName + ' (' + m.roleName + ')').join(', ') +
          '. Please ask an administrator to assign a user, then resubmit.'
      )
    }
    await loadData()
    closeModal()
  } catch (err) {
    console.error(err)
    if (handleAuthError(err)) return
    notifyError(err.message || 'An unexpected error occurred.')
  } finally {
    submitting.value = false
  }
}

const deleteDoc = async (row) => {
  if (row.DocStatus !== 'Draft') {
    notifyWarning('Only Draft document can be deleted')
    return
  }
  try {
    const confirmed = await runConfirmedAction(
      {
        confirmMessage: 'Delete this document?',
        confirmOptions: { confirmLabel: 'Delete' },
        loadingMessage: 'Deleting document...',
      },
      () => fetchJson(`${API_BASE}/api/approvals/${row.Id}`, { method: 'DELETE' })
    )
    if (!confirmed.confirmed) return
    notifySuccess('Delete completed')
    await loadData()
  } catch (err) {
    console.error(err)
    if (handleAuthError(err)) return
    notifyError(err.message)
  }
}

const openDetail = async (row) => {
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/${row.Id}`)
    detailData.value = data
    vatRate.value = Number(data.VatRate ?? vatRate.value)
    form.value = mapDataToForm(data)
    const docTypeName =
      docTypes.value.find((dt) => dt.Id === Number(form.value.docType))?.DocType ||
      data.DocType ||
      ''
    if (resolveTemplateKey(docTypeName) === 'advancesettlement') {
      settlementItems.value = (data.Items || []).map((item) => createSettlementItem(item))
      if (settlementItems.value.length === 0) settlementItems.value = [createSettlementItem()]
    } else {
      items.value = (data.Items || []).map((item) => createItem(item))
      if (items.value.length === 0) items.value = [createItem()]
    }
    selectedId.value = row.Id
    isDetailMode.value = true
    modalStep.value = 'form'
    activeTab.value = 'form'
    showModal.value = true
    loadCostSheetMasterData()
    loadApprovalCostSheet(row.Id)
    loadApprovalCompareData(row.Id)
    loadApprovalPettyCashSettlementItems(row.Id)
    resetFreeFormState()
    if (isFreeForm.value) {
      freeFormDetailsEditor.value?.commands.setContent(form.value.freeFormDetails || '')
      freeFormDetailsEditor.value?.setEditable(false)
      loadFreeFormData(row.Id)
    }
  } catch (err) {
    console.error(err)
    if (handleAuthError(err)) return
    notifyError('Failed to load data.')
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

  const completedCount = visibleSteps.filter((step) =>
    ['CREATED', 'APPROVED'].includes(step.status)
  ).length
  const progress = Math.max(0, Math.min(100, (completedCount / (visibleSteps.length - 1)) * 100))
  return {
    background: `linear-gradient(90deg, #178f43 0%, #178f43 ${progress}%, #c4d9ea ${progress}%, #c4d9ea 100%)`,
  }
}

const flowApprover = (step) => step.ApproverName || step.ApproverUsername || step.status || '-'

onMounted(async () => {
  if (!authStore.user) {
    router.replace('/')
    return
  }

  await loadDocTypes()
  await loadTemplates()
  await loadVatRate()
  await loadStatusOptions()
  await loadData()
  loadCostSheetMasterData()
  loadPettyCashSettlementCategories()
  loadPettyCashSettlementBudget()
  loadAllUsers()

  const createType = route.query.createType
  if (createType && canCreate.value) {
    router.replace({ path: '/approvals' })
    openModal(createType)
  }
})
</script>

<style scoped>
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
.page-actions {
  display: flex;
  align-items: flex-start;
  gap: 12px;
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
.refresh-btn {
  border: none;
  border-radius: 10px;
  padding: 10px 16px;
  background: #178f43;
  color: #fff;
  cursor: pointer;
  font-weight: 600;
}
.refresh-btn:disabled {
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
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 10px;
}
.summary-card {
  background: #fff;
  border: 1px solid #dce7df;
  border-radius: 16px;
  box-shadow: 0 14px 32px rgba(23, 143, 67, 0.08);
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
  background: #fff;
  border: 1px solid #dce7df;
  border-radius: 16px;
  box-shadow: 0 14px 32px rgba(23, 143, 67, 0.08);
  padding: 16px 20px;
  width: min(100%, 1240px);
  align-self: flex-end;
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
  width: min(96vw, 1320px);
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
.modal-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.modal-title {
  font-size: 20px;
  font-weight: 700;
}
.back-step-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1.5px solid #b5cfc0;
  border-radius: 8px;
  background: #fff;
  color: #1f5130;
  cursor: pointer;
  font-size: 17px;
  font-weight: 700;
  flex-shrink: 0;
  transition: background 0.15s, border-color 0.15s;
}
.back-step-btn:hover {
  background: #d6efdf;
  border-color: #1a8f45;
}
.noncap-section {
  border: 1px solid #dde8e2;
  border-radius: 10px;
  padding: 14px 18px;
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: #f8fbf9;
}
.noncap-check-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
}
.noncap-row-label {
  width: 100%;
  font-size: 13.5px;
  font-weight: 600;
  color: #244131;
  margin-bottom: 2px;
}
.noncap-check-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  color: #2d4a38;
  cursor: pointer;
  user-select: none;
}
.noncap-check-item input[type='checkbox'] {
  width: 15px;
  height: 15px;
  accent-color: #1a8f45;
  cursor: pointer;
}
.noncap-other-input {
  border: 1px solid #b5cfc0;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 13px;
  width: 180px;
  outline: none;
  background: #fff;
}
.noncap-other-input:disabled {
  background: #f0f4f2;
  color: #aaa;
  cursor: not-allowed;
}
.noncap-other-input:focus {
  border-color: #1a8f45;
}
.noncap-ro-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13.5px;
  color: #7a9a87;
}
.noncap-ro-item.active {
  color: #1a5c34;
  font-weight: 500;
}
.noncap-ro-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 15px;
  height: 15px;
  border: 1.5px solid #b5cfc0;
  border-radius: 3px;
  font-size: 11px;
  line-height: 1;
  color: #1a8f45;
  background: #fff;
  flex-shrink: 0;
}
.noncap-ro-item.active .noncap-ro-box {
  border-color: #1a8f45;
  background: #e8f7ee;
}
.noncap-ro-text {
  border-bottom: 1px solid #7a9a87;
  padding-bottom: 1px;
  font-style: italic;
  color: #2d4a38;
}
.picker-body {
  padding: 28px 24px;
}
.picker-empty {
  text-align: center;
  color: #5d6f64;
  padding: 32px;
}
.picker-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.picker-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 28px 16px;
  background: #fff;
  border: 2px solid #e0e8e3;
  border-radius: 12px;
  cursor: pointer;
  text-align: center;
  transition: border-color 0.18s, box-shadow 0.18s, transform 0.14s;
}
.picker-card:hover {
  border-color: #1a8f45;
  box-shadow: 0 4px 16px rgba(26, 143, 69, 0.12);
  transform: translateY(-2px);
}
.picker-card-disabled {
  cursor: not-allowed;
  opacity: 0.5;
  filter: grayscale(0.6);
}
.picker-card-disabled:hover {
  border-color: #e0e8e3;
  box-shadow: none;
  transform: none;
}
.picker-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: #e8f5ee;
  border-radius: 12px;
  color: #1a8f45;
}
.picker-icon svg {
  width: 26px;
  height: 26px;
  fill: currentColor;
}
.picker-name {
  font-size: 15px;
  font-weight: 700;
  color: #1f5130;
  line-height: 1.2;
}
.picker-desc {
  font-size: 12px;
  color: #5d6f64;
  line-height: 1.4;
}
.close-btn {
  border: none;
  background: transparent;
  cursor: pointer;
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
.doc-type-badge {
  display: inline-block;
  background: #e8f5ee;
  color: #1a5c34;
  border: 1.5px solid #a8d5b8;
  border-radius: 20px;
  padding: 4px 18px;
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.03em;
}
.radio-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 20px;
  border: 1px solid #cfd8d4;
  background: #ffffff;
  font-size: 13px;
  cursor: pointer;
}
.radio-pill.active {
  border-color: #9bc8ab;
  box-shadow: inset 0 0 0 1px #d6e9dc;
}
.radio-pill.disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
.radio-pill input[type='radio'] {
  accent-color: #2e7d32;
}
.template-picker {
  display: grid;
  grid-template-columns: 130px minmax(260px, 420px) minmax(0, 1fr);
  gap: 12px;
  align-items: center;
  margin: 0 0 18px;
}
.template-picker label {
  font-weight: 600;
  font-size: 14px;
  color: #214332;
}
.template-picker select {
  height: 36px;
  padding: 0 12px;
  border: 1px solid #cfd8d4;
  border-radius: 8px;
  background: #fff;
  font-size: 13px;
}
.template-hint {
  color: #6c7d75;
  font-size: 13px;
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
.req {
  color: #dc2626;
}
.form-row input {
  flex: 1;
  height: 32px;
  padding: 6px 10px;
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  font-size: 13px;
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
}
.item-section,
.attach-section,
.history-section,
.flow-section {
  margin-top: 22px;
}

/* Free Form */
.freeform-header-section,
.freeform-approver-section {
  margin: 22px 0;
  padding: 18px 20px;
  border: 1px solid #e0e8e3;
  border-radius: 8px;
  background: #fafcfb;
}
.freeform-header-section .form-row,
.freeform-approver-section .form-row {
  margin-bottom: 14px;
}
.freeform-header-section .form-row:last-child,
.freeform-approver-section .form-row:last-child {
  margin-bottom: 0;
}
.freeform-header-section .form-row > label,
.freeform-approver-section .form-row > label {
  flex-shrink: 0;
}
.freeform-header-section .form-row > input,
.freeform-header-section .freeform-search-block {
  max-width: 760px;
}
.freeform-section-title {
  margin: 0 0 16px;
  font-size: 14px;
  font-weight: 700;
  color: #1f5130;
}
.freeform-approver-section .freeform-section-title:not(:first-child) {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #e0e8e3;
}
.freeform-urgency-options {
  display: flex;
  gap: 28px;
  align-items: center;
}
/* Higher specificity than the global ".form-row label" rule (160px/right-aligned),
   which would otherwise also match these nested radio labels. */
.freeform-urgency-options .freeform-radio {
  width: auto;
  text-align: left;
  font-weight: 400;
  margin-right: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}
.freeform-radio input[type='radio'] {
  width: 15px;
  height: 15px;
  flex: none;
  accent-color: #1a8f45;
  cursor: pointer;
}
.freeform-cc-row {
  align-items: flex-start;
}
.freeform-cc-row > label {
  padding-top: 8px;
}
.freeform-search-block {
  position: relative;
  width: 100%;
}
.freeform-search-block > input {
  width: 100%;
}
.freeform-combobox {
  position: relative;
  width: 100%;
  margin-bottom: 8px;
}
.freeform-combobox input {
  width: 100%;
  height: 32px;
  padding: 6px 10px;
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  font-size: 13px;
  box-sizing: border-box;
}
.freeform-search-results-empty {
  position: absolute;
  z-index: 20;
  top: 100%;
  left: 0;
  right: 0;
  margin: 2px 0 0;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
}
.freeform-search-results {
  position: absolute;
  z-index: 20;
  top: 100%;
  left: 0;
  right: 0;
  max-height: 220px;
  overflow-y: auto;
  margin: 2px 0 0;
  padding: 4px 0;
  list-style: none;
  background: #fff;
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
}
.freeform-search-results li {
  padding: 8px 12px;
  font-size: 13px;
  cursor: pointer;
}
.freeform-search-results li:hover {
  background: #e6f2eb;
}
.freeform-search-email {
  color: #5d6f64;
  font-size: 12px;
}
.freeform-empty-hint {
  margin: 4px 0 0;
  font-size: 13px;
  color: #9aa8a1;
  font-style: italic;
}
.freeform-picked-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}
.freeform-picked-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #cfe4d8;
  border-radius: 6px;
  background: #f2f8f4;
  font-size: 13px;
  min-height: 32px;
  box-sizing: border-box;
}
.freeform-picked-num {
  color: #1f5130;
  font-weight: 700;
  flex-shrink: 0;
}
.freeform-picked-info {
  color: #1f5130;
  font-weight: 600;
  flex: 1;
}
.freeform-auto-field {
  background: #f0f2f1;
  color: #9aa8a1;
  font-style: italic;
}
.freeform-editor-toolbar {
  display: flex;
  gap: 6px;
  margin-bottom: 6px;
}
.freeform-editor-toolbar button {
  min-width: 32px;
  padding: 4px 8px;
  border: 1px solid #cfd8d4;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
}
.freeform-editor-toolbar button.active {
  background: #244131;
  color: #fff;
  border-color: #244131;
}
.freeform-rich-editor-wrap {
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  min-height: 120px;
  padding: 8px 10px;
}
.freeform-rich-editor-wrap :deep(.freeform-rich-editor) {
  min-height: 100px;
  outline: none;
  font-size: 13px;
}
.freeform-rich-editor-wrap :deep(p) {
  margin: 0 0 6px;
}
.attach-hint {
  font-weight: 400;
  font-size: 12px;
  color: #5d6f64;
  margin-left: 6px;
}
/* Settlement summary */
.settl-summary {
  display: grid;
  grid-template-columns: 2.5fr 1.5fr 1.5fr 2fr;
  margin-top: 12px;
  border: 1px solid #cde0d4;
  border-radius: 6px;
  overflow: hidden;
  margin-bottom: 12px;
  background: #f8faf9;
}
.settl-summary-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-right: 1px solid #cde0d4;
  padding: 7px 12px;
}
.settl-summary-row:last-child {
  border-right: none;
}
.settl-summary-row label {
  font-weight: 700;
  font-size: 11px;
  color: #555;
  white-space: nowrap;
  margin-bottom: 1px;
}
.settl-summary-row input {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #ccc;
  border-radius: 4px;
  padding: 4px 8px;
  font-size: 13px;
  background: #fff;
}
.settl-lbl-adv {
  color: #1a6b3c !important;
}
.settl-lbl-exp {
  color: #b55a00 !important;
}
.settl-lbl-ret {
  color: #0055a5 !important;
}
.settl-computed {
  background: #eef6f1 !important;
  font-weight: 600;
}
.settl-disabled {
  background: #e9ecef !important;
  color: #6c757d !important;
  cursor: not-allowed;
}
.settl-ref-select {
  width: 100%;
  box-sizing: border-box;
  padding: 4px 6px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 13px;
}
.settl-ref-text {
  font-weight: 600;
  font-size: 13px;
  padding: 4px 0;
}
.compare-ref-row {
  align-items: flex-start;
}
.lease-period-inputs {
  display: flex;
  gap: 8px;
  flex: 1;
}
.lease-period-inputs input {
  flex: 1;
  min-width: 0;
}
.lease-period-inputs select {
  width: 110px;
}
.compare-ref-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}
.copy-field {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
}
.compare-ref-link {
  color: #1a6fd6;
  text-decoration: underline;
  cursor: pointer;
}
.compare-ref-link:hover {
  color: #0b4aa0;
}
.compare-ref-hint {
  font-size: 12px;
  color: #5d6f64;
}
.compare-ref-hint.valid {
  color: #1a8f45;
  font-weight: 600;
}
.compare-ref-hint.invalid {
  color: #dc2626;
}
.settl-table th {
  font-size: 11px !important;
}
/* DAR cost table */
.dar-cost-table {
  width: 100%;
  border-collapse: collapse;
}
.dar-cost-table th {
  background: #dce8e0;
  font-size: 12px;
  font-weight: 700;
  padding: 6px 10px;
  border: 1px solid #c0d6c8;
}
.dar-cost-table td {
  border: 1px solid #d0ddd5;
  padding: 5px 10px;
  vertical-align: middle;
  font-size: 13px;
}
.dar-cost-table input {
  width: 100%;
  box-sizing: border-box;
}
.dar-row-lbl {
  font-weight: 700;
  white-space: nowrap;
  text-align: right;
}
.dar-nbv-row td {
  border-top: 2px solid #6a9e80 !important;
  background: #f3f8f5;
}
.dar-proj-desc-head {
  background: #dce8e0 !important;
}
.dar-capital-head {
  background: #d4eadb !important;
  font-size: 11px !important;
}
.dar-lease-head {
  background: #d4eadb !important;
  font-size: 11px !important;
}
.dar-expense-head {
  background: #f0f0f0 !important;
  font-size: 10px !important;
  color: #888;
}
.dar-ref-only {
  font-size: 9px;
  font-weight: 400;
  display: block;
}
.pcs-fixed-label {
  font-weight: 600;
}
.pcs-fixed-label-en {
  font-size: 11px;
  color: #5d6f64;
}
.dar-computed {
  background: #f5f8f6 !important;
  color: #222;
  cursor: default;
}
.dar-item-row td {
  padding: 6px 10px;
  min-height: 32px;
}
.dar-spacer td {
  height: 22px;
  border: 1px solid #d0ddd5;
  background: #fff;
}
.dar-totals-row td {
  border-top: 2px solid #b0c8b8 !important;
  background: #f3f8f5;
}
.dar-totals-row .fw-bold {
  text-align: right;
  padding-right: 8px;
}
.vat-check {
  display: flex;
  align-items: center;
  gap: 4px;
  justify-content: center;
}
.vat-check input[type='checkbox'] {
  cursor: pointer;
  width: 18px;
  height: 18px;
}
.vat-amt {
  font-size: 11px;
  color: #555;
}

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
.item-table input {
  width: 100%;
  height: 30px;
  padding: 4px 8px;
  border: 1px solid #cfd8d4;
  border-radius: 4px;
  font-size: 13px;
}
.item-table tfoot td {
  border: 1px solid #d6e4dc;
  padding: 10px;
  font-weight: 600;
  background: #f4f8f6;
}
.text-right-input {
  text-align: right;
}
.text-right-amount {
  text-align: right;
  padding-right: 12px;
  font-variant-numeric: tabular-nums;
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
.btn-add,
.btn-remove {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 1px solid #cfd8d4;
  background: #ffffff;
  font-weight: 600;
  cursor: pointer;
}
/* Unconditional (not just for empty rows): this cell only ever shows the
   +/- buttons, which already draw their own visible box via .btn-add /
   .btn-remove, so the surrounding <td> itself never needs a border - avoids
   depending on border-collapse edge-priority rules entirely. */
.pcs-row-actions {
  display: flex;
  gap: 4px;
  justify-content: center;
  border-style: hidden !important;
  background: transparent !important;
}
.pcs-budget-cell {
  color: #178f43;
}
.pcs-budget-over {
  color: #dc2626;
  font-weight: 700;
}
.pcs-budget-cap {
  margin-left: 4px;
  font-size: 11px;
  font-weight: 400;
  color: #5a7a6b;
  white-space: nowrap;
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
.hidden-input {
  display: none;
}
.btn-upload {
  background: #2ecc71;
  border: none;
  padding: 6px 14px;
  border-radius: 20px;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
.file-display {
  flex: 1;
  font-size: 13px;
}
.file-placeholder {
  color: #9aa5a0;
}
.file-name {
  color: #2e7d32;
  font-weight: 500;
}
.btn-clear {
  background: #f8d7da;
  border: 1px solid #f5c2c7;
  color: #c0392b;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 12px;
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
.red {
  background: #e74c3c;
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
  min-width: 1040px;
  border-collapse: collapse;
}
.modern-table thead {
  background: #2e7d32;
  color: white;
}
.modern-table th {
  padding: 12px;
  font-size: 13px;
  cursor: pointer;
  user-select: none;
}
.modern-table td {
  padding: 10px 12px;
  font-size: 13px;
  border-top: 1px solid #e6ece9;
}
.modern-table th:first-child,
.modern-table td:first-child {
  width: 150px;
  min-width: 150px;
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
.action-col {
  text-align: center;
}
.icon-btn {
  border: none;
  border-radius: 8px;
  font-size: 12px;
  cursor: pointer;
  margin: 0 4px;
  padding: 6px 10px;
}
.edit-btn {
  background: #e3f2fd;
}
.delete-btn {
  background: #fdecea;
}
.report-btn {
  width: 32px;
  height: 32px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #e8f5ee;
  color: #178f43;
  border: 1px solid #bfe2ca;
  vertical-align: middle;
}
.report-btn:hover {
  background: #d7efdf;
}
.icon-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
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
    align-self: stretch;
  }
  .inline-field {
    grid-template-columns: 80px minmax(0, 1fr);
  }
  .form-row label {
    width: 130px;
  }
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 900px) {
  .picker-grid {
    grid-template-columns: repeat(2, 1fr);
  }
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
  .picker-grid {
    grid-template-columns: 1fr;
  }
  .picker-card {
    flex-direction: row;
    text-align: left;
    padding: 16px;
    gap: 14px;
  }
  .picker-icon {
    flex-shrink: 0;
  }
  .picker-name,
  .picker-desc {
    text-align: left;
  }
  .search-section {
    padding: 14px 16px;
  }
  .summary-grid {
    grid-template-columns: 1fr;
  }
  .inline-field,
  .form-row,
  .template-picker {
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

/* ── Tab bar ──────────────────────────────────────────────────────────── */
.tab-bar {
  display: flex;
  gap: 6px;
  padding: 12px 16px 0;
  margin-bottom: 20px;
  background: #f4f6f5;
  border-bottom: 2px solid #d4e6da;
}
.tab-btn {
  padding: 8px 20px;
  border: none;
  border-radius: 8px 8px 0 0;
  background: #e2ece6;
  color: #4a6658;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
}
.tab-btn:hover {
  background: #cde4d6;
  color: #1a5c34;
}
.tab-btn.active {
  background: #fff;
  color: #1a5c34;
  border-color: #178f43;
  border-bottom-color: #fff;
  position: relative;
  z-index: 1;
}

/* ── Cost Sheet section ───────────────────────────────────────────────── */
.cost-sheet-section {
  padding: 4px 0 0;
}
.cs-table-wrap {
  background: #fff;
  border: 1px solid #d6e4dc;
  border-radius: 10px;
  padding: 18px 20px;
}
.cs-company {
  font-size: 12px;
  color: #5d6f64;
  margin-bottom: 4px;
}
.cs-heading {
  font-size: 18px;
  font-weight: 700;
  color: #1a5c34;
  margin-bottom: 14px;
}
.cs-table {
  width: 100%;
  border-collapse: collapse;
}
.cs-table th {
  background: #cfe4d8;
  padding: 8px 10px;
  font-size: 12px;
  font-weight: 700;
  border: 1px solid #b8d6c4;
}
.cs-table td {
  border: 1px solid #d6e4dc;
  padding: 5px 8px;
  font-size: 13px;
  vertical-align: middle;
}
.cs-table tbody tr:nth-child(even) {
  background: #f6faf8;
}
.cs-table .no-data {
  text-align: center;
  color: #6c7d75;
  padding: 20px;
}
.cs-no-cell {
  color: #7a9a87;
  font-size: 12px;
}
.cs-cc-cell {
  font-weight: 700;
  color: #1a5c34;
}
.cs-select {
  width: 100%;
  height: 34px;
  padding: 0 8px;
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
}
.cs-amount-input {
  width: 100%;
  text-align: right;
  box-sizing: border-box;
  height: 34px;
}
.cs-total-row td {
  background: #f0f7f3;
  border-top: 2px solid #89c8a4;
  font-size: 13px;
  padding: 8px 10px;
}

/* ── Price Comparison section ────────────────────────────────────────── */
.readonly-text {
  padding: 8px 10px;
  border: 1px solid #d6e4dc;
  border-radius: 6px;
  background: #f6faf8;
  font-size: 13px;
  min-height: 18px;
  white-space: pre-wrap;
}
.compare-table {
  margin-top: 10px;
}
.qty-input {
  min-width: 40px;
}
.no-spinner::-webkit-outer-spin-button,
.no-spinner::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.no-spinner {
  -moz-appearance: textfield;
  appearance: textfield;
}
.compare-vendor-head {
  position: relative;
}
.compare-vendor-input {
  width: 100%;
  box-sizing: border-box;
  text-align: center;
  font-weight: 700;
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  padding: 4px 6px;
  margin-bottom: 4px;
}
.compare-vendor-remove {
  width: 20px;
  height: 20px;
  line-height: 1;
  font-size: 12px;
}
</style>
