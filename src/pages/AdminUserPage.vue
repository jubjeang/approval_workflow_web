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
        <div class="summary-card">
          <span class="summary-label">Permissions</span>
          <strong>{{ availablePermissionCount }}</strong>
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
              <th class="sortable" @click="sortBy('permissions')">Access Summary <span>{{ sortIcon('permissions') }}</span></th>
              <th class="sortable" @click="sortBy('status')">Status <span>{{ sortIcon('status') }}</span></th>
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
                <div class="access-summary">
                  <span v-if="row.permissions.length" class="permission-count">
                    {{ row.permissions.length }} permissions
                  </span>
                  <span v-else class="muted">No permissions</span>
                  <span v-if="permissionSummary(row.permissions)" class="permission-summary-text">
                    {{ permissionSummary(row.permissions) }}
                  </span>
                </div>
              </td>
              <td>
                <span
                  class="status-badge"
                  :class="row.status === 1 ? 'status-active' : 'status-inactive'"
                >
                  {{ row.status === 1 ? 'Active' : 'Inactive' }}
                </span>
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
      <div class="modal-box">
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

          <div v-if="activeModalUser" class="field-group">
            <label>Effective Permissions</label>
            <div v-if="selectedPermissions.length" class="permission-summary-card">
              <div class="permission-summary-head">
                <strong>{{ selectedPermissions.length }} permissions from selected roles</strong>
                <button
                  class="link-btn"
                  type="button"
                  @click="showPermissionDetails = !showPermissionDetails"
                >
                  {{ showPermissionDetails ? 'Hide details' : 'Show details' }}
                </button>
              </div>
              <p class="permission-summary-note">{{ permissionSummary(selectedPermissions) }}</p>
              <div v-if="showPermissionDetails" class="permission-group-list">
                <div
                  v-for="group in selectedPermissionGroups"
                  :key="group.resource"
                  class="permission-group-card"
                >
                  <strong>{{ formatPermissionResource(group.resource) }}</strong>
                  <div class="permission-list">
                    <span
                      v-for="permission in group.items"
                      :key="permission.perm_id || permission.perm_code"
                      class="permission-badge"
                    >
                      {{ formatPermissionAction(permission) }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <p v-else class="hint-text">No permissions mapped from the selected roles.</p>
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
        </div>

        <div class="modal-footer">
          <button class="cancel-btn" type="button" @click="closeModal">Cancel</button>
          <button class="submit-btn" type="button" @click="saveUser" :disabled="saveDisabled">
            {{ saving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Add User' }}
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

const router = useRouter()
const authStore = useAuthStore()
const rows = ref([])
const availableRoles = ref([])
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
const showPermissionDetails = ref(false)

const userSearchInput = ref('')
const searchResults = ref([])
const searchDone = ref(false)

const canManageUsers = computed(() => authStore.hasRole('Admin') || authStore.can('user:manage'))
const activeModalUser = computed(() => modalUser.value || selectedUser.value)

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
  permissions: Array.isArray(row.permissions) ? row.permissions : [],
})

const rolePermissionMap = computed(() =>
  availableRoles.value.reduce((acc, role) => {
    acc[Number(role.role_id)] = Array.isArray(role.permissions) ? role.permissions : []
    return acc
  }, {})
)

const selectedPermissions = computed(() => {
  const map = new Map()
  for (const roleId of selectedRoleIds.value) {
    const permissions = rolePermissionMap.value[Number(roleId)] || []
    for (const permission of permissions) {
      map.set(permission.perm_id ?? permission.perm_code, permission)
    }
  }
  return Array.from(map.values())
})

const availablePermissionCount = computed(() => {
  const keys = new Set()
  for (const role of availableRoles.value) {
    for (const permission of role.permissions || []) {
      keys.add(permission.perm_id ?? permission.perm_code)
    }
  }
  return keys.size
})

const selectedPermissionGroups = computed(() => {
  const groups = {}
  for (const permission of selectedPermissions.value) {
    const resource = permission.resource || 'other'
    if (!groups[resource]) {
      groups[resource] = {
        resource,
        items: [],
      }
    }
    groups[resource].items.push(permission)
  }
  return Object.values(groups)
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
        ...(row.permissions || []).map((permission) => permission.perm_code),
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
  if (key === 'permissions') return (row.permissions || []).length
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

const formatPermissionResource = (resource) => {
  const label = String(resource || 'other').replace(/_/g, ' ')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

const formatPermissionAction = (permission) => {
  const action = String(permission?.action || permission?.perm_code || '')
  return action.replace(/_/g, ' ')
}

const permissionSummary = (permissions = []) => {
  if (!permissions.length) return ''

  const groups = permissions.reduce((acc, permission) => {
    const resource = permission.resource || 'other'
    if (!acc[resource]) acc[resource] = 0
    acc[resource] += 1
    return acc
  }, {})

  return Object.entries(groups)
    .map(([resource, count]) => `${formatPermissionResource(resource)} ${count}`)
    .join(' · ')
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
    const [users, roles] = await Promise.all([
      requestAdmin('/api/admin/users'),
      requestAdmin('/api/admin/roles'),
    ])

    rows.value = Array.isArray(users) ? users.map(normalizeUser) : []
    availableRoles.value = Array.isArray(roles) ? roles : []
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
  userSearchInput.value = ''
  searchResults.value = []
  searchDone.value = false
  showPermissionDetails.value = false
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
  searchResults.value = []
  searchDone.value = false
  showModal.value = true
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
          requestAdmin(`/api/admin/users/${modalUser.value.user_id}/roles`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role_ids: selectedRoleIds.value,
              status: modalActive.value ? 1 : 0,
            }),
          })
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

.permission-badge {
  display: inline-block;
  border-radius: 999px;
  padding: 3px 9px;
  margin: 2px 4px 2px 0;
  background: #eef2ff;
  color: #3730a3;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.access-summary {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 140px;
}

.permission-count {
  font-size: 12px;
  font-weight: 700;
  color: #3730a3;
}

.permission-summary-text {
  font-size: 12px;
  line-height: 1.4;
  color: #5b6474;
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

.role-checklist {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.permission-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.permission-summary-card {
  border: 1px solid #dbe6df;
  border-radius: 10px;
  padding: 12px 14px;
  background: #f8fcf9;
}

.permission-summary-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
}

.permission-summary-head strong {
  font-size: 13px;
  color: #135c31;
}

.permission-summary-note {
  margin: 0;
  font-size: 12px;
  color: #5a7a6b;
}

.permission-group-list {
  display: grid;
  gap: 10px;
  margin-top: 12px;
}

.permission-group-card {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
  padding: 10px 12px;
}

.permission-group-card strong {
  display: block;
  margin-bottom: 8px;
  font-size: 12px;
  color: #1f2937;
}

.link-btn {
  border: none;
  background: transparent;
  color: #2563eb;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  padding: 0;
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
