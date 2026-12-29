<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">Petty Cash Settlement Budget</h2>
          <p class="page-subtitle">
            Set each department's budget cap for a single Petty Cash Settlement document (not a
            monthly pool - every new document starts fresh against the full amount).
          </p>
        </div>
        <button class="ghost-btn" type="button" @click="loadData" :disabled="loading || saving">
          Refresh
        </button>
      </div>

      <div class="table-wrapper">
        <p v-if="loadError" class="hint-text warn">{{ loadError }}</p>
        <p v-else-if="successMessage" class="hint-text success">{{ successMessage }}</p>

        <table class="modern-table">
          <thead>
            <tr>
              <th>Department</th>
              <th>Budget Amount (THB)</th>
              <th>Last Updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="4" class="no-data">Loading...</td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="4" class="no-data">No departments found</td>
            </tr>
            <tr v-for="row in rows" :key="row.DepartmentId">
              <td><strong>{{ row.DepartmentName }}</strong></td>
              <td>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  class="budget-input"
                  v-model.number="draftBudget[row.DepartmentId]"
                  :disabled="saving"
                />
              </td>
              <td class="muted">
                {{ row.UpdatedAt ? new Date(row.UpdatedAt).toLocaleString() : '-' }}
              </td>
              <td>
                <button
                  type="button"
                  class="refresh-btn"
                  :disabled="saving || !isDirty(row) || draftBudget[row.DepartmentId] < 0"
                  @click="saveBudget(row)"
                >
                  Save
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </MainLayout>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
import { fetchJson } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const rows = ref([])
const draftBudget = ref({})
const loading = ref(false)
const saving = ref(false)
const loadError = ref('')
const successMessage = ref('')

const canManage = () => authStore.hasRole('Admin') || authStore.can('user:manage')

const isDirty = (row) => Number(draftBudget.value[row.DepartmentId]) !== Number(row.BudgetAmount)

const replaceRows = (data) => {
  rows.value = Array.isArray(data) ? data : []
  const draft = {}
  for (const row of rows.value) {
    draft[row.DepartmentId] = Number(row.BudgetAmount)
  }
  draftBudget.value = draft
}

const loadData = async () => {
  loading.value = true
  loadError.value = ''
  successMessage.value = ''
  try {
    replaceRows(await fetchJson('/api/admin/pettycash-settlement-budgets'))
  } catch (err) {
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    loadError.value = err?.message || 'Failed to load Petty Cash Settlement budgets.'
  } finally {
    loading.value = false
  }
}

const saveBudget = async (row) => {
  const budgetAmount = Number(draftBudget.value[row.DepartmentId])
  if (!Number.isFinite(budgetAmount) || budgetAmount < 0) return

  saving.value = true
  loadError.value = ''
  successMessage.value = ''
  try {
    const updated = await fetchJson(`/api/admin/pettycash-settlement-budgets/${row.DepartmentId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budgetAmount }),
    })
    replaceRows(updated)
    successMessage.value = `Budget for ${row.DepartmentName} updated to ${budgetAmount.toFixed(2)}.`
  } catch (err) {
    if (err?.status === 403) {
      router.replace('/forbidden')
      return
    }
    loadError.value = err?.message || 'Failed to update Petty Cash Settlement budget.'
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  if (!canManage()) {
    router.replace('/forbidden')
    return
  }
  await loadData()
})
</script>

<style scoped>
.page-shell {
  width: min(100%, 1100px);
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
  max-width: 640px;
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

.budget-input {
  border: 1.5px solid #b6d9c3;
  border-radius: 7px;
  padding: 7px 12px;
  font-size: 14px;
  background: #fff;
  width: 160px;
  box-sizing: border-box;
  text-align: right;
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
</style>
