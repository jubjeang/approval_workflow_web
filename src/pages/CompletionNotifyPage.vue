<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">Completion Notification</h2>
          <p class="page-subtitle">
            Set who is e-mailed when a document is fully approved, and what the e-mail says. Every
            e-mail also carries a link to view the document details (read only). Use
            <code>{DocNo}</code> in the subject to insert the document number.
          </p>
        </div>
        <button class="ghost-btn" type="button" @click="loadData" :disabled="loading || saving">
          Refresh
        </button>
      </div>

      <p v-if="loadError" class="hint-text warn">{{ loadError }}</p>
      <p v-else-if="successMessage" class="hint-text success">{{ successMessage }}</p>
      <p v-if="loading" class="no-data">Loading...</p>

      <div v-for="cfg in configs" :key="cfg.DocTypeId" class="card">
        <div class="card-head">
          <h3>{{ cfg.DocTypeName }}</h3>
          <label class="switch">
            <input type="checkbox" v-model="draft[cfg.DocTypeId].active" :disabled="saving" />
            <span>{{ draft[cfg.DocTypeId].active ? 'Enabled' : 'Disabled' }}</span>
          </label>
        </div>

        <div class="form-row">
          <label>Send to</label>
          <select v-model="draft[cfg.DocTypeId].notifyTarget" :disabled="saving">
            <option value="RECIPIENTS">Recipients listed below</option>
            <option value="REQUESTER">The document requester</option>
          </select>
        </div>
        <div class="form-row">
          <label>Subject</label>
          <input type="text" v-model="draft[cfg.DocTypeId].subjectTemplate" maxlength="300" :disabled="saving" />
        </div>
        <div class="form-row top">
          <label>Message</label>
          <textarea v-model="draft[cfg.DocTypeId].messageText" rows="2" maxlength="1000" :disabled="saving"></textarea>
        </div>
        <div class="form-row">
          <label></label>
          <button
            type="button"
            class="refresh-btn"
            :disabled="saving || !isConfigDirty(cfg) || !isConfigValid(cfg)"
            @click="saveConfig(cfg)"
          >
            Save settings
          </button>
        </div>

        <div class="recipients">
          <h4>{{ draft[cfg.DocTypeId].notifyTarget === 'REQUESTER' ? 'Additional recipients (e-mailed together with the requester)' : 'Recipients' }}</h4>
          <table class="modern-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>E-mail</th>
                <th>Active</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!recipientDrafts(cfg.DocTypeId).length">
                <td colspan="4" class="no-data">
                  No recipients yet - nobody is e-mailed for {{ cfg.DocTypeName }} until one is added.
                </td>
              </tr>
              <tr v-for="rec in recipientDrafts(cfg.DocTypeId)" :key="rec.Id">
                <td><input type="text" v-model="rec.Name" maxlength="200" :disabled="saving" /></td>
                <td><input type="email" v-model="rec.Email" maxlength="200" :disabled="saving" /></td>
                <td class="center"><input type="checkbox" v-model="rec.Active" :disabled="saving" /></td>
                <td class="actions">
                  <button
                    type="button"
                    class="refresh-btn"
                    :disabled="saving || !isRecipientDirty(rec) || !isEmail(rec.Email)"
                    @click="saveRecipient(rec)"
                  >
                    Save
                  </button>
                  <button type="button" class="danger-btn" :disabled="saving" @click="removeRecipient(rec)">
                    Delete
                  </button>
                </td>
              </tr>
              <tr class="add-row">
                <td>
                  <input type="text" v-model="newRec[cfg.DocTypeId].name" placeholder="Name" maxlength="200" :disabled="saving" />
                </td>
                <td>
                  <input type="email" v-model="newRec[cfg.DocTypeId].email" placeholder="name@gfcs.co.th" maxlength="200" :disabled="saving" />
                </td>
                <td class="center">
                  <input type="checkbox" v-model="newRec[cfg.DocTypeId].active" :disabled="saving" />
                </td>
                <td class="actions">
                  <button
                    type="button"
                    class="refresh-btn"
                    :disabled="saving || !isEmail(newRec[cfg.DocTypeId].email)"
                    @click="addRecipient(cfg.DocTypeId)"
                  >
                    + Add
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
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

const configs = ref([])
const recipients = ref([])
const draft = ref({})
const recipientDraft = ref({})
const newRec = ref({})
const loading = ref(false)
const saving = ref(false)
const loadError = ref('')
const successMessage = ref('')

const canManage = () => authStore.hasRole('Admin') || authStore.can('user:manage')
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())

const applyData = (data) => {
  configs.value = data?.configs || []
  recipients.value = data?.recipients || []
  const d = {}
  const n = {}
  for (const cfg of configs.value) {
    d[cfg.DocTypeId] = {
      notifyTarget: cfg.NotifyTarget,
      subjectTemplate: cfg.SubjectTemplate,
      messageText: cfg.MessageText,
      active: !!cfg.Active,
    }
    n[cfg.DocTypeId] = newRec.value[cfg.DocTypeId] || { name: '', email: '', active: true }
  }
  draft.value = d
  newRec.value = n
  const rd = {}
  for (const rec of recipients.value) {
    rd[rec.Id] = { Id: rec.Id, DocTypeId: rec.DocTypeId, Name: rec.Name || '', Email: rec.Email, Active: !!rec.Active }
  }
  recipientDraft.value = rd
}

const recipientDrafts = (docTypeId) =>
  Object.values(recipientDraft.value).filter((r) => r.DocTypeId === docTypeId)

