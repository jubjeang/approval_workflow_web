<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">Template</h2>
          <p class="page-subtitle">
            {{
              canCreateTemplates
                ? 'Create and reuse department request templates.'
                : 'View reusable request templates by document type.'
            }}
          </p>
        </div>
        <div class="page-actions">
          <button class="ghost-btn" type="button" @click="loadData" :disabled="loading || saving">
            Refresh
          </button>
          <button
            v-if="canCreateTemplates"
            class="refresh-btn"
            type="button"
            @click="openCreateModal"
            :disabled="loading || !docTypes.length"
          >
            Create Template
          </button>
        </div>
      </div>

      <div class="search-section">
        <div class="search-grid">
          <div class="search-field keyword-field inline-field">
            <label for="template-search">Search</label>
            <div class="field-control">
              <input
                id="template-search"
                v-model.trim="searchText"
                type="text"
                placeholder="Search template name, document type, description"
                @keyup.enter="applySearch"
              />
            </div>
          </div>
          <div class="search-field inline-field">
            <label for="template-doc-type-filter">Type</label>
            <div class="field-control">
              <select id="template-doc-type-filter" v-model="docTypeFilter">
                <option value="">All</option>
                <option v-for="docType in docTypes" :key="docType.Id" :value="String(docType.Id)">
                  {{ docType.DocType }}
                </option>
              </select>
            </div>
          </div>
          <div class="search-field inline-field">
            <label for="template-status-filter">Status</label>
            <div class="field-control">
              <select id="template-status-filter" v-model="statusFilter">
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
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
            <button class="ghost-btn" type="button" @click="resetFilters">Clear</button>
          </div>
        </div>
      </div>

      <div class="table-wrapper">
        <p v-if="loadError" class="hint-text warn">{{ loadError }}</p>
        <p v-else-if="successMessage" class="hint-text success">{{ successMessage }}</p>
        <table class="modern-table">
          <thead>
            <tr>
              <th>Template Name</th>
              <th>Document Type</th>
              <th>Department</th>
              <th>Description</th>
              <th class="text-center">Items</th>
              <th class="text-right">Subtotal</th>
              <th class="text-right">VAT</th>
              <th class="text-right">Total</th>
              <th>Status</th>
              <th>Updated</th>
              <th class="action-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="11" class="no-data">Loading...</td>
            </tr>
            <tr v-else-if="filteredRows.length === 0">
              <td colspan="11" class="no-data">No templates found</td>
            </tr>
            <tr v-for="row in filteredRows" :key="row.TemplateId">
              <td>
                <strong>{{ row.TemplateName }}</strong>
                <div class="muted clamp">{{ row.ProjectTitle || '-' }}</div>
              </td>
              <td>{{ row.DocType || '-' }}</td>
              <td>{{ row.Department || '-' }}</td>
              <td>{{ row.TemplateDescription || '-' }}</td>
              <td class="text-center">{{ row.ItemCount || 0 }}</td>
              <td class="text-right">{{ formatNumber(row.SubTotalAmount) }}</td>
              <td class="text-right">{{ formatNumber(templateRowVat(row).vatAmount) }}</td>
              <td class="text-right">{{ formatNumber(templateRowVat(row).totalAmount) }}</td>
              <td>
                <span class="status-badge" :class="isActiveTemplate(row) ? 'active' : 'inactive'">
                  {{ isActiveTemplate(row) ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td>{{ formatDateTime(row.ModifiedAt || row.CreatedAt) }}</td>
              <td class="action-col">
                <button class="icon-btn edit-btn" type="button" @click="openEditModal(row)">
                  {{ canEditTemplate(row) ? 'Edit' : 'View' }}
                </button>
                <button
                  v-if="canEditTemplate(row)"
                  class="icon-btn status-btn"
                  type="button"
                  @click="toggleStatus(row)"
                  :disabled="saving"
                >
                  {{ isActiveTemplate(row) ? 'Disable' : 'Enable' }}
                </button>
                <button
                  v-if="canEditTemplate(row)"
                  class="icon-btn delete-btn"
                  type="button"
                  @click="deleteTemplate(row)"
                  :disabled="saving"
                >
                  Delete
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="showModal" class="modal-backdrop" @click.self="closeModal">
      <div class="modal-xl">
        <div class="modal-header">
          <div class="modal-title-row">
            <button
              v-if="templateStep === 'form' && !form.TemplateId"
              class="back-step-btn"
              type="button"
              @click="templateStep = 'picker'"
              title="Back to document type selection"
            >
              ←
            </button>
            <h3 class="modal-title">
              {{
                templateStep === 'picker'
                  ? 'Select Document Type'
                  : isTemplateReadonly
                  ? 'View Template'
                  : form.TemplateId
                  ? 'Edit Template'
                  : 'Create Template'
              }}
            </h3>
          </div>
          <button class="close-btn" type="button" @click="closeModal">Close</button>
        </div>

        <!-- ── PICKER STEP ── -->
        <div v-if="templateStep === 'picker'" class="modal-body picker-body">
          <div v-if="!docTypes.length" class="picker-empty">Loading document types...</div>
          <div v-else class="picker-grid">
            <button
              v-for="docType in docTypes"
              :key="`picker-${docType.Id}`"
              class="picker-card"
              :class="{ 'picker-card-disabled': !isDocTypeEnabled(docType.DocType) }"
              :disabled="!isDocTypeEnabled(docType.DocType)"
              type="button"
              @click="selectDocTypeForTemplate(docType)"
            >
              <span class="picker-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path :d="getDocTypeIcon(docType.DocType)" /></svg>
              </span>
              <span class="picker-name">{{ docType.DocType }}</span>
              <span class="picker-desc">{{ getDocTypeDescription(docType.DocType) }}</span>
            </button>
          </div>
        </div>

        <!-- ── FORM STEP ── -->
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
          <fieldset :disabled="isTemplateReadonly">
            <div v-show="activeTab === 'form' || isDar || isCompareForm || isFreeForm">
              <!-- Doc Type Badge -->
              <div class="doc-type">
                <div class="doc-type-label">Document Type:</div>
                <div class="doc-type-badge">{{ selectedDocTypeName }}</div>
              </div>

              <div class="form-section">
                <div class="form-grid">
                  <div class="form-row">
                    <label>Template Name <span class="req">*</span></label>
                    <input v-model.trim="form.TemplateName" />
                  </div>
                  <div class="form-row">
                    <label>Status <span class="req">*</span></label>
                    <label class="toggle-row">
                      <input v-model="form.IsActive" type="checkbox" />
                      <span>{{ form.IsActive ? 'Active' : 'Inactive' }}</span>
                    </label>
                  </div>
                  <div v-if="isAdvance" class="form-row">
                    <label>Need Date <span class="req">*</span></label>
                    <input v-if="isTemplateReadonly" :value="form.advanceNeedDate" readonly />
                    <input v-else type="date" v-model="form.advanceNeedDate" />
                  </div>
                  <div class="form-row">
                    <label>Department <span class="req">*</span></label>
                    <input v-model.trim="form.Department" readonly />
                  </div>
                  <template v-if="isDar">
                    <div class="form-row">
                      <label>Asset class <span class="req">*</span></label>
                      <input v-if="isTemplateReadonly" :value="form.darAssetClass" readonly />
                      <select v-else v-model="form.darAssetClass" @change="onDarAssetClassChange">
                        <option value="">-- Select Asset class --</option>
                        <option v-for="ac in darAssetClasses" :key="ac.Id" :value="ac.AssetClass">
                          {{ ac.AssetClass }}
                        </option>
                      </select>
                    </div>
                    <div class="form-row">
                      <label>Estimated life (years) <span class="req">*</span></label>
                      <input :value="form.darEstimatedLife" readonly class="dar-computed" />
                    </div>
                  </template>
                </div>

                <div
                  v-if="!isCompareForm && !isFreeForm && !isPettyCashSettlement"
                  class="textarea-block"
                >
                  <label>Project Title Description <span class="req">*</span></label>
                  <textarea v-model.trim="form.ProjectTitle"></textarea>
                </div>

                <!-- Free Form -->
                <div v-if="isFreeForm" class="freeform-header-section">
                  <h4 class="freeform-section-title">Approval Information</h4>
                  <div class="form-row">
                    <label>Urgency <span class="req">*</span></label>
                    <div class="freeform-urgency-options">
                      <label class="freeform-radio">
                        <input type="radio" value="normal" v-model="form.freeFormUrgency" />
                        Normal
                      </label>
                      <label class="freeform-radio">
                        <input type="radio" value="urgent" v-model="form.freeFormUrgency" />
                        Urgent
                      </label>
                    </div>
                  </div>
                  <div class="form-row">
                    <label>Subject <span class="req">*</span></label>
                    <input v-model="form.freeFormSubject" placeholder="Subject" />
                  </div>
                  <div class="form-row freeform-cc-row">
                    <label>Approver <span class="req">*</span></label>
                    <div class="freeform-search-block">
                      <div
                        v-if="!isTemplateReadonly && manualApprovers.length < 4"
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
                            v-if="!isTemplateReadonly"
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
                      <div v-if="!isTemplateReadonly" class="freeform-combobox">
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
                            v-if="!isTemplateReadonly"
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

                <div v-if="isFreeForm" class="textarea-block">
                  <label>Details <span class="req">*</span></label>
                  <div class="freeform-editor-toolbar" v-if="!isTemplateReadonly">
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
                    <label>Account Number <span class="req">*</span></label>
                    <input
                      v-model.trim="form.BankAccountNo"
                      placeholder="Account No. / หมายเลขบัญชี"
                    />
                  </div>
                  <div v-else class="form-row spacing-top">
                    <label>Vendor Name</label>
                    <input v-model.trim="form.VendorName" />
                  </div>
                </template>
              </div>

              <!-- DAR Cost/AD/NBV table -->
              <div v-if="isDar" class="item-section">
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
                    <tr>
                      <td class="dar-row-lbl">Cost :</td>
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          v-model.number="form.darCostOrig"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        /><span v-else class="text-right-amount">{{
                          form.darCostOrig ? formatNumber(form.darCostOrig) : '-'
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          v-model.number="form.darCostReval"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        /><span v-else class="text-right-amount">{{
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
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          v-model.number="form.darCapital"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        /><span v-else class="text-right-amount">{{
                          form.darCapital ? formatNumber(form.darCapital) : '-'
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          v-model.number="form.darLease"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        /><span v-else class="text-right-amount">{{
                          form.darLease ? formatNumber(form.darLease) : '-'
                        }}</span>
                      </td>
                      <td class="text-right-amount">
                        {{ darExpense ? formatNumber(darExpense) : '-' }}
                      </td>
                    </tr>
                    <tr>
                      <td class="dar-row-lbl">AD :</td>
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          v-model.number="form.darAdOrig"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        /><span v-else class="text-right-amount">{{
                          form.darAdOrig ? formatNumber(form.darAdOrig) : '-'
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          v-model.number="form.darAdReval"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        /><span v-else class="text-right-amount">{{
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

              <!-- Advance Settlement items -->
              <div v-else-if="isAdvanceSettlement" class="item-section">
                <table class="item-table settl-table">
                  <thead>
                    <tr>
                      <th style="width: 10%">DATE</th>
                      <th style="width: 43%">DESCRIPTION</th>
                      <th style="width: 11%" class="text-center">AMOUNT</th>
                      <th style="width: 12%" class="text-center">TAX</th>
                      <th style="width: 11%" class="text-center">TOTAL</th>
                      <th style="width: 7%" class="text-center">
                        <button
                          v-if="!isTemplateReadonly"
                          class="btn-add"
                          type="button"
                          @click="settlementTemplateItems.push(createSettlementTemplateItem())"
                        >
                          +
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(item, index) in settlementTemplateItems" :key="index">
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
                          type="date"
                          v-model="item.date"
                          class="small-input"
                        />
                        <span v-else>{{ item.date }}</span>
                      </td>
                      <td>
                        <input v-if="!isTemplateReadonly" v-model="item.desc" />
                        <span v-else>{{ item.desc }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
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
                        <select v-if="!isTemplateReadonly" v-model="item.taxType">
                          <option value="NONE">Ex-VAT</option>
                          <option value="VAT">VAT</option>
                        </select>
                        <span v-else>{{ item.taxType === 'VAT' ? 'VAT' : 'Ex-VAT' }}</span>
                      </td>
                      <td class="text-right-amount fw-bold">
                        {{ formatNumber(settlTemplItemTotal(item)) }}
                      </td>
                      <td class="text-center">
                        <button
                          v-if="!isTemplateReadonly && settlementTemplateItems.length > 1"
                          class="btn-remove"
                          type="button"
                          @click="settlementTemplateItems.splice(index, 1)"
                        >
                          -
                        </button>
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colspan="4" class="text-end fw-bold">TOTAL AMOUNT:</td>
                      <td class="text-right-amount fw-bold">{{ formatNumber(settlTemplTotal) }}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <!-- Compare Form (Price Comparison) -->
              <div v-else-if="isCompareForm" class="item-section compare-form-section">
                <div class="cs-table-wrap">
                  <div class="cs-company">
                    Guardforce Cash Solutions Security (Thailand) Company Limited
                  </div>
                  <div class="cs-heading">Price Comparison Form</div>

                  <div class="form-grid">
                    <div class="form-row">
                      <label>Category</label>
                      <input v-if="isTemplateReadonly" :value="form.compareCategory" readonly />
                      <input v-else v-model="form.compareCategory" />
                    </div>
                    <div class="form-row">
                      <label>Currency</label>
                      <input v-if="isTemplateReadonly" :value="form.compareCurrency" readonly />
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
                            v-if="!isTemplateReadonly"
                            v-model="vendor.vendorName"
                            class="compare-vendor-input"
                            placeholder="Vendor name"
                          />
                          <span v-else>{{ vendor.vendorName || `Vendor ${vIndex + 1}` }}</span>
                          <button
                            v-if="!isTemplateReadonly"
                            class="btn-remove compare-vendor-remove"
                            type="button"
                            :disabled="compareVendors.length <= 1"
                            @click="removeCompareVendor(vIndex)"
                          >
                            -
                          </button>
                        </th>
                        <th
                          v-if="!isTemplateReadonly"
                          rowspan="2"
                          style="width: 4%"
                          class="text-center"
                        >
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
                        <th
                          v-if="!isTemplateReadonly"
                          rowspan="2"
                          style="width: 3%"
                          class="text-center"
                        >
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
                          <input
                            v-if="!isTemplateReadonly"
                            v-model="item.itemCode"
                            class="small-input"
                          />
                          <span v-else>{{ item.itemCode || '-' }}</span>
                        </td>
                        <td>
                          <input v-if="!isTemplateReadonly" v-model="item.description" />
                          <span v-else>{{ item.description || '-' }}</span>
                        </td>
                        <td>
                          <input
                            v-if="!isTemplateReadonly"
                            v-model="item.unit"
                            class="small-input"
                          />
                          <span v-else>{{ item.unit || '-' }}</span>
                        </td>
                        <td>
                          <input
                            v-if="!isTemplateReadonly"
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
                            v-if="!isTemplateReadonly"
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
                              v-if="!isTemplateReadonly"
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
                        <td v-if="!isTemplateReadonly"></td>
                        <td>
                          <input
                            v-if="!isTemplateReadonly"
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
                        <td v-if="!isTemplateReadonly" class="text-center">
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
                        <td v-if="!isTemplateReadonly"></td>
                        <td></td>
                        <td v-if="!isTemplateReadonly"></td>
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
                        <td v-if="!isTemplateReadonly"></td>
                        <td></td>
                        <td v-if="!isTemplateReadonly"></td>
                      </tr>
                      <tr class="cs-total-row">
                        <td colspan="6" class="text-end fw-bold">Grand Total</td>
                        <template v-for="(vendor, vIndex) in compareVendors" :key="`vgt-${vIndex}`">
                          <td></td>
                          <td class="text-right-amount fw-bold">
                            {{ formatNumber(compareVendorGrandTotal(vIndex)) }}
                          </td>
                        </template>
                        <td v-if="!isTemplateReadonly"></td>
                        <td></td>
                        <td v-if="!isTemplateReadonly"></td>
                      </tr>
                    </tfoot>
                  </table>

                  <div class="textarea-block">
                    <label
                      >Procurement Comment ความเห็นของแผนกจัดซื้อ <span class="req">*</span></label
                    >
                    <textarea
                      v-if="!isTemplateReadonly"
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
                            v-if="!isTemplateReadonly"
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
                            v-if="!isTemplateReadonly"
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
                            v-if="!isTemplateReadonly"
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
                            v-if="!isTemplateReadonly"
                            v-model="vendor.priceValidity"
                            class="small-input"
                          />
                          <span v-else>{{ vendor.priceValidity || '-' }}</span>
                        </td>
                      </tr>
                      <tr>
                        <td class="fw-bold">Remark</td>
                        <td v-for="(vendor, vIndex) in compareVendors" :key="`rk-${vIndex}`">
                          <input
                            v-if="!isTemplateReadonly"
                            v-model="vendor.remark"
                            class="small-input"
                          />
                          <span v-else>{{ vendor.remark || '-' }}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <!-- Petty Cash Settlement expense table -->
              <div v-else-if="isPettyCashSettlement" class="item-section">
                <table class="item-table pcs-table">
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
                    <tr v-for="(row, index) in pettyCashSettlementItems" :key="index">
                      <td class="text-center">{{ index + 1 }}</td>
                      <td>
                        <template v-if="row.categoryId">
                          <div class="pcs-fixed-label">{{ row.categoryLabelTh }}</div>
                          <div class="pcs-fixed-label-en">{{ row.categoryLabelEn }}</div>
                        </template>
                        <input
                          v-else-if="!isTemplateReadonly"
                          v-model="row.customLabel"
                          placeholder="ระบุรายละเอียด / specify"
                        />
                        <span v-else>{{ row.customLabel || '-' }}</span>
                      </td>
                      <td>
                        <span v-if="row.categoryId">{{ row.acCode || '-' }}</span>
                        <input
                          v-else-if="!isTemplateReadonly"
                          v-model="row.customACCode"
                          class="small-input"
                        />
                        <span v-else>{{ row.customACCode || '-' }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          v-model.number="row.amountBeforeVat"
                          class="text-right-input small-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          formatNumber(row.amountBeforeVat)
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          v-model.number="row.vatAmount"
                          class="text-right-input small-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          formatNumber(row.vatAmount)
                        }}</span>
                      </td>
                      <td>
                        <input
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          v-model.number="row.whtAmount"
                          class="text-right-input small-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          formatNumber(row.whtAmount)
                        }}</span>
                      </td>
                      <td class="text-right-amount fw-bold">{{ formatNumber(pcsRowNet(row)) }}</td>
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
                    </tr>
                  </tfoot>
                </table>
              </div>

              <!-- Standard items -->
              <div v-else class="item-section">
                <table class="item-table">
                  <thead>
                    <tr>
                      <th style="width: 5%">No</th>
                      <th :style="{ width: isFreeForm ? '29%' : '52%' }">
                        {{ isFreeForm ? 'Description' : 'Project Description' }}
                      </th>
                      <th style="width: 8%">Qty</th>
                      <th style="width: 12%">Price</th>
                      <th v-if="isFreeForm" style="width: 8%">Unit</th>
                      <th v-if="isFreeForm" style="width: 13%">Remark</th>
                      <th v-if="isFreeForm" style="width: 10%">Tax</th>
                      <th :style="{ width: isFreeForm ? '9%' : '14%' }">Amount</th>
                      <th style="width: 6%" class="text-center">
                        <button
                          v-if="!isTemplateReadonly"
                          class="btn-add"
                          type="button"
                          @click="addItem"
                        >
                          +
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(item, index) in items" :key="index">
                      <td class="text-center">{{ index + 1 }}</td>
                      <td><input v-model.trim="item.desc" /></td>
                      <td>
                        <input
                          v-model.number="item.qty"
                          type="number"
                          min="0"
                          step="0.01"
                          class="text-right-input no-spinner"
                          @keydown="preventInvalidDecimalKey"
                        />
                      </td>
                      <td>
                        <input
                          :value="item.priceText"
                          inputmode="decimal"
                          pattern="[0-9,]*\.?[0-9]*"
                          class="text-right-input"
                          @keydown="preventInvalidPriceKey"
                          @input="handlePriceInput($event, item)"
                          @blur="formatPrice(item)"
                        />
                      </td>
                      <td v-if="isFreeForm"><input v-model.trim="item.unit" /></td>
                      <td v-if="isFreeForm"><input v-model.trim="item.remark" /></td>
                      <td v-if="isFreeForm">
                        <select v-model="item.taxType">
                          <option value="NONE">Ex-VAT</option>
                          <option value="VAT">VAT</option>
                        </select>
                      </td>
                      <td class="text-right">
                        {{ formatNumber((Number(item.qty) || 0) * (Number(item.price) || 0)) }}
                      </td>
                      <td class="text-center">
                        <button
                          v-if="!isTemplateReadonly"
                          class="btn-remove"
                          type="button"
                          @click="removeItem(index)"
                        >
                          -
                        </button>
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr v-if="!isAdvance">
                      <td :colspan="isFreeForm ? 7 : 4" class="text-end fw-bold">Subtotal:</td>
                      <td class="text-right fw-bold">
                        {{ formatNumber(templateVatSummary.subTotalAmount) }}
                      </td>
                      <td></td>
                    </tr>
                    <tr v-if="!isAdvance && !isPettyCash">
                      <td :colspan="isFreeForm ? 7 : 4" class="text-end fw-bold">
                        VAT ({{ formatNumber(templateVatSummary.vatRate) }}%):
                      </td>
                      <td class="text-right fw-bold">
                        {{ formatNumber(templateVatSummary.vatAmount) }}
                      </td>
                      <td></td>
                    </tr>
                    <tr>
                      <td :colspan="isFreeForm ? 7 : 4" class="text-end fw-bold">Total Amount:</td>
                      <td class="text-right fw-bold">
                        {{ formatNumber(templateVatSummary.totalAmount) }}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <!-- /form tab -->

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
                      <th v-if="!isTemplateReadonly" style="width: 36px" class="text-center">
                        <button class="btn-add" type="button" @click="addCostSheetRow">+</button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="!costSheetRows.length">
                      <td :colspan="isTemplateReadonly ? 5 : 6" class="no-data">
                        {{ isTemplateReadonly ? 'No cost sheet data.' : 'Click + to add a row.' }}
                      </td>
                    </tr>
                    <tr v-for="(row, index) in costSheetRows" :key="index">
                      <td class="text-center cs-no-cell">{{ index + 1 }}</td>
                      <td>
                        <select
                          v-if="!isTemplateReadonly"
                          v-model="row.costCenterId"
                          class="cs-select"
                        >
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
                          v-if="!isTemplateReadonly"
                          type="number"
                          step="0.01"
                          min="0"
                          v-model.number="row.amount"
                          class="text-right-input cs-amount-input no-spinner"
                          placeholder="0.00"
                          @keydown="preventInvalidDecimalKey"
                        />
                        <span v-else class="text-right-amount">{{
                          row.amount > 0 ? formatNumber(row.amount) : '-'
                        }}</span>
                      </td>
                      <td>
                        <select
                          v-if="!isTemplateReadonly"
                          v-model="row.locationId"
                          class="cs-select"
                        >
                          <option value="">-- Select --</option>
                          <option v-for="loc in costSheetLocations" :key="loc.Id" :value="loc.Id">
                            {{ loc.LocationCode }} - {{ loc.LocationName }}
                          </option>
                        </select>
                        <span v-else>{{ getLocationDisplay(row.locationId) || '-' }}</span>
                      </td>
                      <td v-if="!isTemplateReadonly" class="text-center">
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
                      <td :colspan="isTemplateReadonly ? 3 : 4" class="text-end fw-bold">
                        Total Expenses
                      </td>
                      <td class="text-right-amount fw-bold">{{ formatNumber(costSheetTotal) }}</td>
                      <td :colspan="isTemplateReadonly ? 1 : 2"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <!-- /cost-sheet tab -->
          </fieldset>
        </div>

        <div class="modal-footer" v-if="templateStep === 'form'">
          <button
            v-if="!isTemplateReadonly"
            class="btn green"
            type="button"
            @click="saveTemplate"
            :disabled="saving"
          >
            {{ saving ? 'Saving...' : 'Save Template' }}
          </button>
          <button class="btn red" type="button" @click="closeModal" :disabled="saving">
            {{ isTemplateReadonly ? 'Close' : 'Cancel' }}
          </button>
        </div>
      </div>
    </div>
  </MainLayout>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import MainLayout from '@/layouts/MainLayout.vue'
import { fetchJson } from '@/services/api'
import { notifyError, notifyWarning, runConfirmedAction } from '@/services/notify'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime } from '@/utils/dateUtils'
import { DEFAULT_VAT_RATE, calculateVatSummary } from '@/utils/financialUtils'
import { resolveTemplateKey, sortDocTypesForDisplay } from '@/utils/reportTemplate'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import DOMPurify from 'dompurify'

// Which document types can be picked in "Select Document Type", configured via
// VITE_ENABLED_DOC_TYPES (comma-separated doc-type keys, see .env) - kept in
// sync with the same gate in ApprovalList.vue's "Create Document" picker.
const enabledDocTypeKeys = new Set(
  String(import.meta.env.VITE_ENABLED_DOC_TYPES || 'freeform,lar')
    .split(',')
    .map((key) => key.trim().toLowerCase())
    .filter(Boolean)
)
const isDocTypeEnabled = (docTypeName) => enabledDocTypeKeys.has(resolveTemplateKey(docTypeName))

const authStore = useAuthStore()
const API_BASE = import.meta.env.VITE_API_APP_URL

const rows = ref([])
const docTypes = ref([])
const loading = ref(false)
const saving = ref(false)
const loadError = ref('')
const successMessage = ref('')
const searchText = ref('')
const searchKeyword = ref('')
const docTypeFilter = ref('')
const statusFilter = ref('')
const showModal = ref(false)
const templateStep = ref('picker')
const activeTab = ref('form')
const costSheetLocations = ref([])
const costSheetCostCenters = ref([])
const costSheetMasterLoaded = ref(false)
const costSheetRows = ref([])
const vatRate = ref(DEFAULT_VAT_RATE)
const localTemplateOverrides = ref(new Map())
const canManageAllTemplates = computed(
  () => authStore.hasRole('Admin') || authStore.can('user:manage')
)
const canCreateTemplates = computed(
  () => canManageAllTemplates.value || authStore.hasRole('Requester')
)
const currentActorIds = computed(() =>
  [authStore.user?.employee_id, authStore.user?.username]
    .map((value) =>
      String(value || '')
        .trim()
        .toLowerCase()
    )
    .filter(Boolean)
)
const currentDepartment = computed(() => String(authStore.user?.department || '').trim())
const templateOverrideStorageKey = computed(() => {
  const actorKey = currentActorIds.value[0] || 'anonymous'
  const departmentKey = currentDepartment.value || 'no-department'
  return `approval-template-overrides:${actorKey}:${departmentKey}`
})

const canEditTemplate = (template) => {
  if (canManageAllTemplates.value) return true
  const createdBy = String(template?.CreatedBy || '')
    .trim()
    .toLowerCase()
  return Boolean(
    createdBy &&
      currentActorIds.value.includes(createdBy) &&
      String(template?.Department || '')
        .trim()
        .toLowerCase() === currentDepartment.value.toLowerCase()
  )
}

const sameTemplateId = (left, right) => String(left ?? '') === String(right ?? '')

const isActiveTemplate = (template) => {
  const value = template?.IsActive
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return normalized !== 'false' && normalized !== '0' && normalized !== 'inactive'
  }
  return Boolean(value)
}

const mergeLocalTemplateOverrides = (templates) => {
  const overrides = localTemplateOverrides.value
  const merged = templates.map((template) => {
    const override = overrides.get(String(template.TemplateId))
    return override ? { ...template, ...override } : template
  })

  overrides.forEach((override, templateId) => {
    if (!merged.some((template) => sameTemplateId(template.TemplateId, templateId))) {
      merged.push(override)
    }
  })

  return merged
}

const persistLocalTemplateOverrides = () => {
  try {
    const serialized = JSON.stringify(Array.from(localTemplateOverrides.value.entries()))
    localStorage.setItem(templateOverrideStorageKey.value, serialized)
  } catch (err) {
    console.error('Persist template overrides failed:', err)
  }
}

const loadLocalTemplateOverrides = () => {
  try {
    const raw = localStorage.getItem(templateOverrideStorageKey.value)
    if (!raw) {
      localTemplateOverrides.value = new Map()
      return
    }

    const parsed = JSON.parse(raw)
    const entries = Array.isArray(parsed) ? parsed : []
    localTemplateOverrides.value = new Map(
      entries
        .filter(
          (entry) => Array.isArray(entry) && entry.length === 2 && entry[1] && entry[1].TemplateId
        )
        .map(([templateId, template]) => [String(templateId), template])
    )
  } catch (err) {
    console.error('Load template overrides failed:', err)
    localTemplateOverrides.value = new Map()
  }
}

const getDefaultForm = () => ({
  TemplateId: null,
  CreatedBy: currentActorIds.value[0] || '',
  TemplateName: '',
  DocType: '',
  Department: currentDepartment.value,
  TemplateDescription: '',
  ProjectTitle: '',
  BankAccountNo: '',
  VendorName: '',
  IsActive: true,
  // DAR fields
  darCostOrig: '',
  darCostReval: '',
  darAdOrig: '',
  darAdReval: '',
  darCapital: '',
  darLease: '',
  darAssetClass: '',
  darEstimatedLife: '',
  // Non-capital fields
  // Advance fields
  advanceNeedDate: '',
  // Non-capital fields
  noncapSupportJCS: false,
  noncapSupportOther: false,
  noncapSupportOtherText: '',
  noncapDocPriceComparison: false,
  noncapDocQuotation: false,
  noncapDocSpecSheet: false,
  noncapDocOther: false,
  noncapDocOtherText: '',
  // Compare Form fields
  compareCategory: '',
  compareCurrency: '',
  compareProcurementComment: '',
  // Free Form fields
  freeFormUrgency: 'normal',
  freeFormSubject: '',
  freeFormTo: 'Chief Executive Officer',
})

const form = ref(getDefaultForm())
const isTemplateReadonly = computed(() =>
  Boolean(form.value.TemplateId && !canEditTemplate(form.value))
)

const selectedDocTypeName = computed(() => {
  const found = docTypes.value.find((dt) => String(dt.Id) === String(form.value.DocType))
  return found?.DocType || ''
})
const docTypeKey = computed(() => resolveTemplateKey(selectedDocTypeName.value))
const isPettyCash = computed(() => docTypeKey.value === 'pettycash')
const isPettyCashSettlement = computed(() => docTypeKey.value === 'pettycashsettlement')
const isAdvance = computed(() => docTypeKey.value === 'advance')
const isDar = computed(() => docTypeKey.value === 'dar')
const isNoncap = computed(() => docTypeKey.value === 'noncap')
const isAdvanceSettlement = computed(() => docTypeKey.value === 'advancesettlement')
const isCompareForm = computed(() => docTypeKey.value === 'compareform')
const isFreeForm = computed(() => docTypeKey.value === 'freeform')

// Picker constants (same as ApprovalList)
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

const selectDocTypeForTemplate = (docType) => {
  form.value.DocType = String(docType.Id)
  items.value = [createItem()]
  templateStep.value = 'form'
  if (resolveTemplateKey(docType.DocType) === 'pettycashsettlement') {
    loadPettyCashSettlementCategories()
  }
}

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

// ── Free Form ────────────────────────────────────────────────────────────────
const allUsers = ref([])
const loadAllUsers = async () => {
  if (allUsers.value.length) return
  try {
    allUsers.value = await fetchJson(`${API_BASE}/api/users`)
  } catch (err) {
    console.error('Failed to load user list', err)
    allUsers.value = []
  }
}
watch(
  isFreeForm,
  (val) => {
    if (val) loadAllUsers()
  },
  { immediate: true }
)

const userDisplayName = (u) =>
  `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username || u.email

const ccList = ref([])
const ccSearchText = ref('')
const ccDropdownOpen = ref(false)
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

const manualApprovers = ref([])
const approverSearchText = ref('')
const approverDropdownOpen = ref(false)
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

const resetFreeFormState = () => {
  ccList.value = []
  ccSearchText.value = ''
  ccDropdownOpen.value = false
  manualApprovers.value = []
  approverSearchText.value = ''
  approverDropdownOpen.value = false
  freeFormDetailsEditor.value?.commands.setContent('')
}

const freeFormDetailsEditor = useEditor({
  extensions: [StarterKit, Underline],
  content: '',
  editorProps: {
    attributes: { class: 'freeform-rich-editor' },
  },
})
watch(
  isTemplateReadonly,
  (val) => {
    freeFormDetailsEditor.value?.setEditable(!val)
  },
  { immediate: true }
)

// ── Compare Form (Price Comparison) ─────────────────────────────────────────
const compareVendors = ref([])
const compareItems = ref([])

const createCompareVendor = (vendor = {}) => ({
  vendorName: vendor.vendorName || '',
  paymentTerm: vendor.paymentTerm || '',
  warranty: vendor.warranty || '',
  deliveryLeadTime: vendor.deliveryLeadTime || '',
  priceValidity: vendor.priceValidity || '',
  remark: vendor.remark || '',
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

// ── Petty Cash Settlement ────────────────────────────────────────────────────
const PETTY_CASH_SETTLEMENT_CUSTOM_ROW_COUNT = 4
const pettyCashSettlementCategories = ref([])
const pettyCashSettlementCategoriesLoaded = ref(false)
const pettyCashSettlementItems = ref([])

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
})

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

// Petty Cash Settlement has no standalone "Project Title" field (its expense
// table already describes the document) - the submitted ProjectTitle is
// derived from the first line item with an amount, same approach as Compare
// Form deriving it from its first item's description.
const pettyCashSettlementProjectTitle = computed(() => {
  const row = pettyCashSettlementItems.value.find((r) => (Number(r.amountBeforeVat) || 0) > 0)
  return row ? row.categoryLabelEn || row.customLabel || '' : ''
})

const resetPettyCashSettlementRows = () => {
  const fixedRows = pettyCashSettlementCategories.value.map((c) => createPettyCashSettlementRow(c))
  const customRows = Array.from({ length: PETTY_CASH_SETTLEMENT_CUSTOM_ROW_COUNT }, () =>
    createPettyCashSettlementRow(null)
  )
  pettyCashSettlementItems.value = [...fixedRows, ...customRows]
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

const items = ref([createItem()])

const createSettlementTemplateItem = (item = {}) => ({
  date: item.date ?? '',
  desc: item.desc ?? item.ItemDescription ?? '',
  amount: Number(item.amount ?? item.Amount ?? 0),
  taxType: item.taxType ?? item.TaxType ?? 'NONE',
})

const settlementTemplateItems = ref([createSettlementTemplateItem()])

const settlTemplItemTotal = (item) => {
  const amount = Number(item.amount || 0)
  const tax = item.taxType === 'VAT' ? (amount * vatRate.value) / 100 : 0
  return amount + tax
}

const settlTemplTotal = computed(() =>
  settlementTemplateItems.value.reduce((sum, item) => sum + settlTemplItemTotal(item), 0)
)

const templateVatSummary = computed(() =>
  calculateVatSummary(items.value, isAdvance.value || isPettyCash.value ? 0 : vatRate.value)
)
const templateRowVat = (row) => {
  const subTotalAmount = Number(row?.SubTotalAmount || 0)
  const rate = Number(row?.VatRate ?? vatRate.value)
  const vatAmount = Number(row?.VatAmount ?? (subTotalAmount * rate) / 100)
  const totalAmount = Number(row?.TotalAmount ?? row?.Amount ?? subTotalAmount + vatAmount)
  return { subTotalAmount, vatRate: rate, vatAmount, totalAmount }
}

const filteredRows = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  return rows.value.filter((row) => {
    const matchesKeyword =
      !keyword ||
      [row.TemplateName, row.DocType, row.Department, row.TemplateDescription, row.ProjectTitle]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword))
    const matchesDocType = !docTypeFilter.value || String(row.DocTypeId) === docTypeFilter.value
    const matchesStatus =
      !statusFilter.value ||
      (statusFilter.value === 'active' && isActiveTemplate(row)) ||
      (statusFilter.value === 'inactive' && !isActiveTemplate(row))
    return matchesKeyword && matchesDocType && matchesStatus
  })
})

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

const applySearch = () => {
  searchKeyword.value = searchText.value.trim()
}

const resetFilters = () => {
  searchText.value = ''
  searchKeyword.value = ''
  docTypeFilter.value = ''
  statusFilter.value = ''
}

const loadDocTypes = async () => {
  const data = await fetchJson(`${API_BASE}/api/doc-types`)
  const mapped = (Array.isArray(data) ? data : []).map((docType) => ({
    Id: Number(docType.Id),
    DocType: docType.DocType,
  }))
  docTypes.value = sortDocTypesForDisplay(mapped, (dt) => dt.DocType)
}

const loadData = async () => {
  loading.value = true
  loadError.value = ''
  try {
    let data
    if (canCreateTemplates.value) {
      try {
        data = await fetchJson(`${API_BASE}/api/templates?includeInactive=1`)
      } catch (err) {
        const message = String(err?.message || '').toLowerCase()
        const isPermissionFallback =
          err?.status === 403 ||
          message.includes('permission') ||
          message.includes('forbidden') ||
          message.includes('unauthorized')

        if (!isPermissionFallback) throw err
        data = await fetchJson(`${API_BASE}/api/templates`)
      }
    } else {
      data = await fetchJson(`${API_BASE}/api/templates`)
    }

    rows.value = mergeLocalTemplateOverrides(Array.isArray(data) ? data : [])
  } catch (err) {
    console.error('Load templates failed:', err)
    rows.value = []
    loadError.value = err.message || 'Failed to load templates.'
  } finally {
    loading.value = false
  }
}

const loadVatRate = async () => {
  try {
    const data = await fetchJson(`${API_BASE}/api/approvals/vat-rate`)
    vatRate.value = Number(data?.vatRate ?? DEFAULT_VAT_RATE)
  } catch (err) {
    console.error('Load VAT rate failed:', err)
    vatRate.value = DEFAULT_VAT_RATE
  }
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
const onCostSheetTabClick = () => {
  activeTab.value = 'costSheet'
  loadCostSheetMasterData()
}
const resetCostSheet = () => {
  costSheetRows.value = [createCostSheetRow()]
  activeTab.value = 'form'
}

const openCreateModal = () => {
  if (!canCreateTemplates.value) return
  form.value = getDefaultForm()
  items.value = [createItem()]
  settlementTemplateItems.value = [createSettlementTemplateItem()]
  resetCostSheet()
  resetCompareForm()
  resetPettyCashSettlementRows()
  resetFreeFormState()
  successMessage.value = ''
  templateStep.value = 'picker'
  showModal.value = true
}

const openEditModal = async (row) => {
  saving.value = true
  successMessage.value = ''
  try {
    const detail = await fetchJson(`${API_BASE}/api/templates/${row.TemplateId}`)
    const metaAll = (() => {
      try {
        return JSON.parse(detail.AdvanceMeta || '{}')
      } catch {
        return {}
      }
    })()
    const detailDocTypeKey = resolveTemplateKey(detail.DocType || '')
    const detailIsBankAccountType =
      detailDocTypeKey === 'pettycash' || detailDocTypeKey === 'advancesettlement'
    form.value = {
      TemplateId: detail.TemplateId,
      CreatedBy: detail.CreatedBy ?? row.CreatedBy ?? currentActorIds.value[0] ?? '',
      TemplateName: detail.TemplateName || '',
      DocType: String(detail.DocTypeId || ''),
      Department: detail.Department || currentDepartment.value,
      TemplateDescription: detail.TemplateDescription || '',
      ProjectTitle: detail.ProjectTitle || '',
      BankAccountNo:
        detailDocTypeKey === 'pettycashsettlement'
          ? ''
          : detailIsBankAccountType
          ? detail.BankInfo || ''
          : '',
      VendorName:
        detailDocTypeKey === 'pettycashsettlement'
          ? ''
          : detailIsBankAccountType
          ? ''
          : detail.VendorName || '',
      IsActive: isActiveTemplate(detail),
      // DAR fields
      darCostOrig: metaAll.darCostOrig ?? '',
      darCostReval: metaAll.darCostReval ?? '',
      darAdOrig: metaAll.darAdOrig ?? '',
      darAdReval: metaAll.darAdReval ?? '',
      darCapital: metaAll.darCapital ?? '',
      darLease: metaAll.darLease ?? '',
      darAssetClass: metaAll.darAssetClass ?? '',
      darEstimatedLife: metaAll.darEstimatedLife ?? '',
      // Advance fields
      advanceNeedDate: metaAll.needDate || '',
      // Non-capital fields (short keys matching ApprovalList NoncapMeta format)
      noncapSupportJCS: metaAll.supportJCS ?? false,
      noncapSupportOther: metaAll.supportOther ?? false,
      noncapSupportOtherText: metaAll.supportOtherText ?? '',
      noncapDocPriceComparison: metaAll.docPriceComparison ?? false,
      noncapDocQuotation: metaAll.docQuotation ?? false,
      noncapDocSpecSheet: metaAll.docSpecSheet ?? false,
      noncapDocOther: metaAll.docOther ?? false,
      noncapDocOtherText: metaAll.docOtherText ?? '',
      // Compare Form fields
      compareCategory: metaAll.compareCategory || '',
      compareCurrency: metaAll.compareCurrency || '',
      compareProcurementComment: metaAll.compareProcurementComment || '',
      // Free Form fields
      freeFormUrgency: metaAll.urgency || 'normal',
      freeFormSubject: metaAll.subject || '',
      freeFormTo: metaAll.to || 'Chief Executive Officer',
    }
    ccList.value = (metaAll.ccList || []).map((c) => ({
      userId: c.userId,
      name: c.name,
      email: c.email || '',
    }))
    manualApprovers.value = (metaAll.approvers || []).map((a) => ({
      userId: a.userId,
      name: a.name,
      email: a.email || '',
    }))
    freeFormDetailsEditor.value?.commands.setContent(metaAll.details || '')
    if (detailDocTypeKey === 'advancesettlement') {
      const settlItems = metaAll.settlementItems || []
      settlementTemplateItems.value = settlItems.length
        ? settlItems.map((item) => createSettlementTemplateItem(item))
        : [createSettlementTemplateItem()]
      items.value = [createItem()]
    } else {
      items.value = (detail.Items || []).map((item) => createItem(item))
      if (!items.value.length) items.value = [createItem()]
      settlementTemplateItems.value = [createSettlementTemplateItem()]
    }
    const savedCsItems = metaAll.costSheetItems || []
    costSheetRows.value = savedCsItems.length
      ? savedCsItems.map((item) => ({
          costCenterId: item.costCenterId || '',
          amount: Number(item.amount || 0),
          locationId: item.locationId || '',
        }))
      : [createCostSheetRow()]
    const savedCompareVendors = metaAll.compareVendors || []
    compareVendors.value = savedCompareVendors.length
      ? savedCompareVendors.map((v) => createCompareVendor(v))
      : [createCompareVendor(), createCompareVendor()]
    const compareVendorCount = compareVendors.value.length
    const savedCompareItems = metaAll.compareItems || []
    compareItems.value = savedCompareItems.length
      ? savedCompareItems.map((item) => createCompareItem(compareVendorCount, item))
      : [createCompareItem(compareVendorCount)]
    await loadPettyCashSettlementCategories()
    const savedPcsItems = metaAll.pettyCashSettlementItems || []
    if (savedPcsItems.length) {
      pettyCashSettlementItems.value = savedPcsItems.map((row) => {
        const category = row.categoryId
          ? pettyCashSettlementCategories.value.find((c) => c.Id === Number(row.categoryId))
          : null
        const newRow = createPettyCashSettlementRow(category)
        newRow.customLabel = row.customLabel || ''
        newRow.customACCode = row.customACCode || ''
        newRow.amountBeforeVat = Number(row.amountBeforeVat || 0)
        newRow.vatAmount = Number(row.vatAmount || 0)
        newRow.whtAmount = Number(row.whtAmount || 0)
        return newRow
      })
    } else {
      resetPettyCashSettlementRows()
    }
    activeTab.value = 'form'
    templateStep.value = 'form'
    showModal.value = true
  } catch (err) {
    console.error('Load template detail failed:', err)
    notifyError(err.message || 'Failed to load template.')
  } finally {
    saving.value = false
  }
}

const closeModal = () => {
  if (saving.value) return
  showModal.value = false
  templateStep.value = 'picker'
  form.value = getDefaultForm()
  items.value = [createItem()]
  settlementTemplateItems.value = [createSettlementTemplateItem()]
  resetCostSheet()
  resetCompareForm()
  resetPettyCashSettlementRows()
  resetFreeFormState()
}

const addItem = () => {
  if (isTemplateReadonly.value) return
  items.value.push(createItem())
}

const removeItem = (index) => {
  if (isTemplateReadonly.value) return
  if (items.value.length > 1) items.value.splice(index, 1)
}

const validateTemplate = () => {
  if (!form.value.TemplateName) {
    notifyWarning('Template Name required')
    return false
  }
  if (!form.value.DocType) {
    notifyWarning('Document Type required')
    return false
  }
  if ((isPettyCash.value || isAdvanceSettlement.value) && !form.value.BankAccountNo) {
    notifyWarning('Account Number required')
    return false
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
  if (isAdvanceSettlement.value) {
    for (const item of settlementTemplateItems.value) {
      if (!item.desc) {
        notifyWarning('Please enter a description for each settlement item.')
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
  } else if (isFreeForm.value) {
    // Items are optional for Free Form.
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
    }
  }
  if (!isDar.value && !isCompareForm.value && !isFreeForm.value) {
    const hasValidCostSheet = costSheetRows.value.some((r) => r.costCenterId)
    if (!hasValidCostSheet) {
      notifyWarning('Cost Sheet: Please select at least one Service Type.')
      return false
    }
    const costSheetFormTotal = isAdvanceSettlement.value
      ? settlTemplTotal.value
      : isPettyCashSettlement.value
      ? pettyCashSettlementTotals.value.netAmount
      : templateVatSummary.value.totalAmount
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

const buildCostSheetItemsMeta = () =>
  costSheetRows.value
    .filter((r) => r.costCenterId)
    .map((r) => ({
      costCenterId: r.costCenterId,
      amount: Number(r.amount || 0),
      locationId: r.locationId || '',
    }))

const buildAdvanceMeta = () => {
  if (isAdvanceSettlement.value) {
    return JSON.stringify({
      settlementItems: settlementTemplateItems.value.map((item) => ({
        date: item.date || '',
        desc: item.desc || '',
        amount: Number(item.amount || 0),
        taxType: item.taxType === 'VAT' ? 'VAT' : 'NONE',
      })),
      costSheetItems: buildCostSheetItemsMeta(),
    })
  }
  if (isDar.value) {
    return JSON.stringify({
      darCostOrig: form.value.darCostOrig,
      darCostReval: form.value.darCostReval,
      darAdOrig: form.value.darAdOrig,
      darAdReval: form.value.darAdReval,
      darCapital: form.value.darCapital,
      darLease: form.value.darLease,
      darAssetClass: form.value.darAssetClass,
      darEstimatedLife: form.value.darEstimatedLife,
    })
  }
  if (isNoncap.value) {
    return JSON.stringify({
      supportJCS: form.value.noncapSupportJCS,
      supportOther: form.value.noncapSupportOther,
      supportOtherText: form.value.noncapSupportOtherText || '',
      docPriceComparison: form.value.noncapDocPriceComparison,
      docQuotation: form.value.noncapDocQuotation,
      docSpecSheet: form.value.noncapDocSpecSheet,
      docOther: form.value.noncapDocOther,
      docOtherText: form.value.noncapDocOtherText || '',
      costSheetItems: buildCostSheetItemsMeta(),
    })
  }
  if (isAdvance.value) {
    const csItems = buildCostSheetItemsMeta()
    const meta = { needDate: form.value.advanceNeedDate || '' }
    if (csItems.length) meta.costSheetItems = csItems
    return JSON.stringify(meta)
  }
  if (isCompareForm.value) {
    return JSON.stringify({
      compareCategory: form.value.compareCategory || '',
      compareCurrency: form.value.compareCurrency || '',
      compareProcurementComment: form.value.compareProcurementComment || '',
      compareVendors: compareVendors.value.map((v) => ({
        vendorName: v.vendorName || '',
        paymentTerm: v.paymentTerm || '',
        warranty: v.warranty || '',
        deliveryLeadTime: v.deliveryLeadTime || '',
        priceValidity: v.priceValidity || '',
        remark: v.remark || '',
      })),
      compareItems: compareItems.value
        .filter((item) => item.description)
        .map((item) => ({
          itemCode: item.itemCode || '',
          description: item.description,
          unit: item.unit || '',
          quantity: Number(item.quantity || 0),
          currentPrice: item.currentPrice != null ? Number(item.currentPrice) : null,
          priceVariancePercent:
            item.priceVariancePercent != null ? Number(item.priceVariancePercent) : null,
          prices: item.prices.map((p) => ({
            price: Number(p.price || 0),
            total: Number(p.total || 0),
          })),
        })),
      costSheetItems: buildCostSheetItemsMeta(),
    })
  }
  if (isPettyCashSettlement.value) {
    return JSON.stringify({
      pettyCashSettlementItems: pettyCashSettlementItems.value
        .filter((row) => row.categoryId || String(row.customLabel || '').trim())
        .map((row) => ({
          categoryId: row.categoryId || null,
          customLabel: row.categoryId ? '' : row.customLabel || '',
          customACCode: row.categoryId ? '' : row.customACCode || '',
          amountBeforeVat: Number(row.amountBeforeVat || 0),
          vatAmount: Number(row.vatAmount || 0),
          whtAmount: Number(row.whtAmount || 0),
        })),
      costSheetItems: buildCostSheetItemsMeta(),
    })
  }
  if (isFreeForm.value) {
    return JSON.stringify({
      urgency: form.value.freeFormUrgency || 'normal',
      subject: form.value.freeFormSubject || '',
      to: form.value.freeFormTo || '',
      details: DOMPurify.sanitize(freeFormDetailsEditor.value?.getHTML() || ''),
      ccList: ccList.value.map((c) => ({ userId: c.userId, name: c.name, email: c.email || '' })),
      approvers: manualApprovers.value.map((a) => ({
        userId: a.userId,
        name: a.name,
        email: a.email || '',
      })),
    })
  }
  const csItems = buildCostSheetItemsMeta()
  return csItems.length ? JSON.stringify({ costSheetItems: csItems }) : null
}

const saveTemplate = async () => {
  if (isTemplateReadonly.value || !canCreateTemplates.value) return
  if (saving.value || !validateTemplate()) return
  saving.value = true
  try {
    const confirmed = await runConfirmedAction(
      {
        confirmMessage: form.value.TemplateId
          ? 'Save changes to this template?'
          : 'Create this template?',
        confirmOptions: {
          confirmLabel: form.value.TemplateId ? 'Save Changes' : 'Create Template',
        },
        loadingMessage: form.value.TemplateId
          ? 'Saving template changes...'
          : 'Creating template...',
      },
      async () => {
        const payload = {
          TemplateName: form.value.TemplateName,
          DocType: Number(form.value.DocType),
          Department: form.value.Department || currentDepartment.value,
          TemplateDescription: form.value.TemplateDescription,
          ProjectTitle: isCompareForm.value
            ? compareItems.value.find((item) => item.description)?.description || ''
            : isPettyCashSettlement.value
            ? pettyCashSettlementProjectTitle.value
            : form.value.ProjectTitle,
          BankInfo: isPettyCashSettlement.value
            ? ''
            : isPettyCash.value || isAdvanceSettlement.value
            ? form.value.BankAccountNo || ''
            : '',
          VendorName: isPettyCashSettlement.value
            ? ''
            : isPettyCash.value || isAdvanceSettlement.value
            ? ''
            : form.value.VendorName || '',
          IsActive: form.value.IsActive,
          AdvanceMeta: buildAdvanceMeta(),
          SubTotalAmount: isDar.value
            ? darNbvBal.value
            : isAdvanceSettlement.value
            ? settlTemplTotal.value
            : isCompareForm.value
            ? 0
            : isPettyCashSettlement.value
            ? pettyCashSettlementTotals.value.netAmount
            : templateVatSummary.value.subTotalAmount,
          VatRate:
            isDar.value ||
            isAdvanceSettlement.value ||
            isCompareForm.value ||
            isPettyCashSettlement.value
              ? 0
              : templateVatSummary.value.vatRate,
          VatAmount:
            isDar.value ||
            isAdvanceSettlement.value ||
            isCompareForm.value ||
            isPettyCashSettlement.value
              ? 0
              : templateVatSummary.value.vatAmount,
          Amount: isDar.value
            ? darNbvBal.value
            : isAdvanceSettlement.value
            ? settlTemplTotal.value
            : isCompareForm.value
            ? 0
            : isPettyCashSettlement.value
            ? pettyCashSettlementTotals.value.netAmount
            : templateVatSummary.value.totalAmount,
          Items:
            isDar.value ||
            isAdvanceSettlement.value ||
            isCompareForm.value ||
            isPettyCashSettlement.value
              ? []
              : items.value
                  .filter((item) => item.desc)
                  .map((item) => ({
                    ItemDescription: item.desc,
                    Qty: Number(item.qty || 0),
                    Price: Number(item.price || 0),
                    Unit: item.unit || '',
                    Remark: item.remark || '',
                    // Only Free Form shows a Tax column here; every other doc type keeps NULL (= Ex-VAT).
                    TaxType: isFreeForm.value ? item.taxType || 'NONE' : '',
                  })),
        }
        const url = form.value.TemplateId
          ? `${API_BASE}/api/templates/${form.value.TemplateId}`
          : `${API_BASE}/api/templates`
        const method = form.value.TemplateId ? 'PUT' : 'POST'
        await fetchJson(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }
    )
    if (!confirmed.confirmed) return
    if (form.value.TemplateId) {
      const nextOverrides = new Map(localTemplateOverrides.value)
      nextOverrides.delete(String(form.value.TemplateId))
      localTemplateOverrides.value = nextOverrides
      persistLocalTemplateOverrides()
    }
    successMessage.value = 'Template saved successfully.'
    showModal.value = false
    templateStep.value = 'picker'
    form.value = getDefaultForm()
    items.value = [createItem()]
    settlementTemplateItems.value = [createSettlementTemplateItem()]
    resetFreeFormState()
    await loadData()
  } catch (err) {
    console.error('Save template failed:', err)
    notifyError(err.message || 'Failed to save template.')
  } finally {
    saving.value = false
  }
}

const toggleStatus = async (row) => {
  if (!canEditTemplate(row)) return
  if (saving.value) return
  saving.value = true
  try {
    const nextIsActive = !isActiveTemplate(row)
    const confirmed = await runConfirmedAction(
      {
        confirmMessage: nextIsActive
          ? `Enable template "${row.TemplateName}"?`
          : `Disable template "${row.TemplateName}"?`,
        confirmOptions: {
          confirmLabel: nextIsActive ? 'Enable' : 'Disable',
        },
        loadingMessage: nextIsActive ? 'Enabling template...' : 'Disabling template...',
      },
      () =>
        fetchJson(`${API_BASE}/api/templates/${row.TemplateId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ IsActive: nextIsActive }),
        })
    )
    if (!confirmed.confirmed) return
    const updatedTemplate = { ...row, IsActive: nextIsActive }
    rows.value = rows.value.map((template) =>
      sameTemplateId(template.TemplateId, row.TemplateId)
        ? { ...template, ...updatedTemplate }
        : template
    )
    const nextOverrides = new Map(localTemplateOverrides.value)
    if (nextIsActive) {
      nextOverrides.delete(String(row.TemplateId))
    } else {
      nextOverrides.set(String(row.TemplateId), updatedTemplate)
    }
    localTemplateOverrides.value = nextOverrides
    persistLocalTemplateOverrides()
    loadError.value = ''
    successMessage.value = nextIsActive ? 'Template enabled.' : 'Template disabled.'
  } catch (err) {
    console.error('Update template status failed:', err)
    notifyError(err.message || 'Failed to update template status.')
  } finally {
    saving.value = false
  }
}

const deleteTemplate = async (row) => {
  if (!canEditTemplate(row)) return
  if (saving.value) return

  saving.value = true
  try {
    const confirmed = await runConfirmedAction(
      {
        confirmMessage: `Delete template "${row.TemplateName}"?`,
        confirmOptions: { confirmLabel: 'Delete' },
        loadingMessage: 'Deleting template...',
      },
      () =>
        fetchJson(`${API_BASE}/api/templates/${row.TemplateId}`, {
          method: 'DELETE',
        })
    )
    if (!confirmed.confirmed) return
    rows.value = rows.value.filter(
      (template) => !sameTemplateId(template.TemplateId, row.TemplateId)
    )
    const nextOverrides = new Map(localTemplateOverrides.value)
    nextOverrides.delete(String(row.TemplateId))
    localTemplateOverrides.value = nextOverrides
    persistLocalTemplateOverrides()
    loadError.value = ''
    successMessage.value = 'Template deleted successfully.'
  } catch (err) {
    console.error('Delete template failed:', err)
    notifyError(err.message || 'Failed to delete template.')
  } finally {
    saving.value = false
  }
}

watch([docTypeFilter, statusFilter], () => {
  applySearch()
})

onMounted(async () => {
  try {
    loadLocalTemplateOverrides()
    await loadDocTypes()
    await loadVatRate()
    await loadData()
  } catch (err) {
    console.error('Initial template load failed:', err)
    loadError.value = err.message || 'Failed to load templates.'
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

.page-head,
.page-actions,
.search-action {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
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

.refresh-btn,
.ghost-btn,
.search-btn,
.icon-btn,
.btn-add,
.btn-remove,
.btn {
  border: none;
  cursor: pointer;
  font-weight: 700;
}

.refresh-btn {
  border-radius: 10px;
  padding: 10px 16px;
  background: #178f43;
  color: #fff;
}

.ghost-btn {
  border: 1px solid #cfd8d4;
  border-radius: 10px;
  padding: 10px 14px;
  background: #fff;
  color: #244131;
}

.search-section,
.table-wrapper {
  background: #fff;
  border: 1px solid #dce7df;
  border-radius: 16px;
  box-shadow: 0 14px 32px rgba(23, 143, 67, 0.08);
}

.search-section {
  padding: 16px 20px;
}

.search-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(220px, 280px) minmax(190px, 220px) auto;
  gap: 12px 16px;
  align-items: center;
}

.inline-field {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
}

.search-field label,
.form-row label,
.textarea-block label {
  color: #244131;
  font-size: 13px;
  font-weight: 700;
}

.req {
  color: #dc2626;
}

.field-control,
.keyword-field {
  min-width: 0;
}

input,
select,
textarea {
  width: 100%;
  border: 1px solid #cfd8d4;
  border-radius: 8px;
  background: #fff;
  font-size: 14px;
}

input,
select {
  height: 40px;
  padding: 0 12px;
}

textarea {
  min-height: 78px;
  padding: 10px 12px;
  resize: vertical;
}

.search-btn {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: #178f43;
  color: #fff;
}

.table-wrapper {
  overflow-x: auto;
}

.modern-table {
  width: 100%;
  min-width: 1080px;
  border-collapse: collapse;
}

.modern-table th {
  padding: 12px 14px;
  background: #2e7d32;
  color: #fff;
  text-align: left;
  font-size: 13px;
}

.modern-table td {
  padding: 12px 14px;
  border-top: 1px solid #e6ece9;
  font-size: 13px;
  vertical-align: top;
}

.modern-table tbody tr:nth-child(even) {
  background: #f6faf8;
}

.text-center {
  text-align: center;
}

.text-right {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.text-end {
  text-align: right;
}

.fw-bold {
  font-weight: 700;
}

.action-col {
  width: 250px;
  text-align: center;
}

.icon-btn {
  margin: 0 3px 6px;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 12px;
}

.edit-btn {
  background: #e3f2fd;
  color: #1f5f9f;
}

.status-btn {
  background: #f4f6f5;
  color: #244131;
}

.delete-btn {
  background: #fdeceb;
  color: #b42318;
}

.status-badge {
  display: inline-flex;
  min-width: 72px;
  justify-content: center;
  padding: 6px 10px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 12px;
}

.status-badge.active {
  background: #e8f8ee;
  color: #177d3c;
}

.status-badge.inactive {
  background: #f1f3f2;
  color: #69756f;
}

.muted,
.hint-text {
  color: #6c7d75;
}

.hint-text {
  margin: 12px 14px;
}

.hint-text.warn {
  color: #b42318;
}

.hint-text.success {
  color: #177d3c;
}

.clamp {
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1050;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(15, 23, 42, 0.24);
}

.modal-xl {
  width: min(96vw, 1320px);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 25px 60px rgba(15, 23, 42, 0.18);
}

.modal-header,
.modal-footer {
  background: #e6ece9;
  padding: 16px 24px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.modal-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.modal-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #214332;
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

.close-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 14px;
}

/* ── PICKER ── */
.picker-body {
  padding: 28px 24px;
  overflow-y: auto;
  background: #f4f6f5;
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

/* ── DOC TYPE BADGE ── */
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

/* ── MODAL BODY / FORM ── */
.modal-body {
  padding: 22px 32px;
  overflow-y: auto;
  background: #f4f6f5;
}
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
.cost-sheet-section {
  padding-bottom: 16px;
}
.cs-table-wrap {
  background: #fff;
  border: 1px solid #d6e4dc;
  border-radius: 10px;
  padding: 18px 20px;
  overflow-x: auto;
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
  font-size: 13px;
}
.cs-table th {
  background: #1a5c34;
  color: #fff;
  padding: 8px 10px;
  text-align: left;
}
.cs-table td {
  padding: 6px 10px;
  border-bottom: 1px solid #dde8e2;
}
.cs-table tbody tr:last-child td {
  border-bottom: none;
}
.cs-table tfoot td {
  background: #f0f7f3;
  padding: 8px 10px;
}
.cs-select {
  width: 100%;
  padding: 4px 6px;
  border: 1px solid #c5d9cc;
  border-radius: 4px;
  font-size: 13px;
}
.cs-amount-input {
  width: 100%;
  text-align: right;
  padding: 4px 6px;
  border: 1px solid #c5d9cc;
  border-radius: 4px;
  font-size: 13px;
}
.cs-total-row td {
  font-weight: 700;
}
.cs-no-cell {
  width: 36px;
  color: #888;
}
.cs-cc-cell {
  font-weight: 700;
  color: #1a5c34;
}

.form-section,
.item-section {
  background: #fff;
  border: 1px solid #d6e4dc;
  border-radius: 10px;
  padding: 20px 24px;
}

.item-section {
  margin-top: 18px;
}

/* ── DAR TABLE ── */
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
.dar-totals-row td {
  border-top: 2px solid #b0c8b8 !important;
  background: #f3f8f5;
}
.dar-totals-row .fw-bold {
  text-align: right;
  padding-right: 8px;
}
.text-right-amount {
  text-align: right;
  padding-right: 12px;
  font-variant-numeric: tabular-nums;
}
.text-right-input {
  text-align: right;
}

/* ── NONCAP SECTION ── */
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
  height: auto;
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

/* ── FORM GRID / ROWS ── */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 28px;
}

.form-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.form-row input,
.form-row select {
  height: 32px;
  padding: 6px 10px;
  font-size: 13px;
}

.form-row label {
  width: 150px;
  flex: 0 0 150px;
  text-align: right;
}

.toggle-row {
  justify-content: flex-start;
  width: auto !important;
  flex: 1 !important;
  text-align: left !important;
}

.toggle-row input {
  width: auto;
  height: auto;
  margin-right: 8px;
}

.spacing-top,
.textarea-block {
  margin-top: 14px;
}

.textarea-block label {
  display: block;
  margin-bottom: 8px;
}

/* ── ITEMS TABLE ── */
.item-table {
  width: 100%;
  border-collapse: collapse;
  background: #ffffff;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #d6e4dc;
}

.item-table th,
.item-table td {
  padding: 8px;
  border: 1px solid #d6e4dc;
  font-size: 13px;
}

.item-table th {
  background: #cfe4d8;
  text-align: center;
  font-weight: 600;
}

.item-table input {
  width: 100%;
  height: 30px;
  padding: 4px 8px;
  border: 1px solid #cfd8d4;
  border-radius: 4px;
  font-size: 13px;
}

.btn-add,
.btn-remove {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 1px solid #cfd8d4;
  background: #ffffff;
  font-weight: 600;
}

.settl-table th {
  font-size: 11px !important;
}
.small-input {
  max-width: 100%;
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
.text-end {
  text-align: right;
}

.btn {
  margin: 0 8px;
  padding: 9px 24px;
  border-radius: 22px;
  color: #fff;
}

.green {
  background: #2ecc71;
}

.red {
  background: #e74c3c;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.no-data {
  text-align: center;
  padding: 32px;
  color: #6c7d75;
}

@media (max-width: 1100px) {
  .page-head,
  .page-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .search-grid,
  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    align-items: stretch;
    flex-direction: column;
  }

  .form-row label {
    width: auto;
    flex-basis: auto;
    text-align: left;
  }

  .picker-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .picker-grid {
    grid-template-columns: 1fr;
  }

  .picker-card {
    padding: 18px 12px;
  }

  .picker-icon {
    width: 40px;
    height: 40px;
  }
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
.freeform-urgency-options {
  display: flex;
  gap: 28px;
  align-items: center;
}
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
</style>
