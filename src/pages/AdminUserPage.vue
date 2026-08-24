<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">User Management</h2>
          <p class="page-subtitle">Manage application users, assign roles, and control access.</p>
        </div>
        <div class="page-actions">
          <button class="ghost-btn" type="button" @click="loadData" :disabled="loading || saving">
            Refresh
          </button>
          <button
            class="ghost-btn"
            type="button"
            @click="openSyncModal"
            :disabled="loading || saving"
          >
            Sync from AD
          </button>
          <button
            class="refresh-btn"
            type="button"
            @click="openAddModal"
            :disabled="loading || !availableRoles.length"
          >
            + Add User
          </button>
        </div>
      </div>

      <div class="summary-strip">
        <div class="summary-card">
          <span class="summary-label">Total Users</span>
          <strong>{{ rows.length }}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Filtered</span>
          <strong>{{ filteredRows.length }}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Page</span>
          <strong>{{ currentPage }} / {{ totalPages }}</strong>
        </div>
        <div class="summary-card">
          <span class="summary-label">Roles</span>
          <strong>{{ availableRoles.length }}</strong>
        </div>
      </div>

      <div class="search-section">
        <div class="search-grid">
          <div class="search-field keyword-field inline-field">
            <label for="user-search">Search</label>
            <div class="field-control">
              <input
                id="user-search"
                v-model.trim="searchText"
                type="text"
                placeholder="Search name, username, branch, department"
                @keyup.enter="applySearch"
              />
            </div>
          </div>

          <div class="search-field inline-field">
            <label for="branch-filter">Branch</label>
            <div class="field-control">
              <select id="branch-filter" v-model="branchFilter" @change="applySearch">
                <option value="">All</option>
                <option v-for="b in branchOptions" :key="b" :value="b">{{ b }}</option>
              </select>
            </div>
          </div>

          <div class="search-field inline-field">
            <label for="division-filter">Division</label>
            <div class="field-control">
              <select id="division-filter" v-model="divisionFilter" @change="applySearch">
                <option value="">All</option>
                <option v-for="d in divisionOptions" :key="d" :value="d">{{ d }}</option>
              </select>
            </div>
          </div>

          <div class="search-field inline-field">
            <label for="dept-filter">Department</label>
            <div class="field-control">
              <select id="dept-filter" v-model="departmentFilter" @change="applySearch">
                <option value="">All</option>
                <option v-for="d in departmentOptions" :key="d" :value="d">{{ d }}</option>
              </select>
            </div>
          </div>

          <div class="search-field inline-field">
            <label for="role-filter">Role</label>
            <div class="field-control">
              <select id="role-filter" v-model="roleFilter" @change="applySearch">
                <option value="">All Roles</option>
                <option
                  v-for="role in availableRoles"
                  :key="role.role_id"
                  :value="String(role.role_id)"
                >
                  {{ role.role_name }}
                </option>
              </select>
            </div>
          </div>

          <div class="search-action">
            <button class="search-btn" type="button" @click="applySearch" :disabled="loading">
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path
                  fill="currentColor"
                  d="M10 4a6 6 0 104.472 10.001l4.763 4.764 1.414-1.414-4.764-4.763A6 6 0 0010 4zm0 2a4 4 0 110 8 4 4 0 010-8z"
                />
              </svg>
            </button>
            <button class="ghost-btn" type="button" @click="resetFilters" :disabled="loading">
              Clear
            </button>
          </div>
        </div>
      </div>

      <div class="table-wrapper">
        <p v-if="loadError" class="hint-text warn">{{ loadError }}</p>
        <p v-else-if="successMessage" class="hint-text success">{{ successMessage }}</p>

        <table class="modern-table">
          <thead>
            <tr>
              <th class="sortable" @click="sortBy('name')">Name <span>{{ sortIcon('name') }}</span></th>
              <th class="sortable" @click="sortBy('username')">Username <span>{{ sortIcon('username') }}</span></th>
              <th class="sortable" @click="sortBy('branch')">Branch <span>{{ sortIcon('branch') }}</span></th>
              <th class="sortable" @click="sortBy('division_name')">Division <span>{{ sortIcon('division_name') }}</span></th>
              <th class="sortable" @click="sortBy('department')">Department <span>{{ sortIcon('department') }}</span></th>
              <th class="sortable" @click="sortBy('position')">Position <span>{{ sortIcon('position') }}</span></th>
              <th class="sortable" @click="sortBy('roles')">Roles <span>{{ sortIcon('roles') }}</span></th>
              <th class="sortable" @click="sortBy('status')">Status <span>{{ sortIcon('status') }}</span></th>
              <th>Signature</th>
              <th class="action-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="10" class="no-data">Loading...</td>
            </tr>
            <tr v-else-if="filteredRows.length === 0">
              <td colspan="10" class="no-data">No users found</td>
            </tr>
            <tr v-for="row in paginatedRows" :key="row.user_id">
              <td>{{ fullName(row) }}</td>
              <td>{{ row.username || '-' }}</td>
              <td>{{ row.branch || '-' }}</td>
              <td>{{ row.division_name || '-' }}</td>
              <td>{{ row.department || '-' }}</td>
              <td>{{ row.position || '-' }}</td>
              <td>
                <span
                  v-for="role in row.roles"
                  :key="`${row.user_id}-${role.role_id}`"
                  class="role-badge"
                  :class="roleBadgeClass(role.role_code)"
                >
                  {{ role.role_name }}
                </span>
                <span v-if="row.roles.length === 0" class="muted">-</span>
              </td>
              <td>
                <span
                  class="status-badge"
                  :class="row.status === 1 ? 'status-active' : 'status-inactive'"
                >
                  {{ row.status === 1 ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td>
                <span v-if="row.signatureUrl" class="status-badge status-active">✓ Signed</span>
                <span v-else class="muted">-</span>
              </td>
              <td class="action-col">
                <button class="icon-btn edit-btn" type="button" @click="openEditModal(row)">
                  Edit
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-footer" v-if="!loading && filteredRows.length">
        <div class="page-info">
          Showing {{ pageStart }}-{{ pageEnd }} of {{ filteredRows.length }}
        </div>
        <div class="page-size">
          <label for="user-page-size">Rows</label>
          <select id="user-page-size" v-model.number="pageSize">
            <option :value="10">10</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </div>
        <div class="pagination">
          <button type="button" @click="goToPage(1)" :disabled="currentPage === 1">«</button>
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
          <button type="button" @click="goToPage(totalPages)" :disabled="currentPage === totalPages">»</button>
        </div>
      </div>
    </section>

    <div v-if="showModal" class="modal-backdrop" @click.self="closeModal">
      <div class="modal-box modal-box-medium">
        <div class="modal-header">
          <h3>{{ isEditMode ? 'Edit User' : 'Add User to System' }}</h3>
          <button class="modal-close" type="button" @click="closeModal">&times;</button>
        </div>

        <div class="modal-body">
          <template v-if="!isEditMode">
            <div class="field-group">
              <label for="ad-user-search">Search AD User <span class="req">*</span></label>
              <div class="user-search-row">
                <input
                  id="ad-user-search"
                  v-model.trim="userSearchInput"
                  type="text"
                  placeholder="Enter username, email, or name"
                  @keyup.enter="searchAdUser"
                />
                <button
                  class="search-btn-sm"
                  type="button"
                  @click="searchAdUser"
                  :disabled="searching || !userSearchInput"
                >
                  {{ searching ? 'Searching...' : 'Search' }}
                </button>
              </div>

              <div v-if="searchResults.length > 0" class="search-result-list">
                <button
                  v-for="user in searchResults"
                  :key="user.user_id"
                  type="button"
                  class="search-result-item"
                  :class="{ selected: selectedUser?.user_id === user.user_id }"
                  @click="selectUser(user)"
                >
                  <strong>{{ fullName(user) }}</strong>
                  <span class="muted">{{ user.username }}</span>
                  <span class="muted">{{ user.branch || '-' }}</span>
                  <span class="muted">{{ user.department || '-' }}</span>
                </button>
              </div>

              <p v-if="searchDone && searchResults.length === 0" class="hint-text">
                No users found.
              </p>
            </div>
          </template>

          <div v-if="activeModalUser" class="user-info-card">
            <div class="info-row">
              <span class="info-label">Name</span>
              <span>{{ fullName(activeModalUser) }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Username</span>
              <span>{{ activeModalUser.username || '-' }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Email</span>
              <span>{{ activeModalUser.email || '-' }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Branch</span>
              <span>{{ activeModalUser.branch || '-' }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Department</span>
              <span>{{ activeModalUser.department || '-' }}</span>
            </div>
          </div>

          <div v-if="activeModalUser" class="field-group">
            <label>Roles <span class="req">*</span></label>
            <div class="role-checklist">
              <label v-for="role in availableRoles" :key="role.role_id" class="role-check-item">
                <input type="checkbox" :value="role.role_id" v-model="selectedRoleIds" />
                <span class="role-badge" :class="roleBadgeClass(role.role_code)">{{
                  role.role_name
                }}</span>
                <span class="role-desc muted">{{ role.role_code }}</span>
              </label>
            </div>
            <p v-if="selectedRoleIds.length === 0" class="hint-text warn">
              Please select at least one role.
            </p>
          </div>

          <div v-if="isEditMode && activeModalUser" class="field-group">
            <label>Organization Info</label>
            <p class="hint-text">
              Not set automatically for every user (e.g. AD-synced accounts whose AD department/title
              didn't exactly match our records) — set or correct it here.
            </p>
            <div class="org-info-card">
              <div class="org-info-item">
                <label for="modal-department">Department</label>
                <select id="modal-department" v-model="modalDepartmentId">
                  <option :value="null">None</option>
                  <option v-for="d in availableDepartments" :key="d.id" :value="d.id">{{ d.department }}</option>
                </select>
              </div>
              <div class="org-info-item">
                <label for="modal-branch">Branch</label>
                <select id="modal-branch" v-model="modalBranchId">
                  <option :value="null">None</option>
                  <option v-for="b in availableBranches" :key="b.id" :value="b.id">{{ b.branch }}</option>
                </select>
              </div>
              <div class="org-info-item">
                <label for="modal-position">Position</label>
                <select id="modal-position" v-model="modalPositionId">
                  <option :value="null">None</option>
                  <option v-for="p in availablePositions" :key="p.id" :value="p.id">{{ p.position }}</option>
                </select>
              </div>
              <div class="org-info-item">
                <label for="modal-division">Division</label>
                <select id="modal-division" v-model="modalDivisionId">
                  <option :value="null">None</option>
                  <option v-for="dv in availableDivisions" :key="dv.id" :value="dv.id">{{ dv.division_name }}</option>
                </select>
              </div>
            </div>
          </div>

          <div v-if="isEditMode && activeModalUser" class="field-group">
            <label>Status</label>
            <div class="toggle-row">
              <label class="toggle-label">
                <input type="checkbox" v-model="modalActive" />
                <span>{{ modalActive ? 'Active' : 'Inactive' }}</span>
              </label>
            </div>
          </div>

          <div v-if="isEditMode && activeModalUser" class="field-group">
            <label>eSignature</label>
            <p class="hint-text">
              Used to stamp this user's signature onto reports once they approve a document.
            </p>
            <div class="signature-manage-row">
              <div class="signature-preview">
                <img
                  v-if="modalUser.signatureUrl"
                  :src="`${API_BASE}${modalUser.signatureUrl}`"
                  alt="Signature preview"
                />
                <div v-else class="signature-empty">
                  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M3 17.25c2.2.35 4-.02 5.6-1.32 1.9-1.55 3.06-3.9 4.53-5.86 1.13-1.5 2.5-2.9 4.37-2.9 1.4 0 2.5 1 2.5 2.4 0 1.53-1.3 2.4-2.5 2.4-.9 0-1.6-.45-1.6-1.2 0-.5.35-.85.8-.85.3 0 .5.15.5.4 0 .12-.05.2-.12.27.2.1.42.03.42-.27 0-.55-.5-.95-1.1-.95-.85 0-1.5.65-1.5 1.5 0 1.05.95 1.8 2.15 1.8 1.75 0 3.15-1.35 3.15-3.1 0-2.05-1.65-3.6-3.7-3.6-2.4 0-4.05 1.65-5.3 3.35-1.4 1.9-2.5 4.15-4.3 5.6-1.25 1-2.7 1.4-4.45 1.15l-.05 1.24z"
                    />
                  </svg>
                  <span>No signature uploaded</span>
                </div>
              </div>
              <div class="signature-actions">
                <input
                  ref="signatureFileInput"
                  type="file"
                  accept="image/png,image/jpeg"
                  class="hidden-input"
                  @change="handleSignatureFileChange"
                />
                <button
                  class="search-btn-sm"
                  type="button"
                  @click="signatureFileInput.click()"
                  :disabled="signatureSaving"
                >
                  {{ modalUser.signatureUrl ? 'Replace' : 'Upload' }}
                </button>
                <button
                  v-if="modalUser.signatureUrl"
                  class="icon-btn delete-btn"
                  type="button"
                  @click="removeSignature"
                  :disabled="signatureSaving"
                >
                  Remove
                </button>
              </div>
            </div>
            <p v-if="signatureError" class="hint-text warn">{{ signatureError }}</p>
          </div>
        </div>

        <div class="modal-footer">
          <button class="cancel-btn" type="button" @click="closeModal">Cancel</button>
          <button class="submit-btn" type="button" @click="saveUser" :disabled="saveDisabled">
            {{ saving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Add User' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="showSyncModal" class="modal-backdrop" @click.self="closeSyncModal">
      <div class="modal-box modal-box-wide">
        <div class="modal-header">
          <h3>Sync Users from AD</h3>
          <button class="modal-close" type="button" @click="closeSyncModal">&times;</button>
        </div>

        <div class="modal-body">
          <p v-if="syncLoading" class="hint-text">Fetching members from AD...</p>

          <template v-else>
            <p v-if="syncError" class="hint-text warn">{{ syncError }}</p>

            <template v-if="syncLoaded">
              <div v-if="syncCandidates.length" class="field-group">
                <div class="search-field inline-field sync-search-field">
                  <label for="sync-search">Search</label>
                  <div class="field-control">
                    <input
                      id="sync-search"
                      v-model.trim="syncSearchText"
                      type="text"
                      placeholder="Search name, username, email, department, position, or role"
                    />
                  </div>
                </div>

                <label class="role-check-item">
                  <input type="checkbox" :checked="allSyncSelected" @change="toggleSelectAllSync" />
                  <span>
                    Select all ({{ syncFilteredCandidates.length }}{{ syncSearchText ? ' matching' : '' }})
                  </span>
                </label>

                <div class="table-wrapper">
                  <table class="modern-table">
                    <thead>
                      <tr>
                        <th></th>
                        <th class="sortable" @click="syncSortBy('role')">Role <span>{{ syncSortIcon('role') }}</span></th>
                        <th class="sortable" @click="syncSortBy('name')">Name <span>{{ syncSortIcon('name') }}</span></th>
                        <th class="sortable" @click="syncSortBy('username')">Username <span>{{ syncSortIcon('username') }}</span></th>
                        <th class="sortable" @click="syncSortBy('employee_id')">Employee ID <span>{{ syncSortIcon('employee_id') }}</span></th>
                        <th>Branch</th>
                        <th class="sortable" @click="syncSortBy('email')">Email <span>{{ syncSortIcon('email') }}</span></th>
                        <th class="sortable" @click="syncSortBy('department')">Department <span>{{ syncSortIcon('department') }}</span></th>
                        <th class="sortable" @click="syncSortBy('position')">Position <span>{{ syncSortIcon('position') }}</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="syncFilteredCandidates.length === 0">
                        <td colspan="9" class="no-data">No matching users</td>
                      </tr>
                      <tr v-for="c in syncPaginatedCandidates" :key="c.username">
                        <td><input type="checkbox" v-model="c.selected" /></td>
                        <td><span class="role-badge" :class="roleBadgeClass(c.role_code)">{{ c.role_code }}</span></td>
                        <td>{{ c.first_name }} {{ c.last_name }}</td>
                        <td>{{ c.username }}</td>
                        <td>{{ c.employee_id || '-' }}</td>
                        <td class="muted">-</td>
                        <td>{{ c.email }}</td>
                        <td>{{ c.department || '-' }}</td>
                        <td>{{ c.position || '-' }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div class="table-footer" v-if="syncFilteredCandidates.length">
                  <div class="page-info">
                    Showing {{ syncPageStart }}-{{ syncPageEnd }} of {{ syncFilteredCandidates.length }}
                  </div>
                  <div class="page-size">
                    <label for="sync-page-size">Rows</label>
                    <select id="sync-page-size" v-model.number="syncPageSize">
                      <option :value="20">20</option>
                      <option :value="50">50</option>
                      <option :value="100">100</option>
                    </select>
                  </div>
                  <div class="pagination">
                    <button type="button" @click="syncGoToPage(1)" :disabled="syncCurrentPage === 1">«</button>
                    <button type="button" @click="syncGoToPage(syncCurrentPage - 1)" :disabled="syncCurrentPage === 1">&lt;</button>
                    <button
                      v-for="page in syncPageNumbers"
                      :key="page"
                      type="button"
                      :class="{ active: page === syncCurrentPage }"
                      @click="syncGoToPage(page)"
                    >
                      {{ page }}
                    </button>
                    <button type="button" @click="syncGoToPage(syncCurrentPage + 1)" :disabled="syncCurrentPage === syncTotalPages">&gt;</button>
                    <button type="button" @click="syncGoToPage(syncTotalPages)" :disabled="syncCurrentPage === syncTotalPages">»</button>
                  </div>
                </div>
              </div>

              <p v-else class="hint-text">No new users to sync — everyone in these AD sources is already in the system.</p>
            </template>
          </template>
        </div>

        <div class="modal-footer">
          <button class="cancel-btn" type="button" @click="closeSyncModal">Cancel</button>
          <button
            class="submit-btn"
            type="button"
            @click="confirmSyncImport"
            :disabled="syncImportDisabled"
          >
            {{ syncImporting ? 'Importing...' : `Import Selected (${syncSelectedCount})` }}
          </button>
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
import { runConfirmedAction } from '@/services/notify'
import { useAuthStore } from '@/stores/auth'

const API_BASE = import.meta.env.VITE_API_APP_URL
const router = useRouter()
const authStore = useAuthStore()
const rows = ref([])
const availableRoles = ref([])
const availableDepartments = ref([])
const availableBranches = ref([])
const availablePositions = ref([])
const availableDivisions = ref([])
const loading = ref(false)
const saving = ref(false)
const searching = ref(false)
const loadError = ref('')
const successMessage = ref('')

const searchText = ref('')
const roleFilter = ref('')
const branchFilter = ref('')
const divisionFilter = ref('')
const departmentFilter = ref('')
const appliedSearch = ref('')
const appliedRole = ref('')
const appliedBranch = ref('')
const appliedDivision = ref('')
const appliedDepartment = ref('')
const sortKey = ref('name')
const sortOrder = ref('asc')
const currentPage = ref(1)
const pageSize = ref(10)

const showModal = ref(false)
const isEditMode = ref(false)
const modalUser = ref(null)
const selectedUser = ref(null)
const selectedRoleIds = ref([])
const modalActive = ref(true)
const modalDepartmentId = ref(null)
const modalBranchId = ref(null)
const modalPositionId = ref(null)
const modalDivisionId = ref(null)

const userSearchInput = ref('')
const searchResults = ref([])
const searchDone = ref(false)

const signatureFileInput = ref(null)
const signatureSaving = ref(false)
const signatureError = ref('')

const showSyncModal = ref(false)
const syncLoading = ref(false)
const syncLoaded = ref(false)
const syncImporting = ref(false)
const syncError = ref('')
const syncCandidates = ref([])
const syncSearchText = ref('')
const syncSortKey = ref('name')
const syncSortOrder = ref('asc')
const syncCurrentPage = ref(1)
const syncPageSize = ref(20)

const canManageUsers = computed(() => authStore.hasRole('Admin') || authStore.can('user:manage'))
const activeModalUser = computed(() => modalUser.value || selectedUser.value)
const syncSelectedCount = computed(() => syncCandidates.value.filter((c) => c.selected).length)
const syncImportDisabled = computed(() => syncImporting.value || syncSelectedCount.value === 0)

const syncFilteredCandidates = computed(() => {
  if (!syncSearchText.value) return syncCandidates.value
  const query = syncSearchText.value.toLowerCase()
  return syncCandidates.value.filter((c) =>
    [`${c.first_name} ${c.last_name}`, c.username, c.email, c.employee_id, c.department, c.position, c.role_code]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query))
  )
})

const allSyncSelected = computed(() =>
  syncFilteredCandidates.value.length > 0 && syncFilteredCandidates.value.every((c) => c.selected)
)

const syncSortValue = (c, key) => {
  if (key === 'name') return `${c.first_name} ${c.last_name}`.trim()
  return c[key === 'role' ? 'role_code' : key] ?? ''
}

const syncSortedCandidates = computed(() => {
  const direction = syncSortOrder.value === 'asc' ? 1 : -1
  return [...syncFilteredCandidates.value].sort((a, b) =>
    String(syncSortValue(a, syncSortKey.value)).localeCompare(
      String(syncSortValue(b, syncSortKey.value)),
      undefined,
      { sensitivity: 'base' }
    ) * direction
  )
})

const syncTotalPages = computed(() => Math.max(1, Math.ceil(syncSortedCandidates.value.length / syncPageSize.value)))
const syncPaginatedCandidates = computed(() => {
  const start = (syncCurrentPage.value - 1) * syncPageSize.value
  return syncSortedCandidates.value.slice(start, start + syncPageSize.value)
})
const syncPageStart = computed(() => (syncFilteredCandidates.value.length ? (syncCurrentPage.value - 1) * syncPageSize.value + 1 : 0))
const syncPageEnd = computed(() => Math.min(syncCurrentPage.value * syncPageSize.value, syncFilteredCandidates.value.length))
const syncPageNumbers = computed(() => {
  const total = syncTotalPages.value
  const start = Math.max(1, syncCurrentPage.value - 2)
  const end = Math.min(total, start + 4)
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
})

const syncSortBy = (key) => {
  if (syncSortKey.value === key) {
    syncSortOrder.value = syncSortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    syncSortKey.value = key
    syncSortOrder.value = 'asc'
  }
  syncCurrentPage.value = 1
}

const syncSortIcon = (key) => {
  if (syncSortKey.value !== key) return ''
  return syncSortOrder.value === 'asc' ? '↑' : '↓'
}

const syncGoToPage = (page) => {
  syncCurrentPage.value = Math.min(Math.max(Number(page) || 1, 1), syncTotalPages.value)
}

watch(syncSearchText, () => {
  syncCurrentPage.value = 1
})

watch(syncPageSize, () => {
  syncCurrentPage.value = 1
})

const normalizeUser = (row = {}) => ({
  ...row,
  first_name: row.first_name || '',
  last_name: row.last_name || '',
  username: row.username || '',
  email: row.email || '',
  branch: row.branch || '',
  division_name: row.division_name || '',
  department: row.department || '',
  position: row.position || '',
  status: Number(row.status) === 1 ? 1 : 0,
  roles: Array.isArray(row.roles) ? row.roles : [],
})

const fullName = (user = {}) => `${user.first_name || ''} ${user.last_name || ''}`.trim() || '-'

const branchOptions = computed(() => [...new Set(rows.value.map((r) => r.branch).filter(Boolean))].sort())
const divisionOptions = computed(() => [...new Set(rows.value.map((r) => r.division_name).filter(Boolean))].sort())
const departmentOptions = computed(() => [...new Set(rows.value.map((r) => r.department).filter(Boolean))].sort())

const filteredRows = computed(() => {
  let list = rows.value

  if (appliedSearch.value) {
    const query = appliedSearch.value.toLowerCase()
    list = list.filter((row) =>
      [
        fullName(row),
        row.username,
        row.branch,
        row.department,
        row.division_name,
        row.position,
        row.email,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    )
  }

  if (appliedRole.value) {
    const roleId = Number(appliedRole.value)
    list = list.filter((row) => row.roles.some((role) => Number(role.role_id) === roleId))
  }

  if (appliedBranch.value) list = list.filter((row) => row.branch === appliedBranch.value)
  if (appliedDivision.value) list = list.filter((row) => row.division_name === appliedDivision.value)
  if (appliedDepartment.value) list = list.filter((row) => row.department === appliedDepartment.value)

  return list
})

const sortValue = (row, key) => {
  if (key === 'name') return fullName(row)
  if (key === 'roles') return (row.roles || []).map((role) => role.role_name).join(', ')
  if (key === 'status') return row.status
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
const pageStart = computed(() => (filteredRows.value.length ? (currentPage.value - 1) * pageSize.value + 1 : 0))
const pageEnd = computed(() => Math.min(currentPage.value * pageSize.value, filteredRows.value.length))
const pageNumbers = computed(() => {
  const total = totalPages.value
  const start = Math.max(1, currentPage.value - 2)
  const end = Math.min(total, start + 4)
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
})

const saveDisabled = computed(() => {
  if (saving.value) return true
  if (!activeModalUser.value) return true
  return selectedRoleIds.value.length === 0
})

const roleBadgeClass = (roleCode) => {
  const code = String(roleCode || '').toLowerCase()
  if (code === 'admin') return 'badge-admin'
  if (code === 'approver' || code === 'approver2') return 'badge-approver'
  if (code === 'requester') return 'badge-requester'
  return 'badge-default'
}

const clearFeedback = () => {
  loadError.value = ''
  successMessage.value = ''
}

const requestAdmin = (path, options = {}) => fetchJson(path, options)

const applySearch = () => {
  appliedSearch.value = searchText.value
  appliedRole.value = roleFilter.value
  appliedBranch.value = branchFilter.value
  appliedDivision.value = divisionFilter.value
  appliedDepartment.value = departmentFilter.value
  currentPage.value = 1
}

const resetFilters = () => {
  searchText.value = ''
  roleFilter.value = ''
  branchFilter.value = ''
  divisionFilter.value = ''
  departmentFilter.value = ''
  appliedSearch.value = ''
  appliedRole.value = ''
  appliedBranch.value = ''
  appliedDivision.value = ''
  appliedDepartment.value = ''
  currentPage.value = 1
}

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
  return sortOrder.value === 'asc' ? '↑' : '↓'
}

const goToPage = (page) => {
  currentPage.value = Math.min(Math.max(Number(page) || 1, 1), totalPages.value)
}

const loadData = async () => {
  loading.value = true
  clearFeedback()

  try {
    const [users, roles, orgLookups] = await Promise.all([
      requestAdmin('/api/admin/users'),
      requestAdmin('/api/admin/roles'),
      requestAdmin('/api/admin/org-lookups'),
    ])

    rows.value = Array.isArray(users) ? users.map(normalizeUser) : []
    availableRoles.value = Array.isArray(roles) ? roles : []
    availableDepartments.value = Array.isArray(orgLookups?.departments) ? orgLookups.departments : []
    availableBranches.value = Array.isArray(orgLookups?.branches) ? orgLookups.branches : []
    availablePositions.value = Array.isArray(orgLookups?.positions) ? orgLookups.positions : []
    availableDivisions.value = Array.isArray(orgLookups?.divisions) ? orgLookups.divisions : []
  } catch (err) {
    rows.value = []
    availableRoles.value = []
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    loadError.value = err?.message || 'Failed to load user management data.'
  } finally {
    loading.value = false
  }
}

const resetModalState = () => {
  modalUser.value = null
  selectedUser.value = null
  selectedRoleIds.value = []
  modalActive.value = true
  modalDepartmentId.value = null
  modalBranchId.value = null
  modalPositionId.value = null
  modalDivisionId.value = null
  userSearchInput.value = ''
  searchResults.value = []
  searchDone.value = false
}

const openAddModal = () => {
  clearFeedback()
  isEditMode.value = false
  resetModalState()
  showModal.value = true
}

const openEditModal = (row) => {
  clearFeedback()
  isEditMode.value = true
  modalUser.value = normalizeUser(row)
  selectedUser.value = null
  selectedRoleIds.value = row.roles.map((role) => Number(role.role_id))
  modalActive.value = Number(row.status) === 1
  modalDepartmentId.value = row.department_id ?? null
  modalBranchId.value = row.branch_id ?? null
  modalPositionId.value = row.positin_id ?? null
  modalDivisionId.value = row.division_id ?? null
  searchResults.value = []
  searchDone.value = false
  signatureError.value = ''
  showModal.value = true
}

const handleSignatureFileChange = async (event) => {
  const file = event.target?.files?.[0]
  if (!file || !modalUser.value) return

  signatureSaving.value = true
  signatureError.value = ''
  try {
    const formData = new FormData()
    formData.append('signature', file)
    const data = await requestAdmin(`/api/admin/users/${modalUser.value.user_id}/signature`, {
      method: 'POST',
      body: formData,
    })
    modalUser.value.signatureUrl = data.signatureUrl
    const row = rows.value.find((r) => r.user_id === modalUser.value.user_id)
    if (row) row.signatureUrl = data.signatureUrl
  } catch (err) {
    signatureError.value = err?.message || 'Failed to upload signature.'
  } finally {
    signatureSaving.value = false
    if (signatureFileInput.value) signatureFileInput.value.value = ''
  }
}

const removeSignature = async () => {
  if (!modalUser.value) return
  signatureSaving.value = true
  signatureError.value = ''
  try {
    await requestAdmin(`/api/admin/users/${modalUser.value.user_id}/signature`, { method: 'DELETE' })
    modalUser.value.signatureUrl = null
    const row = rows.value.find((r) => r.user_id === modalUser.value.user_id)
    if (row) row.signatureUrl = null
  } catch (err) {
    signatureError.value = err?.message || 'Failed to remove signature.'
  } finally {
    signatureSaving.value = false
  }
}

const closeModal = () => {
  showModal.value = false
  resetModalState()
}

const searchAdUser = async () => {
  if (!userSearchInput.value) return

  searching.value = true
  searchDone.value = false
  searchResults.value = []
  clearFeedback()

  try {
    const query = encodeURIComponent(userSearchInput.value)
    const data = await requestAdmin(`/api/admin/users/search?q=${query}`)
    searchResults.value = Array.isArray(data) ? data.map(normalizeUser) : []
    searchDone.value = true
  } catch (err) {
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    loadError.value = err?.message || 'Unable to search users.'
  } finally {
    searching.value = false
  }
}

const selectUser = (user) => {
  selectedUser.value = normalizeUser(user)
  modalUser.value = null
  selectedRoleIds.value = Array.isArray(user.roles)
    ? user.roles.map((role) => Number(role.role_id))
    : []
  searchResults.value = []
}

const saveUser = async () => {
  if (saveDisabled.value) return

  saving.value = true
  clearFeedback()

  try {
    if (isEditMode.value && modalUser.value) {
      const confirmed = await runConfirmedAction(
        {
          confirmMessage: `Save changes for ${fullName(modalUser.value)}?`,
          confirmOptions: { confirmLabel: 'Save Changes' },
          loadingMessage: 'Saving user changes...',
        },
        () =>
          Promise.all([
            requestAdmin(`/api/admin/users/${modalUser.value.user_id}/roles`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                role_ids: selectedRoleIds.value,
                status: modalActive.value ? 1 : 0,
              }),
            }),
            requestAdmin(`/api/admin/users/${modalUser.value.user_id}/profile`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                department_id: modalDepartmentId.value,
                branch_id: modalBranchId.value,
                position_id: modalPositionId.value,
                division_id: modalDivisionId.value,
              }),
            }),
          ])
      )
      if (!confirmed.confirmed) return
      successMessage.value = 'User updated successfully.'
    } else if (selectedUser.value) {
      const confirmed = await runConfirmedAction(
        {
          confirmMessage: `Add ${fullName(selectedUser.value)} to the system?`,
          confirmOptions: { confirmLabel: 'Add User' },
          loadingMessage: 'Adding user...',
        },
        () =>
          requestAdmin('/api/admin/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: selectedUser.value.user_id,
              role_ids: selectedRoleIds.value,
            }),
          })
      )
      if (!confirmed.confirmed) return
      successMessage.value = 'User added successfully.'
    }

    await loadData()
    closeModal()
  } catch (err) {
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    loadError.value = err?.message || 'Failed to save user.'
  } finally {
    saving.value = false
  }
}

