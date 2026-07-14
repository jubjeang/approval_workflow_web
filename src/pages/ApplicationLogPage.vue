<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">Application Logs</h2>
          <p class="page-subtitle">Review system activity, API errors, and frontend client events.</p>
        </div>
        <div class="page-actions">
          <button class="ghost-btn" type="button" @click="loadLogs" :disabled="loading">Refresh</button>
        </div>
      </div>

      <div class="summary-strip">
        <div class="summary-card">
          <span class="summary-label">Total Logs</span>
          <strong>{{ totalRows }}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Current Page</span>
          <strong>{{ rows.length }}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Errors</span>
          <strong>{{ pageErrorCount }}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Warnings</span>
          <strong>{{ pageWarnCount }}</strong>
        </div>
      </div>

      <div class="filter-panel">
        <div class="filter-grid">
          <div class="field keyword">
            <label for="log-search">Search</label>
            <input id="log-search" v-model.trim="filters.search" type="text" placeholder="Message, route, username, details" @keyup.enter="applyFilters" />
          </div>
          <div class="field">
            <label for="level-filter">Level</label>
            <select id="level-filter" v-model="filters.level" @change="applyFilters">
              <option value="">All</option>
              <option value="ERROR">ERROR</option>
              <option value="WARN">WARN</option>
              <option value="INFO">INFO</option>
              <option value="DEBUG">DEBUG</option>
            </select>
          </div>
          <div class="field">
            <label for="source-filter">Source</label>
            <select id="source-filter" v-model="filters.source" @change="applyFilters">
              <option value="">All</option>
              <option value="backend">Backend</option>
              <option value="frontend">Frontend</option>
            </select>
          </div>
          <div class="field">
            <label for="event-filter">Event</label>
            <input id="event-filter" v-model.trim="filters.eventType" type="text" placeholder="http_request, api_error" @keyup.enter="applyFilters" />
          </div>
          <div class="field">
            <label for="date-from">From</label>
            <input id="date-from" v-model="filters.dateFrom" type="datetime-local" @change="applyFilters" />
          </div>
          <div class="field">
            <label for="date-to">To</label>
            <input id="date-to" v-model="filters.dateTo" type="datetime-local" @change="applyFilters" />
          </div>
          <div class="filter-actions">
            <button class="search-btn" type="button" @click="applyFilters" :disabled="loading">Search</button>
            <button class="ghost-btn" type="button" @click="resetFilters" :disabled="loading">Clear</button>
          </div>
        </div>
      </div>

      <div class="table-wrapper">
        <p v-if="errorMessage" class="hint-text warn">{{ errorMessage }}</p>

        <table class="modern-table">
          <thead>
            <tr>
              <th class="sortable" @click="sortBy('LogAt')">Time <span>{{ sortIcon('LogAt') }}</span></th>
              <th class="sortable" @click="sortBy('Level')">Level <span>{{ sortIcon('Level') }}</span></th>
              <th class="sortable" @click="sortBy('Source')">Source <span>{{ sortIcon('Source') }}</span></th>
              <th class="sortable" @click="sortBy('EventType')">Event <span>{{ sortIcon('EventType') }}</span></th>
              <th class="sortable" @click="sortBy('AppArea')">Area <span>{{ sortIcon('AppArea') }}</span></th>
              <th class="sortable route-col" @click="sortBy('Route')">Route <span>{{ sortIcon('Route') }}</span></th>
              <th class="sortable" @click="sortBy('StatusCode')">Status <span>{{ sortIcon('StatusCode') }}</span></th>
              <th class="sortable" @click="sortBy('DurationMs')">Duration <span>{{ sortIcon('DurationMs') }}</span></th>
              <th class="sortable" @click="sortBy('Username')">User <span>{{ sortIcon('Username') }}</span></th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="10" class="no-data">Loading...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="10" class="no-data">No logs found</td>
            </tr>
            <template v-for="row in rows" :key="row.LogId">
              <tr class="log-row" @click="toggleRow(row.LogId)">
                <td>{{ formatDateTime(row.LogAt) }}</td>
                <td><span class="level-badge" :class="levelClass(row.Level)">{{ row.Level || '-' }}</span></td>
                <td>{{ row.Source || '-' }}</td>
                <td>{{ row.EventType || '-' }}</td>
                <td>{{ row.AppArea || '-' }}</td>
                <td class="route-cell" :title="row.Route">{{ row.Route || '-' }}</td>
                <td>{{ row.StatusCode ?? '-' }}</td>
                <td>{{ row.DurationMs != null ? `${row.DurationMs} ms` : '-' }}</td>
                <td>{{ row.Username || row.EmployeeId || '-' }}</td>
                <td class="message-cell" :title="row.Message">{{ row.Message || '-' }}</td>
              </tr>
              <tr v-if="expandedId === row.LogId" class="detail-row">
                <td colspan="10">
                  <div class="detail-grid">
                    <div><strong>Log ID</strong><span>{{ row.LogId }}</span></div>
                    <div><strong>Correlation ID</strong><span>{{ row.CorrelationId || '-' }}</span></div>
                    <div><strong>IP</strong><span>{{ row.IpAddress || '-' }}</span></div>
                    <div><strong>User Agent</strong><span>{{ row.UserAgent || '-' }}</span></div>
                    <div class="wide"><strong>Details</strong><pre>{{ prettyJson(row.Details) }}</pre></div>
                    <div v-if="row.StackTrace" class="wide"><strong>Stack Trace</strong><pre>{{ row.StackTrace }}</pre></div>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <div class="table-footer" v-if="!loading && totalRows">
        <div class="page-info">Showing {{ pageStart }}-{{ pageEnd }} of {{ totalRows }}</div>
        <div class="page-size">
          <label for="log-page-size">Rows</label>
          <select id="log-page-size" v-model.number="pageSize">
            <option :value="10">10</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </div>
        <div class="pagination">
          <button type="button" @click="goToPage(1)" :disabled="currentPage === 1">«</button>
          <button type="button" @click="goToPage(currentPage - 1)" :disabled="currentPage === 1">&lt;</button>
          <button v-for="page in pageNumbers" :key="page" type="button" :class="{ active: page === currentPage }" @click="goToPage(page)">
            {{ page }}
          </button>
          <button type="button" @click="goToPage(currentPage + 1)" :disabled="currentPage === totalPages">&gt;</button>
          <button type="button" @click="goToPage(totalPages)" :disabled="currentPage === totalPages">»</button>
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
import { useAuthStore } from '@/stores/auth'
import { formatDateTime } from '@/utils/dateUtils'

