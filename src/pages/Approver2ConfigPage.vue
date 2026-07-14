<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">Approver2 Configuration</h2>
          <p class="page-subtitle">Select departments that require Approver2 and assign department Approver2 users.</p>
        </div>
        <button class="ghost-btn" type="button" @click="loadData" :disabled="loading || saving">
          Refresh
        </button>
      </div>

      <div class="summary-strip">
        <div class="summary-card">
          <span class="summary-label">Departments</span>
          <strong>{{ rows.length }}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Enabled</span>
          <strong>{{ enabledCount }}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Configured Users</span>
          <strong>{{ selectedCount }}</strong>
        </div>
      </div>

      <div class="search-section">
        <div class="search-grid">
          <div class="search-field inline-field">
            <label for="approver2-search">Search</label>
            <div class="field-control">
              <input
                id="approver2-search"
                v-model.trim="searchText"
                type="text"
                placeholder="Search branch, department, division, approver"
              />
            </div>
          </div>

          <div class="search-field inline-field">
            <label for="approver2-filter">Status</label>
            <div class="field-control">
              <select id="approver2-filter" v-model="statusFilter">
                <option value="">All</option>
                <option value="enabled">Enabled</option>
                <option value="disabled">Disabled</option>
                <option value="missing">Enabled without user</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="table-wrapper">
        <p v-if="loadError" class="hint-text warn">{{ loadError }}</p>
        <p v-else-if="successMessage" class="hint-text success">{{ successMessage }}</p>

        <table class="modern-table">
          <thead>
            <tr>
              <th class="sortable" @click="sortBy('branch_name')">Branch <span>{{ sortIcon('branch_name') }}</span></th>
              <th class="sortable" @click="sortBy('department_name')">Department <span>{{ sortIcon('department_name') }}</span></th>
              <th class="sortable" @click="sortBy('division_name')">Division <span>{{ sortIcon('division_name') }}</span></th>
              <th class="sortable" @click="sortBy('requires_approver2')">Require Approver2 <span>{{ sortIcon('requires_approver2') }}</span></th>
              <th class="sortable" @click="sortBy('selected_count')">Approver2 Users <span>{{ sortIcon('selected_count') }}</span></th>
              <th>Add Approver2</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="6" class="no-data">Loading...</td>
            </tr>
            <tr v-else-if="sortedRows.length === 0">
              <td colspan="6" class="no-data">No departments found</td>
            </tr>
            <tr v-for="row in paginatedRows" :key="rowKey(row)">
              <td>{{ row.branch_name || '-' }}</td>
              <td>
                <strong>{{ row.department_name || '-' }}</strong>
                <span v-if="row.requires_approver2 && !row.selected_approver2.length" class="row-warning">
                  Needs Approver2 user
                </span>
              </td>
              <td>{{ row.division_name || '-' }}</td>
              <td>
                <label class="toggle-label">
                  <input
                    type="checkbox"
                    :checked="row.requires_approver2"
                    :disabled="saving"
                    @change="toggleDepartment(row, $event.target.checked)"
                  />
                  <span>{{ row.requires_approver2 ? 'Enabled' : 'Disabled' }}</span>
                </label>
              </td>
              <td>
                <div v-if="row.selected_approver2.length" class="chip-list">
                  <span
                    v-for="user in row.selected_approver2"
                    :key="`${row.department_id}-${user.user_id}`"
                    class="user-chip"
                  >
                    {{ displayUser(user) }}
                    <button
                      type="button"
                      class="chip-remove"
                      :disabled="saving"
                      @click="removeApprover(row, user)"
                      aria-label="Remove Approver2"
                    >
                      ×
                    </button>
                  </span>
                </div>
                <span v-else class="muted">-</span>
              </td>
              <td>
                <div class="assign-row">
                  <select
                    :value="draftSelection[rowKey(row)] || ''"
                    :disabled="saving || !row.requires_approver2 || availableToAdd(row).length === 0"
                    @change="draftSelection[rowKey(row)] = $event.target.value"
                  >
                    <option value="">Select user</option>
                    <option
                      v-for="user in availableToAdd(row)"
                      :key="user.user_id"
                      :value="user.user_id"
                    >
                      {{ displayUser(user) }}
                    </option>
                  </select>
                  <button
                    type="button"
                    class="refresh-btn"
                    :disabled="saving || !row.requires_approver2 || !draftSelection[rowKey(row)]"
                    @click="addApprover(row)"
                  >
                    Add
                  </button>
                </div>
                <span v-if="row.requires_approver2 && row.eligible_approver2.length === 0" class="muted small">
                  No active Approver2 user in this department
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-footer" v-if="!loading && sortedRows.length">
        <div class="page-info">
          Showing {{ pageStart }}-{{ pageEnd }} of {{ sortedRows.length }}
        </div>
        <div class="page-size">
          <label for="approver2-page-size">Rows</label>
          <select id="approver2-page-size" v-model.number="pageSize">
            <option :value="10">10</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </div>
        <div class="pagination">
          <button type="button" @click="goToPage(1)" :disabled="currentPage === 1">First</button>
          <button type="button" @click="goToPage(currentPage - 1)" :disabled="currentPage === 1">&lt;</button>
          <button
            v-for="page in pageNumbers"
            :key="page"
            type="button"
            :class="{ active: page === currentPage }"
            @click="goToPage(page)"
          >
            {{ page }}
          </button>
          <button type="button" @click="goToPage(currentPage + 1)" :disabled="currentPage === totalPages">&gt;</button>
          <button type="button" @click="goToPage(totalPages)" :disabled="currentPage === totalPages">Last</button>
        </div>
      </div>
    </section>
  </MainLayout>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