const openSyncModal = async () => {
  clearFeedback()
  showSyncModal.value = true
  syncError.value = ''
  syncLoaded.value = false
  syncCandidates.value = []
  syncSearchText.value = ''
  syncSortKey.value = 'name'
  syncSortOrder.value = 'asc'
  syncCurrentPage.value = 1
  syncLoading.value = true

  try {
    const data = await requestAdmin('/api/admin/users/ad-sync/preview')
    syncCandidates.value = (Array.isArray(data.newUsers) ? data.newUsers : []).map((u) => ({
      ...u,
      selected: true,
    }))
    syncLoaded.value = true
  } catch (err) {
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    syncError.value = err?.message || 'Failed to fetch AD members.'
  } finally {
    syncLoading.value = false
  }
}

const closeSyncModal = () => {
  showSyncModal.value = false
  syncCandidates.value = []
  syncError.value = ''
  syncLoaded.value = false
}

const toggleSelectAllSync = (event) => {
  const checked = event.target.checked
  syncFilteredCandidates.value.forEach((c) => { c.selected = checked })
}

const confirmSyncImport = async () => {
  const selected = syncCandidates.value.filter((c) => c.selected)
  if (!selected.length) return

  syncImporting.value = true
  try {
    const confirmed = await runConfirmedAction(
      {
        confirmMessage: `Import ${selected.length} user(s) and grant their AD-based role (Approver/Requester)?`,
        confirmOptions: { confirmLabel: 'Import' },
        loadingMessage: 'Importing users from AD...',
      },
      () =>
        requestAdmin('/api/admin/users/ad-sync/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            users: selected.map(({ username, first_name, last_name, email, role_code }) => ({
              username,
              first_name,
              last_name,
              email,
              role_code,
            })),
          }),
        })
    )
    if (!confirmed.confirmed) return

    successMessage.value = `Synced ${confirmed.result?.imported?.length ?? selected.length} user(s) from AD and granted their role.`
    closeSyncModal()
    await loadData()
  } catch (err) {
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    syncError.value = err?.message || 'Failed to import users from AD.'
  } finally {
    syncImporting.value = false
  }
}