const router = useRouter()
const authStore = useAuthStore()

const rows = ref([])
const totalRows = ref(0)
const loading = ref(false)
const errorMessage = ref('')
const currentPage = ref(1)
const pageSize = ref(25)
const sortKey = ref('LogAt')
const sortOrder = ref('desc')
const expandedId = ref(null)

const filters = ref({
  search: '',
  level: '',
  source: '',
  eventType: '',
  dateFrom: '',
  dateTo: '',
})

const canManageLogs = computed(() => authStore.hasRole('Admin') || authStore.can('user:manage'))
const totalPages = computed(() => Math.max(1, Math.ceil(totalRows.value / pageSize.value)))
const pageStart = computed(() => (totalRows.value ? (currentPage.value - 1) * pageSize.value + 1 : 0))
const pageEnd = computed(() => Math.min(currentPage.value * pageSize.value, totalRows.value))
const pageErrorCount = computed(() => rows.value.filter((row) => row.Level === 'ERROR').length)
const pageWarnCount = computed(() => rows.value.filter((row) => row.Level === 'WARN').length)
const pageNumbers = computed(() => {
  const start = Math.max(1, currentPage.value - 2)
  const end = Math.min(totalPages.value, start + 4)
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
})

const toIsoOrEmpty = (value) => (value ? new Date(value).toISOString() : '')

const buildQuery = () => {
  const params = new URLSearchParams()
  params.set('page', String(currentPage.value))
  params.set('pageSize', String(pageSize.value))
  params.set('sortBy', sortKey.value)
  params.set('sortDir', sortOrder.value.toUpperCase())

  if (filters.value.search) params.set('search', filters.value.search)
  if (filters.value.level) params.set('level', filters.value.level)
  if (filters.value.source) params.set('source', filters.value.source)
  if (filters.value.eventType) params.set('eventType', filters.value.eventType)
  if (filters.value.dateFrom) params.set('dateFrom', toIsoOrEmpty(filters.value.dateFrom))
  if (filters.value.dateTo) params.set('dateTo', toIsoOrEmpty(filters.value.dateTo))
  return params.toString()
}

const loadLogs = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const data = await fetchJson(`/api/admin/logs?${buildQuery()}`)
    rows.value = Array.isArray(data?.rows) ? data.rows : []
    totalRows.value = Number(data?.total || 0)
    expandedId.value = null
  } catch (err) {
    rows.value = []
    totalRows.value = 0
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    errorMessage.value = err?.message || 'Failed to load application logs.'
  } finally {
    loading.value = false
  }
}

const applyFilters = () => {
  currentPage.value = 1
  loadLogs()
}

const resetFilters = () => {
  filters.value = {
    search: '',
    level: '',
    source: '',
    eventType: '',
    dateFrom: '',
    dateTo: '',
  }
  currentPage.value = 1
  loadLogs()
}

const sortBy = (key) => {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortOrder.value = key === 'LogAt' ? 'desc' : 'asc'
  }
  currentPage.value = 1
  loadLogs()
}

const sortIcon = (key) => {
  if (sortKey.value !== key) return ''
  return sortOrder.value === 'asc' ? '↑' : '↓'
}

const goToPage = (page) => {
  const nextPage = Math.min(Math.max(Number(page) || 1, 1), totalPages.value)
  if (nextPage === currentPage.value) return
  currentPage.value = nextPage
  loadLogs()
}