import { fetchJson } from '@/services/api'
import { runConfirmedAction } from '@/services/notify'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const rows = ref([])
const loading = ref(false)
const saving = ref(false)
const loadError = ref('')
const successMessage = ref('')
const searchText = ref('')
const statusFilter = ref('')
const draftSelection = ref({})
const sortKey = ref('branch_name')
const sortOrder = ref('asc')
const currentPage = ref(1)
const pageSize = ref(10)

const canManage = computed(() => authStore.hasRole('Admin') || authStore.can('user:manage'))
const enabledCount = computed(() => rows.value.filter((row) => row.requires_approver2).length)
const selectedCount = computed(() =>
  rows.value.reduce((sum, row) => sum + (row.selected_approver2?.length || 0), 0)
)

const normalizeRow = (row = {}) => {
  const selectedIds = new Set((row.selected_approver2_ids || []).map((id) => Number(id)))
  const eligible = Array.isArray(row.eligible_approver2) ? row.eligible_approver2 : []
  return {
    ...row,
    branch_id: Number(row.branch_id || 0),
    branch_name: row.branch_name || '',
    department_id: Number(row.department_id),
    division_id: row.division_id === null || row.division_id === undefined ? null : Number(row.division_id),
    requires_approver2: Boolean(row.requires_approver2),
    eligible_approver2: eligible,
    selected_approver2_ids: Array.from(selectedIds),
    selected_approver2: Array.isArray(row.selected_approver2)
      ? row.selected_approver2
      : eligible.filter((user) => selectedIds.has(Number(user.user_id))),
  }
}

const displayUser = (user = {}) =>
  user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || `User ${user.user_id}`

const rowKey = (row = {}) => `${Number(row.branch_id || 0)}:${Number(row.department_id || 0)}`

const filteredRows = computed(() => {
  const query = searchText.value.toLowerCase()
  return rows.value.filter((row) => {
    if (statusFilter.value === 'enabled' && !row.requires_approver2) return false
    if (statusFilter.value === 'disabled' && row.requires_approver2) return false
    if (statusFilter.value === 'missing' && (!row.requires_approver2 || row.selected_approver2.length)) return false
    if (!query) return true
    const searchable = [
      row.branch_name,
      row.department_name,
      row.division_name,
      ...row.eligible_approver2.map((user) => displayUser(user)),
      ...row.eligible_approver2.map((user) => user.username),
    ].filter(Boolean)
    return searchable.some((value) => String(value).toLowerCase().includes(query))
  })
})

const sortValue = (row, key) => {
  if (key === 'requires_approver2') return row.requires_approver2 ? 1 : 0
  if (key === 'selected_count') return row.selected_approver2?.length || 0
  return row[key] ?? ''
}

const sortedRows = computed(() => {
  const direction = sortOrder.value === 'asc' ? 1 : -1
  return [...filteredRows.value].sort((a, b) => {
    const valueA = sortValue(a, sortKey.value)
    const valueB = sortValue(b, sortKey.value)
    const numberA = Number(valueA)
    const numberB = Number(valueB)
    const bothNumbers = valueA !== '' && valueB !== '' && !Number.isNaN(numberA) && !Number.isNaN(numberB)

    if (bothNumbers) return (numberA - numberB) * direction
    return String(valueA).localeCompare(String(valueB), undefined, { sensitivity: 'base' }) * direction
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(sortedRows.value.length / pageSize.value)))
const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return sortedRows.value.slice(start, start + pageSize.value)
})
const pageStart = computed(() => (sortedRows.value.length ? (currentPage.value - 1) * pageSize.value + 1 : 0))
const pageEnd = computed(() => Math.min(currentPage.value * pageSize.value, sortedRows.value.length))
const pageNumbers = computed(() => {
  const total = totalPages.value
  const start = Math.max(1, Math.min(currentPage.value - 2, total - 4))
  const end = Math.min(total, start + 4)
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
})

