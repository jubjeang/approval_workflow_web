<template>
  <MainLayout>
    <section class="page-shell">
      <div class="page-head">
        <div>
          <h2 class="page-title">Create New Document</h2>
          <p class="page-subtitle">Select a document type to continue</p>
        </div>
        <button class="back-btn" @click="router.push('/approvals')">Back to List</button>
      </div>

      <div v-if="loading" class="state-card">Loading document types...</div>
      <div v-else-if="error" class="state-card error">{{ error }}</div>
      <div v-else-if="!docTypes.length" class="state-card">No document types available.</div>
      <div v-else class="type-grid">
        <button
          v-for="docType in docTypes"
          :key="docType.Id"
          class="type-card"
          @click="select(docType)"
        >
          <span class="type-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path :d="getIcon(docType.DocType)" />
            </svg>
          </span>
          <span class="type-name">{{ docType.DocType }}</span>
          <span class="type-desc">{{ getDescription(docType.DocType) }}</span>
        </button>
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
import { resolveTemplateKey } from '@/utils/reportTemplate'

const router = useRouter()
const authStore = useAuthStore()
const API_BASE = import.meta.env.VITE_API_APP_URL

const loading = ref(true)
const error = ref('')
const docTypes = ref([])

const iconPaths = {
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

const descriptions = {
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

const docTypeSortWeight = (docTypeName) => (resolveTemplateKey(docTypeName) === 'freeform' ? 0 : 1)

const getIcon = (docTypeName) => {
  const key = resolveTemplateKey(docTypeName)
  return iconPaths[key] || iconPaths.default
}

const getDescription = (docTypeName) => {
  const key = resolveTemplateKey(docTypeName)
  return descriptions[key] || descriptions.default
}

const select = (docType) => {
  router.push({ path: '/approvals', query: { createType: docType.Id } })
}

onMounted(async () => {
  if (!authStore.user) {
    router.replace('/')
    return
  }
  if (!authStore.hasRole('Requester')) {
    router.replace('/approvals')
    return
  }
  try {
    const data = await fetchJson(`${API_BASE}/api/doc-types`)
    docTypes.value = Array.isArray(data)
      ? data
          .map((item) => ({ Id: Number(item.Id), DocType: item.DocType }))
          .sort((a, b) => docTypeSortWeight(a.DocType) - docTypeSortWeight(b.DocType))
      : []
  } catch {
    error.value = 'Failed to load document types.'
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.page-shell {
  display: flex;
  flex-direction: column;
  gap: 24px;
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
.back-btn {
  border: 1.5px solid #b5cfc0;
  border-radius: 10px;
  padding: 10px 18px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  background: #fff;
  color: #1f5130;
  transition: background 0.15s, border-color 0.15s;
  white-space: nowrap;
}
.back-btn:hover {
  background: #e6f2eb;
  border-color: #1a8f45;
}
.state-card {
  padding: 32px;
  text-align: center;
  color: #5d6f64;
  background: #fff;
  border-radius: 12px;
  border: 1px solid #e0e8e3;
}
.state-card.error {
  color: #b00020;
}
.type-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.type-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 32px 20px;
  background: #fff;
  border: 2px solid #e0e8e3;
  border-radius: 14px;
  cursor: pointer;
  text-align: center;
  transition: border-color 0.18s, box-shadow 0.18s, transform 0.15s;
}
.type-card:hover {
  border-color: #1a8f45;
  box-shadow: 0 6px 20px rgba(26, 143, 69, 0.12);
  transform: translateY(-2px);
}
.type-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  background: #e8f5ee;
  border-radius: 14px;
  color: #1a8f45;
}
.type-icon svg {
  width: 28px;
  height: 28px;
  fill: currentColor;
}
.type-name {
  font-size: 16px;
  font-weight: 700;
  color: #1f5130;
  line-height: 1.2;
}
.type-desc {
  font-size: 13px;
  color: #5d6f64;
  line-height: 1.4;
}
@media (max-width: 900px) {
  .type-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 540px) {
  .type-grid {
    grid-template-columns: 1fr;
  }
  .type-card {
    flex-direction: row;
    text-align: left;
    padding: 18px 20px;
    gap: 16px;
  }
  .type-name,
  .type-desc {
    text-align: left;
  }
}
</style>