onMounted(async () => {
  if (!canManageUsers.value) {
    router.replace('/forbidden')
    return
  }

  await loadData()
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

.page-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.refresh-btn {
  background: #178f43;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 9px 20px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.refresh-btn:hover {
  background: #135c31;
}

.refresh-btn:disabled,
.ghost-btn:disabled,
.search-btn:disabled,
.search-btn-sm:disabled,
.submit-btn:disabled,
.cancel-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ghost-btn {
  background: #fff;
  color: #135c31;
  border: 1px solid #b6d9c3;
  border-radius: 8px;
  padding: 9px 18px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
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
  border-radius: 12px;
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
  grid-template-columns: minmax(0, 2fr) minmax(0, 0.6fr) minmax(0, 0.6fr) minmax(0, 1fr) minmax(0, 0.65fr) auto;
  gap: 12px 16px;
  align-items: center;
}

.search-field {
  min-width: 0;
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
.field-control select {
  border: 1.5px solid #b6d9c3;
  border-radius: 7px;
  padding: 7px 12px;
  font-size: 14px;
  background: #fff;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
}

.search-action {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.search-btn {
  background: #178f43;
  color: #fff;
  border: none;
  border-radius: 7px;
  padding: 8px 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
}

.table-wrapper {
  width: 100%;
  min-width: 0;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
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
  padding: 10px 14px;
  border-bottom: 1px solid #e4f0e8;
  vertical-align: middle;
  overflow-wrap: break-word;
}

.modern-table tr:hover td {
  background: #f4fbf6;
}

.no-data {
  text-align: center;
  color: #5a7a6b;
  padding: 32px;
}

.action-col {
  text-align: center;
}

.icon-btn {
  border: none;
  border-radius: 6px;
  padding: 5px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.edit-btn {
  background: #e6f4ec;
  color: #135c31;
  border: 1px solid #b6d9c3;
}

.edit-btn:hover {
  background: #d0edda;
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

.role-badge {
  display: inline-block;
  border-radius: 5px;
  padding: 2px 8px;
  font-size: 12px;
  font-weight: 600;
  margin: 2px 3px 2px 0;
}

.badge-admin {
  background: #fde8e8;
  color: #b91c1c;
}

.badge-approver {
  background: #e0edff;
  color: #1d4ed8;
}

.badge-requester {
  background: #e6f4ec;
  color: #135c31;
}

.badge-default {
  background: #f3f4f6;
  color: #374151;
}

.status-badge {
  display: inline-block;
  border-radius: 5px;
  padding: 2px 10px;
  font-size: 12px;
  font-weight: 600;
}

.status-active {
  background: #d1fae5;
  color: #065f46;
}

.status-inactive {
  background: #fee2e2;
  color: #991b1b;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.modal-box {
  background: #fff;
  border-radius: 14px;
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.modal-box-wide {
  max-width: 1200px;
}

.modal-box-medium {
  max-width: 680px;
}

.sync-search-field {
  margin-bottom: 12px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px 16px;
  border-bottom: 1px solid #e4f0e8;
}

.modal-header h3 {
  font-size: 17px;
  font-weight: 700;
  color: #135c31;
  margin: 0;
}

.modal-close {
  background: none;
  border: none;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  color: #5a7a6b;
  padding: 4px 8px;
}

.modal-body {
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-group label {
  font-size: 13px;
  font-weight: 600;
  color: #135c31;
}

.req {
  color: #dc2626;
}

.user-search-row {
  display: flex;
  gap: 8px;
}

.user-search-row input {
  flex: 1;
  border: 1.5px solid #b6d9c3;
  border-radius: 7px;
  padding: 8px 12px;
  font-size: 14px;
}

.search-btn-sm {
  background: #178f43;
  color: #fff;
  border: none;
  border-radius: 7px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.search-result-list {
  border: 1.5px solid #b6d9c3;
  border-radius: 8px;
  overflow: hidden;
  max-height: 220px;
  overflow-y: auto;
}

.search-result-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  cursor: pointer;
  font-size: 13px;
  border: none;
  border-bottom: 1px solid #e4f0e8;
  background: #fff;
  text-align: left;
}

.search-result-item:last-child {
  border-bottom: none;
}

.search-result-item:hover {
  background: #f4fbf6;
}

.search-result-item.selected {
  background: #e6f4ec;
}

.user-info-card {
  background: #f4fbf6;
  border: 1.5px solid #b6d9c3;
  border-radius: 8px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.info-row {
  display: flex;
  gap: 10px;
  font-size: 13px;
}

.info-label {
  font-weight: 600;
  color: #135c31;
  min-width: 90px;
}

.org-info-card {
  background: #f4fbf6;
  border: 1.5px solid #b6d9c3;
  border-radius: 8px;
  padding: 14px 16px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 14px;
}

.org-info-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.org-info-item label {
  font-size: 12px;
  font-weight: 700;
  color: #135c31;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.org-info-item select {
  border: 1.5px solid #b6d9c3;
  border-radius: 7px;
  padding: 7px 12px;
  font-size: 14px;
  background: #fff;
  width: 100%;
  box-sizing: border-box;
}

.role-checklist {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.role-check-item {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  font-size: 14px;
}

.role-check-item input[type='checkbox'] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.role-desc {
  font-size: 12px;
}

.muted {
  color: #5a7a6b;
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

.toggle-row {
  display: flex;
  align-items: center;
}

.signature-manage-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.signature-preview {
  width: 200px;
  height: 92px;
  border: 1.5px dashed #b6d9c3;
  border-radius: 10px;
  background: linear-gradient(180deg, #f7fcf9 0%, #eef7f1 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.signature-preview:has(img) {
  border-style: solid;
  background: #fff;
}

.signature-preview img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  padding: 10px;
}

.signature-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: #8aa79a;
}

.signature-empty svg {
  color: #a9cdb8;
}

.signature-empty span {
  font-size: 12px;
  font-weight: 500;
  color: #6f8c7e;
}

.signature-actions {
  display: flex;
  gap: 8px;
}

.hidden-input {
  display: none;
}

.toggle-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
}

.toggle-label input[type='checkbox'] {
  width: 16px;
  height: 16px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 24px 20px;
  border-top: 1px solid #e4f0e8;
}

.cancel-btn {
  background: #f3f4f6;
  color: #374151;
  border: none;
  border-radius: 7px;
  padding: 9px 20px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.submit-btn {
  background: #178f43;
  color: #fff;
  border: none;
  border-radius: 7px;
  padding: 9px 24px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.submit-btn:not(:disabled):hover {
  background: #135c31;
}

@media (max-width: 860px) {
  .summary-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .search-grid {
    grid-template-columns: 1fr;
  }

  .search-action {
    justify-content: stretch;
  }

  .search-action > * {
    flex: 1 1 0;
  }
}

@media (max-width: 640px) {
  .page-shell {
    width: 100%;
    padding: 14px;
  }

  .page-head {
    flex-direction: column;
  }

  .page-actions,
  .search-grid,
  .search-action,
  .user-search-row,
  .info-row {
    flex-direction: column;
    align-items: stretch;
  }

  .inline-field {
    flex-direction: column;
    align-items: stretch;
  }

  .summary-strip {
    grid-template-columns: 1fr;
  }

  .field-control input,
  .field-control select {
    min-width: unset;
    width: 100%;
  }

  .modal-footer {
    flex-direction: column-reverse;
  }
}
</style>