const sortBy = (key) => {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortOrder.value = 'asc'
  }
  currentPage.value = 1
}

const sortIcon = (key) => {
  if (sortKey.value !== key) return ''
  return sortOrder.value === 'asc' ? '^' : 'v'
}

const goToPage = (page) => {
  currentPage.value = Math.min(Math.max(Number(page) || 1, 1), totalPages.value)
}

const availableToAdd = (row) => {
  const selected = new Set((row.selected_approver2 || []).map((user) => Number(user.user_id)))
  return (row.eligible_approver2 || []).filter((user) => !selected.has(Number(user.user_id)))
}

const clearFeedback = () => {
  loadError.value = ''
  successMessage.value = ''
}

const replaceRows = (data) => {
  rows.value = Array.isArray(data) ? data.map(normalizeRow) : []
  const selections = {}
  for (const row of rows.value) {
    selections[rowKey(row)] = ''
  }
  draftSelection.value = selections
}

const loadData = async () => {
  loading.value = true
  clearFeedback()
  try {
    replaceRows(await fetchJson('/api/admin/approval-step2-config'))
  } catch (err) {
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    loadError.value = err?.message || 'Failed to load Approver2 configuration.'
  } finally {
    loading.value = false
  }
}

const saveAndReplace = async (request, message, confirmConfig) => {
  saving.value = true
  clearFeedback()
  try {
    const confirmed = await runConfirmedAction(confirmConfig, request)
    if (!confirmed.confirmed) return
    replaceRows(confirmed.result)
    successMessage.value = message
  } catch (err) {
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    loadError.value = err?.message || 'Failed to save Approver2 configuration.'
  } finally {
    saving.value = false
  }
}

const toggleDepartment = (row, enabled) => {
  saveAndReplace(
    () =>
      enabled
        ? fetchJson('/api/admin/approval-step2-departments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ branch_id: row.branch_id, department_id: row.department_id }),
          })
        : fetchJson(`/api/admin/approval-step2-departments/${row.department_id}?branch_id=${row.branch_id}`, { method: 'DELETE' }),
    enabled ? 'Approver2 enabled for department.' : 'Approver2 disabled for department.',
    {
      confirmMessage: enabled
        ? `Enable Approver2 for ${row.department_name || 'this department'}?`
        : `Disable Approver2 for ${row.department_name || 'this department'}?`,
      confirmOptions: { confirmLabel: enabled ? 'Enable' : 'Disable' },
      loadingMessage: enabled ? 'Enabling Approver2...' : 'Disabling Approver2...',
    }
  )
}

