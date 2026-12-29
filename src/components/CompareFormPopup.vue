<template>
  <div class="cfp-backdrop" @click.self="close">
    <section class="cfp-modal" role="dialog" aria-modal="true" aria-labelledby="cfp-title">
      <header class="cfp-header">
        <h3 id="cfp-title">Compare Form {{ docNo }}</h3>
        <button class="cfp-close" type="button" aria-label="Close" @click="close">Close</button>
      </header>

      <div class="cfp-body">
        <div v-if="loading" class="cfp-state">Loading...</div>
        <div v-else-if="error" class="cfp-state cfp-error">{{ error }}</div>
        <template v-else-if="data">
          <div class="cfp-company">Guardforce Cash Solutions Security (Thailand) Company Limited</div>
          <div class="cfp-heading">Price Comparison Form</div>

          <div class="cfp-meta">
            <div><span>Document No.</span><b>{{ data.docNo }}</b></div>
            <div v-if="data.projectTitle"><span>Project Title</span><b>{{ data.projectTitle }}</b></div>
            <div v-if="data.category"><span>Category</span><b>{{ data.category }}</b></div>
            <div v-if="data.currency"><span>Currency</span><b>{{ data.currency }}</b></div>
          </div>

          <div class="cfp-table-wrap">
            <table class="cfp-table">
              <thead>
                <tr>
                  <th rowspan="2">No</th>
                  <th rowspan="2">Item Code</th>
                  <th rowspan="2">Description</th>
                  <th rowspan="2">Unit</th>
                  <th rowspan="2">Qty</th>
                  <th rowspan="2">Current Price</th>
                  <th v-for="(v, i) in data.vendors" :key="`h${i}`" colspan="2" class="cfp-center">
                    {{ v.VendorName || `Vendor ${i + 1}` }}
                  </th>
                  <th rowspan="2">Price Variance %</th>
                </tr>
                <tr>
                  <template v-for="(v, i) in data.vendors" :key="`s${i}`">
                    <th class="cfp-center">Price/Unit</th>
                    <th class="cfp-center">Total</th>
                  </template>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in data.items" :key="item.Id">
                  <td class="cfp-center">{{ index + 1 }}</td>
                  <td>{{ item.ItemCode || '-' }}</td>
                  <td>{{ item.Description || '-' }}</td>
                  <td>{{ item.Unit || '-' }}</td>
                  <td class="cfp-num">{{ item.Quantity ? fmt(item.Quantity) : '-' }}</td>
                  <td class="cfp-num">{{ item.CurrentPrice ? fmt(item.CurrentPrice) : '-' }}</td>
                  <template v-for="(v, i) in data.vendors" :key="`p${item.Id}-${i}`">
                    <td class="cfp-num">{{ priceOf(item, v, 'price') }}</td>
                    <td class="cfp-num">{{ priceOf(item, v, 'total') }}</td>
                  </template>
                  <td class="cfp-num">
                    {{ item.PriceVariancePercent != null ? fmt(item.PriceVariancePercent) : '-' }}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="6" class="cfp-end">Total</td>
                  <template v-for="(v, i) in data.vendors" :key="`t${i}`">
                    <td></td>
                    <td class="cfp-num">{{ fmt(total(v)) }}</td>
                  </template>
                  <td></td>
                </tr>
                <tr>
                  <td colspan="6" class="cfp-end">VAT ({{ fmt(data.vatRate) }}%)</td>
                  <template v-for="(v, i) in data.vendors" :key="`v${i}`">
                    <td></td>
                    <td class="cfp-num">{{ fmt((total(v) * data.vatRate) / 100) }}</td>
                  </template>
                  <td></td>
                </tr>
                <tr>
                  <td colspan="6" class="cfp-end">Grand Total</td>
                  <template v-for="(v, i) in data.vendors" :key="`g${i}`">
                    <td></td>
                    <td class="cfp-num">{{ fmt(total(v) * (1 + data.vatRate / 100)) }}</td>
                  </template>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div class="cfp-comment">
            <label>Procurement Comment ความเห็นของแผนกจัดซื้อ</label>
            <div class="cfp-comment-text">{{ data.procurementComment || '-' }}</div>
          </div>

          <table class="cfp-table cfp-terms">
            <thead>
              <tr>
                <th style="width: 18%">Terms</th>
                <th v-for="(v, i) in data.vendors" :key="`th${i}`" class="cfp-center">
                  {{ v.VendorName || `Vendor ${i + 1}` }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="term in terms" :key="term.key">
                <td class="cfp-term-label">{{ term.label }}</td>
                <td v-for="(v, i) in data.vendors" :key="`${term.key}${i}`">
                  {{ v[term.key] || '-' }}
                </td>
              </tr>
            </tbody>
          </table>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { fetchJson } from '@/services/api'

// fetchUrl: optional override for pages without a login (e-mail "view" link), see PublicDocumentView.vue.
const props = defineProps({
  docNo: { type: String, required: true },
  fetchUrl: { type: String, default: '' },
})
const emit = defineEmits(['close'])

const API_BASE = import.meta.env.VITE_API_APP_URL
const loading = ref(true)
const error = ref('')
const data = ref(null)

const terms = [
  { key: 'PaymentTerm', label: 'Payment Term' },
  { key: 'Warranty', label: 'Warranty' },
  { key: 'DeliveryLeadTime', label: 'Delivery Lead Time' },
  { key: 'PriceValidity', label: 'Price Validity' },
  { key: 'Remark', label: 'Remark' },
]

const fmt = (value) =>
  (Number(value) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const priceOf = (item, vendor, field) => {
  const p = (item.prices || []).find((x) => x.vendorId === vendor.Id)
  return p && Number(p[field]) ? fmt(p[field]) : '-'
}

const total = (vendor) =>
  (data.value?.items || []).reduce((sum, item) => {
    const p = (item.prices || []).find((x) => x.vendorId === vendor.Id)
    return sum + Number(p?.total || 0)
  }, 0)

const close = () => emit('close')

onMounted(async () => {
  try {
    data.value = await fetchJson(
      props.fetchUrl ||
        `${API_BASE}/api/approvals/compare-form-detail?docNo=${encodeURIComponent(props.docNo)}`
    )
  } catch (err) {
    error.value = err.message || 'Could not load the Compare Form.'
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.cfp-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
  padding: 16px;
}
.cfp-modal {
  background: #f3f6f4;
  border-radius: 8px;
  width: min(1100px, 100%);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
}
.cfp-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  background: #e9eeeb;
  border-radius: 8px 8px 0 0;
}
.cfp-header h3 {
  margin: 0;
  font-size: 18px;
}
.cfp-close {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
}
.cfp-body {
  padding: 16px 20px 20px;
  overflow: auto;
}
.cfp-state {
  padding: 24px;
  text-align: center;
}
.cfp-error {
  color: #b00020;
}
.cfp-company {
  font-size: 12px;
  color: #555;
}
.cfp-heading {
  font-size: 20px;
  font-weight: 700;
  color: #1b5e3b;
  margin: 2px 0 12px;
}
.cfp-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 28px;
  margin-bottom: 12px;
  font-size: 13px;
}
.cfp-meta span {
  color: #666;
  margin-right: 6px;
}
.cfp-table-wrap {
  overflow-x: auto;
}
.cfp-table {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
  font-size: 13px;
}
.cfp-table th,
.cfp-table td {
  border: 1px solid #d5ddd8;
  padding: 6px 8px;
}
.cfp-table thead th {
  background: #cfe3d8;
  font-weight: 600;
}
.cfp-table tfoot td {
  background: #f1f6f3;
  font-weight: 700;
}
.cfp-center {
  text-align: center;
}
.cfp-num {
  text-align: right;
  white-space: nowrap;
}
.cfp-end {
  text-align: right;
}
.cfp-comment {
  margin: 14px 0;
}
.cfp-comment label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 4px;
}
.cfp-comment-text {
  background: #fff;
  border: 1px solid #d5ddd8;
  border-radius: 4px;
  padding: 8px 10px;
  white-space: pre-wrap;
}
.cfp-term-label {
  font-weight: 600;
}
</style>