const isConfigDirty = (cfg) => {
  const d = draft.value[cfg.DocTypeId]
  return (
    d.notifyTarget !== cfg.NotifyTarget ||
    d.subjectTemplate !== cfg.SubjectTemplate ||
    d.messageText !== cfg.MessageText ||
    d.active !== !!cfg.Active
  )
}
const isConfigValid = (cfg) => {
  const d = draft.value[cfg.DocTypeId]
  return !!String(d.subjectTemplate || '').trim() && !!String(d.messageText || '').trim()
}
const isRecipientDirty = (rec) => {
  const orig = recipients.value.find((r) => r.Id === rec.Id)
  if (!orig) return false
  return (
    (orig.Name || '') !== (rec.Name || '') ||
    orig.Email !== rec.Email ||
    !!orig.Active !== !!rec.Active
  )
}

const handleError = (err, fallback) => {
  if (err?.status === 403) {
    router.replace('/forbidden')
    return
  }
  loadError.value = err?.message || fallback
}

const jsonOptions = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

const loadData = async () => {
  loading.value = true
  loadError.value = ''
  successMessage.value = ''
  try {
    applyData(await fetchJson('/api/admin/completion-notify'))
  } catch (err) {
    handleError(err, 'Failed to load completion notification settings.')
  } finally {
    loading.value = false
  }
}

const run = async (fn, okMessage, failMessage) => {
  saving.value = true
  loadError.value = ''
  successMessage.value = ''
  try {
    await fn()
    successMessage.value = okMessage
  } catch (err) {
    handleError(err, failMessage)
  } finally {
    saving.value = false
  }
}

const saveConfig = (cfg) =>
  run(
    async () => {
      applyData(
        await fetchJson(`/api/admin/completion-notify/${cfg.DocTypeId}`, jsonOptions('PUT', draft.value[cfg.DocTypeId]))
      )
    },
    `Settings for ${cfg.DocTypeName} saved.`,
    'Failed to save settings.'
  )

const addRecipient = (docTypeId) =>
  run(
    async () => {
      const rec = newRec.value[docTypeId]
      await fetchJson(
        '/api/admin/completion-notify-recipients',
        jsonOptions('POST', { docTypeId, name: rec.name, email: rec.email, active: rec.active })
      )
      newRec.value[docTypeId] = { name: '', email: '', active: true }
      applyData(await fetchJson('/api/admin/completion-notify'))
    },
    'Recipient added.',
    'Failed to add recipient.'
  )

const saveRecipient = (rec) =>
  run(
    async () => {
      await fetchJson(
        `/api/admin/completion-notify-recipients/${rec.Id}`,
        jsonOptions('PUT', { docTypeId: rec.DocTypeId, name: rec.Name, email: rec.Email, active: rec.Active })
      )
      applyData(await fetchJson('/api/admin/completion-notify'))
    },
    'Recipient saved.',
    'Failed to save recipient.'
  )

const removeRecipient = (rec) => {
  if (!window.confirm(`Delete recipient ${rec.Email}?`)) return
  return run(
    async () => {
      await fetchJson(`/api/admin/completion-notify-recipients/${rec.Id}`, { method: 'DELETE' })
      applyData(await fetchJson('/api/admin/completion-notify'))
    },
    'Recipient deleted.',
    'Failed to delete recipient.'
  )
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
  margin-bottom: 20px;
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
  max-width: 720px;
}
.ghost-btn,
.refresh-btn,
.danger-btn {
  border-radius: 8px;
  padding: 8px 16px;
  font-size: 13px;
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
.danger-btn {
  background: #fff;
  color: #dc2626;
  border: 1px solid #f3b4b4;
}
.ghost-btn:disabled,
.refresh-btn:disabled,
.danger-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.card {
  background: #fff;
  border: 1px solid #cfe4d8;
  border-radius: 10px;
  padding: 16px 18px;
  margin-bottom: 18px;
}
.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.card-head h3 {
  margin: 0;
  font-size: 17px;
  color: #135c31;
}
.switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
}
.form-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
.form-row.top {
  align-items: flex-start;
}
.form-row > label {
  width: 90px;
  text-align: right;
  font-weight: 600;
  font-size: 13px;
}
.form-row input[type='text'],
.form-row select,
.form-row textarea {
  flex: 1;
  border: 1.5px solid #b6d9c3;
  border-radius: 7px;
  padding: 7px 10px;
  font-size: 13px;
  background: #fff;
  box-sizing: border-box;
  font-family: inherit;
}
.recipients h4 {
  margin: 14px 0 8px;
  font-size: 14px;
  color: #135c31;
}
.modern-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.modern-table th {
  background: #e9f6ee;
  color: #135c31;
  font-weight: 700;
  padding: 9px 12px;
  text-align: left;
  border-bottom: 2px solid #b6d9c3;
}
.modern-table td {
  padding: 8px 12px;
  border-bottom: 1px solid #e4f0e8;
  vertical-align: middle;
}
.modern-table td input[type='text'],
.modern-table td input[type='email'] {
  width: 100%;
  border: 1.5px solid #b6d9c3;
  border-radius: 7px;
  padding: 6px 10px;
  font-size: 13px;
  box-sizing: border-box;
}
.center {
  text-align: center;
}
.actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
.add-row td {
  background: #f4fbf6;
}
.no-data {
  text-align: center;
  color: #5a7a6b;
  padding: 18px;
}
.hint-text {
  font-size: 13px;
  margin: 0 0 12px;
}
.hint-text.warn {
  color: #dc2626;
}
.hint-text.success {
  color: #166534;
}
</style>