const addApprover = (row) => {
  const userId = Number(draftSelection.value[rowKey(row)])
  if (!userId) return
  saveAndReplace(
    () =>
      fetchJson(`/api/admin/approval-step2-departments/${row.department_id}/approvers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branch_id: row.branch_id, user_id: userId }),
      }),
    'Approver2 user added.',
    {
      confirmMessage: `Add selected Approver2 user to ${row.department_name || 'this department'}?`,
      confirmOptions: { confirmLabel: 'Add User' },
      loadingMessage: 'Adding Approver2 user...',
    }
  )
}

const removeApprover = (row, user) => {
  saveAndReplace(
    () =>
      fetchJson(`/api/admin/approval-step2-departments/${row.department_id}/approvers/${user.user_id}`, {
        method: 'DELETE',
        body: JSON.stringify({ branch_id: row.branch_id }),
        headers: { 'Content-Type': 'application/json' },
      }),
    'Approver2 user removed.',
    {
      confirmMessage: `Remove ${displayUser(user)} from ${row.department_name || 'this department'}?`,
      confirmOptions: { confirmLabel: 'Remove' },
      loadingMessage: 'Removing Approver2 user...',
    }
  )
}

onMounted(async () => {
  if (!canManage.value) {
    router.replace('/forbidden')
    return
  }
  await loadData()
})

watch([searchText, statusFilter], () => {
  currentPage.value = 1
})

watch(pageSize, () => {
  currentPage.value = 1
})

watch(totalPages, (total) => {
  if (currentPage.value > total) currentPage.value = total
})
</script>

<style scoped>
.page-shell {
  width: min(100%, 1480px);
  padding: clamp(18px, 2.2vw, 28px);
  margin: 0 auto;
  box-sizing: border-box;
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 24px;
  gap: 16px;
}

.page-title {
  font-size: 22px;
  font-weight: 700;
  color: #135c31;
  margin: 0 0 4px;
}

.page-subtitle {
  font-size: 14px;
  color: #5a7a6b;
  margin: 0;
}

.ghost-btn,
.refresh-btn {
  border-radius: 8px;
  padding: 9px 18px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.ghost-btn {
  background: #fff;
  color: #135c31;
  border: 1px solid #b6d9c3;
}

.refresh-btn {
  background: #178f43;
  color: #fff;
  border: none;
}

.ghost-btn:disabled,
.refresh-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.summary-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
  margin-bottom: 20px;
}

.summary-card {
  background: linear-gradient(180deg, #f8fdf9 0%, #edf8f0 100%);
  border: 1px solid #d7ebde;
  border-radius: 8px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.summary-card strong {
  font-size: 24px;
  color: #135c31;
}

.summary-label {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #5a7a6b;
}

.search-section {
  margin-bottom: 20px;
}

.search-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(240px, 0.6fr);
  gap: 12px 16px;
  align-items: center;
}

.inline-field {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.inline-field label {
  font-size: 13px;
  font-weight: 600;
  color: #135c31;
  white-space: nowrap;
}

.field-control {
  flex: 1;
  min-width: 0;
}

.field-control input,
.field-control select,
.assign-row select {
  border: 1.5px solid #b6d9c3;
  border-radius: 7px;
  padding: 7px 12px;
  font-size: 14px;
  background: #fff;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
}

.table-wrapper {
  width: 100%;
  min-width: 0;
  overflow-x: auto;
}

.modern-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.modern-table th {
  background: #e9f6ee;
  color: #135c31;
  font-weight: 700;
  padding: 11px 14px;
  text-align: left;
  border-bottom: 2px solid #b6d9c3;
  white-space: nowrap;
}

.modern-table th.sortable {
  cursor: pointer;
  user-select: none;
}

.modern-table th.sortable span {
  display: inline-block;
  min-width: 12px;
  margin-left: 4px;
  color: #178f43;
}

.modern-table td {
  padding: 10px 14px;
  border-bottom: 1px solid #e4f0e8;
  vertical-align: middle;
}

.modern-table tr:hover td {
  background: #f4fbf6;
}

.no-data {
  text-align: center;
  color: #5a7a6b;
  padding: 32px;
}

.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-top: 14px;
  flex-wrap: wrap;
}

.page-info,
.page-size {
  color: #5a7a6b;
  font-size: 13px;
  font-weight: 600;
}

.page-size {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.page-size select {
  border: 1px solid #b6d9c3;
  border-radius: 6px;
  padding: 6px 8px;
  color: #135c31;
  background: #fff;
}

.pagination {
  display: inline-flex;
  gap: 6px;
  flex-wrap: wrap;
}

.pagination button {
  min-width: 34px;
  height: 34px;
  border: 1px solid #b6d9c3;
  border-radius: 6px;
  background: #fff;
  color: #135c31;
  font-weight: 700;
  cursor: pointer;
  padding: 0 10px;
}

.pagination button.active {
  background: #178f43;
  color: #fff;
  border-color: #178f43;
}

.pagination button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.toggle-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: #135c31;
  font-weight: 600;
}

.toggle-label input[type='checkbox'] {
  width: 16px;
  height: 16px;
}

.chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.user-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 6px;
  padding: 4px 7px 4px 10px;
  background: #e0edff;
  color: #1d4ed8;
  font-size: 12px;
  font-weight: 700;
}

.chip-remove {
  width: 18px;
  height: 18px;
  border: none;
  border-radius: 50%;
  background: #c7ddff;
  color: #1d4ed8;
  cursor: pointer;
  line-height: 1;
}

.assign-row {
  display: grid;
  grid-template-columns: minmax(190px, 1fr) auto;
  gap: 8px;
  align-items: center;
}

.muted {
  color: #5a7a6b;
}

.small {
  display: block;
  margin-top: 6px;
  font-size: 12px;
}

.row-warning {
  display: block;
  margin-top: 4px;
  color: #b45309;
  font-size: 12px;
  font-weight: 700;
}

.hint-text {
  font-size: 12px;
  margin: 0 0 12px;
}

.hint-text.warn {
  color: #dc2626;
}

.hint-text.success {
  color: #166534;
}

@media (max-width: 860px) {
  .page-head {
    flex-direction: column;
  }

  .search-grid,
  .assign-row,
  .table-footer {
    grid-template-columns: 1fr;
  }

  .table-footer {
    align-items: stretch;
  }

  .pagination {
    justify-content: flex-start;
  }

  .inline-field {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