const toggleRow = (id) => {
  expandedId.value = expandedId.value === id ? null : id
}

const levelClass = (level) => {
  if (level === 'ERROR') return 'level-error'
  if (level === 'WARN') return 'level-warn'
  if (level === 'INFO') return 'level-info'
  return 'level-debug'
}

const prettyJson = (value) => {
  if (!value) return '-'
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return String(value)
  }
}

watch(pageSize, () => {
  currentPage.value = 1
  loadLogs()
})

onMounted(() => {
  if (!canManageLogs.value) {
    router.replace('/forbidden')
    return
  }
  loadLogs()
})
</script>

<style scoped>
.page-shell {
  width: min(100%, 1520px);
  padding: clamp(18px, 2.2vw, 28px);
  margin: 0 auto;
}

.page-head,
.table-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.page-title {
  font-size: 22px;
  font-weight: 700;
  color: #135c31;
  margin: 0 0 4px;
}

.page-subtitle,
.page-info,
.page-size {
  color: #5a7a6b;
  font-size: 13px;
  font-weight: 600;
}

.page-subtitle {
  margin: 0;
}

.ghost-btn,
.search-btn {
  border-radius: 8px;
  padding: 9px 18px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.ghost-btn {
  background: #fff;
  color: #135c31;
  border: 1px solid #b6d9c3;
}

.search-btn {
  background: #178f43;
  color: #fff;
  border: none;
}

.summary-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
  margin: 24px 0 20px;
}

.summary-card {
  background: linear-gradient(180deg, #f8fdf9 0%, #edf8f0 100%);
  border: 1px solid #d7ebde;
  border-radius: 12px;
  padding: 16px 18px;
}

.summary-card strong {
  display: block;
  margin-top: 6px;
  font-size: 24px;
  color: #135c31;
}

.summary-label {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  color: #5a7a6b;
}

.filter-panel {
  margin-bottom: 18px;
}

.filter-grid {
  display: grid;
  grid-template-columns: minmax(260px, 1.3fr) repeat(5, minmax(150px, 0.7fr)) auto;
  gap: 12px;
  align-items: end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  color: #135c31;
  font-size: 12px;
  font-weight: 700;
}

.field input,
.field select,
.page-size select {
  border: 1.5px solid #b6d9c3;
  border-radius: 7px;
  padding: 8px 10px;
  min-width: 0;
  width: 100%;
  background: #fff;
}

.filter-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.table-wrapper {
  overflow-x: auto;
}

.modern-table {
  width: 100%;
  min-width: 1280px;
  border-collapse: collapse;
  font-size: 13px;
}

.modern-table th {
  background: #e9f6ee;
  color: #135c31;
  font-weight: 700;
  padding: 10px 12px;
  text-align: left;
  border-bottom: 2px solid #b6d9c3;
}

.modern-table th.sortable {
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.modern-table th.sortable span {
  display: inline-block;
  min-width: 12px;
  margin-left: 4px;
  color: #178f43;
}

.modern-table td {
  padding: 10px 12px;
  border-bottom: 1px solid #e4f0e8;
  vertical-align: top;
}

.log-row {
  cursor: pointer;
}

.log-row:hover td {
  background: #f4fbf6;
}

.route-cell,
.message-cell {
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.level-badge {
  display: inline-block;
  min-width: 58px;
  text-align: center;
  border-radius: 5px;
  padding: 3px 8px;
  font-size: 11px;
  font-weight: 800;
}

.level-error {
  background: #fee2e2;
  color: #991b1b;
}

.level-warn {
  background: #fef3c7;
  color: #92400e;
}

.level-info {
  background: #dbeafe;
  color: #1d4ed8;
}

.level-debug {
  background: #f3f4f6;
  color: #374151;
}

.detail-row td {
  background: #f8fcf9;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.detail-grid div {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.detail-grid strong {
  color: #135c31;
  font-size: 12px;
}

.detail-grid span,
.detail-grid pre {
  color: #334155;
  overflow-wrap: anywhere;
}

.detail-grid pre {
  margin: 0;
  white-space: pre-wrap;
  font-size: 12px;
  background: #fff;
  border: 1px solid #e4f0e8;
  border-radius: 8px;
  padding: 10px;
  max-height: 260px;
  overflow: auto;
}

.detail-grid .wide {
  grid-column: 1 / -1;
}

.no-data {
  text-align: center;
  color: #5a7a6b;
  padding: 30px;
}

.hint-text.warn {
  color: #dc2626;
  font-size: 13px;
}

.table-footer {
  align-items: center;
  margin-top: 14px;
}

.page-size {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.page-size select {
  width: auto;
  padding: 6px 8px;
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
}

.pagination button.active {
  background: #178f43;
  color: #fff;
  border-color: #178f43;
}

.pagination button:disabled,
.ghost-btn:disabled,
.search-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 1200px) {
  .filter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter-actions {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .page-shell {
    padding: 14px;
  }

  .filter-grid,
  .summary-strip,
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .filter-actions,
  .table-footer {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
