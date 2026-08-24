<template>
  <MainLayout>
    <section class="report-page">
      <div class="report-toolbar">
        <div>
          <h2 class="page-title">Report</h2>
          <p class="page-subtitle">{{ detail?.DocNo || 'Loading document...' }}</p>
        </div>
        <div class="toolbar-actions">
          <button class="tool-btn ghost" type="button" @click="goBack">Back</button>
          <button class="tool-btn" type="button" :disabled="!canExport" @click="printReport">Print</button>
          <button class="tool-btn" type="button" :disabled="!canExport || exportingPdf" @click="exportPdf">
            {{ exportingPdf ? 'Exporting...' : 'PDF' }}
          </button>
          <button class="tool-btn" type="button" :disabled="!canExport" @click="exportExcel">Excel</button>
        </div>
      </div>

      <div v-if="loading" class="state-card">Loading report...</div>
      <div v-else-if="errorMessage" class="state-card error">{{ errorMessage }}</div>
      <div v-else class="report-stage">
        <div ref="reportSheetRef" class="report-sheet">
          <div v-html="sheetHtml"></div>
        </div>
      </div>
    </section>
  </MainLayout>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
import { useApprovalReport } from '@/utils/useApprovalReport'

const route = useRoute()
const router = useRouter()

const handleUnauthorized = () => {
  localStorage.removeItem('user')
  localStorage.removeItem('authToken')
  localStorage.removeItem('access_token')
  router.replace('/')
}

const {
  loading,
  exportingPdf,
  errorMessage,
  detail,
  sheetHtml,
  reportSheetRef,
  canExport,
  loadReport,
  printReport,
  exportPdf,
  exportExcel,
} = useApprovalReport({
  approvalId: () => route.params.id,
  onUnauthorized: handleUnauthorized,
})

const goBack = () => {
  router.back()
}

onMounted(loadReport)
</script>

<style scoped>
.report-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.report-toolbar {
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

.toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.tool-btn {
  border: none;
  min-width: 74px;
  height: 38px;
  border-radius: 8px;
  background: #178f43;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}

.tool-btn.ghost {
  background: #eef5f0;
  color: #244131;
  border: 1px solid #d7e4dc;
}

.tool-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.state-card {
  background: #fff;
  border: 1px solid #d6e4dc;
  border-radius: 8px;
  padding: 20px;
  color: #43594d;
}

.state-card.error {
  border-color: #f3b5b5;
  color: #b42318;
  background: #fff7f7;
}

.report-stage {
  overflow: auto;
  padding: 16px;
  border: 1px solid #dbe7e0;
  border-radius: 8px;
  background: #eef3f1;
}

.report-sheet {
  width: fit-content;
  min-width: 210mm;
  min-height: 297mm;
  margin: 0 auto;
  padding: 5mm 8mm;
  background: #fff;
  box-shadow: 0 16px 36px rgba(20, 55, 35, 0.16);
  color: #111;
}

:deep(.excel-sheet-canvas) {
  position: relative;
  font-family: Arial, sans-serif;
  background: #fff;
}

:deep(.excel-cell) {
  position: absolute;
  display: flex;
  padding: 1px 3px;
  font-size: 8px;
  line-height: 1.15;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  overflow: hidden;
  background: #fff;
  color: #111;
  font-family: Arial, sans-serif;
  box-sizing: border-box;
}

:deep(.lar-report) {
  width: 194mm;
  min-height: 271mm;
  color: #111;
  font-family: Arial, Tahoma, sans-serif;
  font-size: 10px;
  line-height: 1.25;
  background: #fff;
}

:deep(.lar-head) {
  display: grid;
  grid-template-columns: 1fr 48mm;
  gap: 8mm;
  align-items: start;
  padding-bottom: 5mm;
  border-bottom: 2px solid #111;
}

:deep(.lar-eyebrow) {
  margin: 0 0 2mm;
  color: #16823c;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0;
  text-transform: uppercase;
}

:deep(.lar-head h1) {
  margin: 0;
  font-size: 20px;
  line-height: 1.1;
}

:deep(.lar-doc) {
  display: grid;
  grid-template-columns: 17mm 1fr;
  gap: 2mm;
  padding: 3mm;
  border: 1px solid #111;
}

:deep(.lar-doc strong) {
  min-height: 5mm;
  border-bottom: 1px solid #111;
  text-align: center;
}

:deep(.lar-panel) {
  margin-top: 4mm;
  border: 1px solid #333;
}

:deep(.lar-section-title) {
  padding: 1.5mm 2mm;
  border-bottom: 1px solid #333;
  background: #f0f4f2;
  font-weight: 800;
}

:deep(.lar-grid) {
  display: grid;
  grid-template-columns: 25mm 1fr 25mm 1fr;
}

:deep(.lar-grid label),
:deep(.lar-grid div) {
  min-height: 7mm;
  padding: 1.6mm 2mm;
  border-right: 1px solid #bbb;
  border-bottom: 1px solid #bbb;
}

:deep(.lar-grid label) {
  background: #fafafa;
  font-weight: 800;
}

:deep(.lar-grid div:nth-child(4n)) {
  border-right: 0;
}

:deep(.lar-grid label:nth-last-child(-n + 4)),
:deep(.lar-grid div:nth-last-child(-n + 4)) {
  border-bottom: 0;
}

:deep(.lar-description) {
  min-height: 22mm;
  padding: 2mm;
  white-space: pre-wrap;
}

:deep(.lar-table) {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

:deep(.lar-table th),
:deep(.lar-table td) {
  height: 7mm;
  padding: 1.4mm 2mm;
  border: 1px solid #777;
  vertical-align: top;
  overflow-wrap: anywhere;
}

:deep(.lar-table th) {
  background: #fafafa;
  font-weight: 800;
  text-align: left;
}

:deep(.lar-table tfoot td) {
  font-weight: 800;
  background: #f7faf8;
}

:deep(.lar-table .center) {
  text-align: center;
}

:deep(.lar-table .money) {
  text-align: right;
}

:deep(.lar-two-col) {
  display: grid;
  grid-template-columns: 0.85fr 1.15fr;
  gap: 4mm;
}

:deep(.lar-compact th),
:deep(.lar-compact td) {
  height: 5.8mm;
  padding: 1mm 1.5mm;
}

:deep(.lar-xlsx) {
  width: 190mm;
  min-height: 271mm;
  font-family: Arial, Tahoma, sans-serif;
  font-size: 8.3px;
  line-height: 1.1;
}

:deep(.dar-report) {
  position: relative;
  width: 194mm;
  min-height: 283mm;
  padding-bottom: 11mm;
}

:deep(.lar-xlsx table) {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

:deep(.lar-xlsx td) {
  border: 1px solid #111;
  padding: 1mm 1.2mm;
  color: #000;
  vertical-align: top;
  overflow-wrap: anywhere;
}

:deep(.lar-form-table .c1) { width: 10.5%; }
:deep(.lar-form-table .c2) { width: 10%; }
:deep(.lar-form-table .c3) { width: 12.3%; }
:deep(.lar-form-table .c4) { width: 10.2%; }
:deep(.lar-form-table .c5) { width: 12.3%; }
:deep(.lar-form-table .c6) { width: 10.9%; }
:deep(.lar-form-table .c7) { width: 9.8%; }
:deep(.lar-form-table .c8) { width: 13%; }
:deep(.lar-form-table .c9) { width: 3.8%; }
:deep(.lar-form-table .c10) { width: 7.2%; }

:deep(.dar-form-table .c1) { width: 8%; }
:deep(.dar-form-table .c2) { width: 8%; }
:deep(.dar-form-table .c3) { width: 9%; }
:deep(.dar-form-table .c4) { width: 8%; }
:deep(.dar-form-table .c5) { width: 9%; }
:deep(.dar-form-table .c6) { width: 9%; }
:deep(.dar-form-table .c7) { width: 10%; }
:deep(.dar-form-table .c8) { width: 12%; }
:deep(.dar-form-table .c9) { width: 13%; }
:deep(.dar-form-table .c10) { width: 14%; }

:deep(.lar-blank td) {
  height: 4mm;
  padding: 0;
}

:deep(.lar-title-row td) {
  height: 19mm;
  padding: 0.5mm 1mm;
}

:deep(.dar-report .lar-title-row td) {
  height: 19.5mm;
  border-right: 0;
  border-left: 0;
}

:deep(.dar-report .lar-title-row td:first-child) {
  border-left: 1px solid #111;
}

:deep(.dar-report .lar-title-row td:last-child) {
  border-right: 1px solid #111;
}

:deep(.lar-main-title) {
  font-size: 16px;
  font-weight: 800;
  line-height: 1.3;
  text-align: center;
  vertical-align: middle !important;
}

:deep(.lar-logo-cell) {
  text-align: center;
  vertical-align: middle !important;
}

:deep(.lar-logo-cell img) {
  width: 31mm;
  height: auto;
}

:deep(.lar-info-row td) {
  height: 7.5mm;
}

:deep(.lar-info-row.tall td) {
  height: 10mm;
}

:deep(.dar-report .lar-info-row td) {
  height: 7.2mm;
  padding-top: 0.7mm;
  padding-bottom: 0.7mm;
}

:deep(.dar-report .lar-info-row.tall td) {
  height: 9.6mm;
}

:deep(.check-cell) {
  text-align: center;
  vertical-align: middle !important;
}

:deep(.lar-xlsx .box) {
  width: 2.4mm;
  height: 2.4mm;
  font-size: 0;
}

:deep(.lar-project-title td) {
  height: 5.7mm;
  font-weight: 400;
}

:deep(.lar-project-area td) {
  height: 20mm;
}

:deep(.dar-title-label td) {
  height: 5.4mm;
}

:deep(.dar-title-area td) {
  height: 29mm;
}

:deep(.dar-report .dar-title-area td) {
  height: 26mm;
}

:deep(.dar-spacer-row td) {
  height: 1mm;
  padding: 0;
}

:deep(.dar-bottom-table .lar-summary-row td),
:deep(.dar-bottom-table .lar-summary-sub td) {
  height: 4.4mm;
}

:deep(.dar-bottom-table .lar-approval-row td) {
  height: 8.6mm;
}

:deep(.dar-expense-head td) {
  height: 9.5mm;
  padding: 0.8mm 1.2mm;
  font-weight: 800;
  line-height: 1;
}

:deep(.dar-expense-head .dar-project-head) {
  font-weight: 400;
  vertical-align: bottom;
}

:deep(.dar-expense-head td:nth-child(n + 2)) {
  text-align: center;
  vertical-align: middle;
}

:deep(.dar-expense-head .dar-capital-head),
:deep(.dar-expense-head .dar-expense-label) {
  font-size: 8px;
}

:deep(.dar-expense-head .dar-lease-head) {
  font-size: 8px;
}

:deep(.dar-cost-row td) {
  height: 6.5mm;
}

:deep(.dar-cost-body td) {
  height: 31mm;
  padding: 1.2mm 1.6mm;
}

:deep(.dar-cost-body td:nth-child(n + 2)) {
  vertical-align: top;
}

:deep(.dar-cost-image) {
  width: 76mm;
  height: auto;
  display: block;
  margin-top: 3mm;
}

:deep(.dar-cost-image text) {
  fill: #000;
  font-family: Arial, Tahoma, sans-serif;
  font-size: 12px;
  font-weight: 400;
}

:deep(.dar-cost-image line) {
  stroke: #000;
  stroke-width: 1.5;
  shape-rendering: crispEdges;
}

:deep(.dar-cost-image rect) {
  fill: #000;
  shape-rendering: crispEdges;
}

:deep(.dar-cost-body td:nth-child(4)),
:deep(.dar-expense-head td:nth-child(4)) {
  border-left-width: 2px;
  border-right-width: 2px;
}

:deep(.dar-cost-box) {
  position: relative;
  width: 78mm;
  height: 16mm;
  margin-top: 3.8mm;
  margin-left: 0;
}

:deep(.dar-cost-box span) {
  position: absolute;
  display: block;
  line-height: 1;
}

:deep(.dar-cost-label) { left: 0; top: 4.8mm; }
:deep(.dar-ad-label) { left: 0; top: 8.7mm; }
:deep(.dar-nbv-label) { left: 0; top: 12.6mm; }
:deep(.dar-original) { left: 19mm; top: 0; }
:deep(.dar-revaluation) { left: 42mm; top: 0; }
:deep(.dar-balance) { left: 61mm; top: 0; }
:deep(.dar-cost-dash) { left: 72mm; top: 4.8mm; }
:deep(.dar-ad-dash) { left: 72mm; top: 8.7mm; }
:deep(.dar-nbv-line) {
  left: 18mm;
  top: 14.3mm;
  width: 57mm;
  height: 0;
  border-top: 1px solid #111;
  border-bottom: 1px solid #111;
}
:deep(.dar-nbv-dash) { top: 12.6mm; }
:deep(.dar-nbv-dash-1) { left: 30mm; }
:deep(.dar-nbv-dash-2) { left: 52mm; }
:deep(.dar-nbv-dash-3) { left: 71mm; }

:deep(.lar-expense-head td) {
  height: 11mm;
  font-weight: 800;
}

:deep(.lar-expense-head td:nth-child(n + 2)) {
  text-align: center;
  vertical-align: middle;
}

:deep(.lar-expense-row td) {
  height: 7.4mm;
}

:deep(.lar-total-row td) {
  height: 4.8mm;
}

:deep(.lar-total-row td:nth-child(2)) {
  text-align: right;
}

:deep(.lar-summary-table) {
  margin-top: 0;
}

:deep(.lar-summary-table .s1) { width: 10%; }
:deep(.lar-summary-table .s2) { width: 10.5%; }
:deep(.lar-summary-table .s3) { width: 10.8%; }
:deep(.lar-summary-table .s4) { width: 10.7%; }
:deep(.lar-summary-table .s5) { width: 11%; }
:deep(.lar-summary-table .s6) { width: 10%; }
:deep(.lar-summary-table .s7) { width: 10.7%; }
:deep(.lar-summary-table .s8) { width: 10.8%; }
:deep(.lar-summary-table .s9) { width: 7.5%; }
:deep(.lar-summary-table .s10) { width: 8%; }

:deep(.lar-summary-head td) {
  height: 8.5mm;
  text-align: center;
  vertical-align: middle;
}

:deep(.lar-summary-sub td),
:deep(.lar-summary-row td) {
  height: 5.2mm;
  padding-top: 0.5mm;
  padding-bottom: 0.5mm;
}

:deep(.lar-payment-row td) {
  height: 5.2mm;
}

:deep(.lar-sign-head td) {
  height: 4.8mm;
  font-weight: 800;
  vertical-align: middle;
}

:deep(.lar-sign-blank td) {
  height: 10mm;
}

:deep(.lar-sign-gap td) {
  height: 4.8mm;
  padding: 0;
}

:deep(.lar-approval-head td) {
  height: 4.8mm;
  font-weight: 800;
  vertical-align: middle;
}

:deep(.lar-approval-row td) {
  height: 11.2mm;
}

:deep(.lar-approval-row strong) {
  display: block;
  font-size: 11px;
  line-height: 1.15;
}

:deep(.lar-approval-row small) {
  display: block;
  margin-top: 2mm;
  font-size: 6.5px;
}

:deep(.dar-bottom-table .dar-sign-extra) {
  display: none;
}

:deep(.dar-bottom-table .lar-sign-gap td) {
  height: 4mm;
}

:deep(.lar-footer) {
  display: flex;
  justify-content: space-between;
  padding: 1.2mm 3mm 0;
  color: #000;
  font-size: 8px;
  line-height: 1;
}

:deep(.dar-footer) {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 0;
}

:deep(.lar-xlsx .money) {
  text-align: right;
  white-space: nowrap;
}

:deep(.noncap-report) {
  width: 190mm;
  min-height: 270mm;
  color: #111;
  font-family: Arial, Tahoma, sans-serif;
  font-size: 10px;
  line-height: 1.2;
  background: #fff;
}

:deep(.noncap-head) {
  display: grid;
  grid-template-columns: 1fr 190px;
  min-height: 76px;
  border-bottom: 3px solid #111;
}

:deep(.noncap-heading) { padding: 10px 8px 8px; }
:deep(.noncap-heading h1) { margin: 0 0 24px; font-size: 15px; font-weight: 800; }
:deep(.noncap-kind) { display: flex; align-items: center; gap: 32px; padding-left: 34px; font-size: 15px; }
:deep(.checkbox) { width: 11px; height: 11px; border: 1px solid #111; display: inline-block; }
:deep(.noncap-logo-block) { padding: 6px 8px; }
:deep(.noncap-logo) { color: #16823c; text-align: right; font-size: 22px; font-style: italic; font-weight: 900; }
:deep(.doc-box) { margin-top: 12px; border: 1px solid #111; padding: 6px 8px; }
:deep(.doc-box div) { display: grid; grid-template-columns: 55px 1fr; gap: 8px; min-height: 20px; }
:deep(.noncap-report u) { display: inline-block; min-width: 120px; border-bottom: 1px solid #111; text-decoration: none; font-weight: 400; }
:deep(.doc-box b) { display: block; min-width: 0; width: 100%; border-bottom: 1px solid #111; text-align: center; font-weight: 400; overflow: hidden; }
:deep(.noncap-line) { min-height: 23px; padding: 4px 6px; border-bottom: 1px solid #111; }
:deep(.noncap-line.two),
:deep(.signature-line),
:deep(.payment-line) { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
:deep(.signature-line) { grid-template-columns: 1fr 1fr 1fr; }
:deep(.payment-line) { grid-template-columns: 1.2fr 0.45fr 0.55fr 1fr; }
:deep(.sig-img) { max-height: 12mm; max-width: 100%; object-fit: contain; vertical-align: middle; }
:deep(.checks) { white-space: normal; }
:deep(.noncap-section) { border-bottom: 1px solid #111; }
:deep(.section-label) { padding: 4px 6px; }
:deep(.ruled-area) { min-height: 72px; padding: 5px 10px; white-space: pre-wrap; background-image: repeating-linear-gradient(to bottom, transparent 0, transparent 23px, #111 24px); }
:deep(.indent) { padding-left: 18px; }
:deep(.amount-line) { display: grid; grid-template-columns: auto 150px 1fr; gap: 10px; align-items: center; }
:deep(.amount-line strong) { border-bottom: 1px solid #111; text-align: center; }
:deep(.noncap-sign-table) { width: 100%; border-collapse: collapse; table-layout: fixed; }
:deep(.noncap-sign-table th),
:deep(.noncap-sign-table td) { border: 1px solid #111; padding: 4px 6px; height: 33px; vertical-align: top; text-align: left; }
:deep(.noncap-sign-table th) { height: 22px; font-weight: 800; }
:deep(.noncap-sign-table small) { font-size: 8px; }

:deep(.noncap-v2) {
  width: 190mm;
  min-height: 271mm;
  display: flex;
  flex-direction: column;
  font-size: 8.5px;
  line-height: 1.18;
}

:deep(.noncap-v2 .noncap-form) { border: 1px solid #777; }
:deep(.noncap-v2 .noncap-head) { grid-template-columns: 1fr 145px; min-height: 31mm; border-bottom: 2px solid #111; }
:deep(.noncap-v2 .noncap-heading) { padding: 8mm 2mm 2mm; }
:deep(.noncap-v2 .noncap-heading h1) { margin: 0 0 8mm; font-size: 12px; letter-spacing: 0; }
:deep(.noncap-v2 .noncap-kind) { gap: 9mm; padding-left: 8mm; font-size: 11px; }
:deep(.noncap-v2 .noncap-logo-block) { padding: 3mm 2mm 2mm; }
:deep(.noncap-v2 .noncap-logo) { font-size: 16px; }
:deep(.noncap-v2 .doc-box) { margin-top: 4mm; padding: 2mm; }
:deep(.noncap-v2 .doc-box div) { grid-template-columns: 38px 1fr; min-height: 16px; }
:deep(.noncap-v2 .noncap-line) { min-height: 5.9mm; padding: 1.25mm 1.6mm; }
:deep(.noncap-v2 .ruled-area) { min-height: 20mm; padding: 2mm; background-image: repeating-linear-gradient(to bottom, transparent 0, transparent 6.7mm, #111 6.9mm); }
:deep(.noncap-v2 .amount-line) { grid-template-columns: auto 28mm 1fr; }
:deep(.noncap-v2 .payment-grid) { display: grid; grid-template-columns: 1fr 20mm 22mm 1fr; gap: 5mm; }
:deep(.noncap-v2 .noncap-sign-table th),
:deep(.noncap-v2 .noncap-sign-table td) { height: 10mm; padding: 1.4mm; }
:deep(.noncap-v2 .noncap-sign-table th) { height: 5mm; }
:deep(.noncap-v2 .noncap-footer) { margin-top: auto; display: flex; justify-content: space-between; padding-top: 18mm; font-size: 8px; }

:deep(.noncap-v3) {
  width: 194mm;
  min-height: 271mm;
  display: flex;
  flex-direction: column;
  font-size: 8.4px;
  line-height: 1.16;
}

:deep(.noncap-v3 .noncap-form) { border: 1px solid #8a8a8a; }
:deep(.v3-head) { display: grid; grid-template-columns: 1fr 130px; min-height: 28mm; border-bottom: 2px solid #111; }
:deep(.v3-title-block) { padding: 7.5mm 1.5mm 1.5mm; }
:deep(.v3-title-block h1) { margin: 0 0 7.2mm; font-size: 12.5px; font-weight: 800; letter-spacing: 0; }
:deep(.v3-doc-type) { display: flex; align-items: center; gap: 9mm; padding-left: 7mm; font-size: 12px; }
:deep(.box) { width: 10px; height: 10px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid #111; font-size: 10px; line-height: 1; vertical-align: -1px; }
:deep(.v3-doc-block) { padding: 1.8mm 2mm; }
:deep(.v3-logo) { display: block; width: 34mm; max-width: 100%; height: auto; margin-bottom: 4mm; margin-left: auto; }
:deep(.v3-doc-box) { border: 1px solid #111; padding: 2mm; }
:deep(.v3-doc-box div) { display: grid; grid-template-columns: 35px 1fr; gap: 5px; min-height: 5mm; }
:deep(.v3-doc-box b),
:deep(.noncap-v3 u) { display: inline-block; min-width: 28mm; border-bottom: 1px solid #111; text-decoration: none; font-weight: 600; text-align: center; }
:deep(.v3-doc-box b) { min-width: 0; width: 100%; }
:deep(.v3-line) { min-height: 5.45mm; padding: 1.05mm 1.5mm; border-bottom: 1px solid #111; }
:deep(.v3-two) { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
:deep(.v3-other),
:deep(.v3-indent) { padding-left: 4mm; }
:deep(.v3-section) { border-bottom: 1px solid #111; }
:deep(.v3-section-label) { padding: 1.05mm 1.5mm; }
:deep(.v3-ruled) { min-height: 22mm; padding: 2mm 7mm; white-space: pre-wrap; background-image: repeating-linear-gradient(to bottom, transparent 0, transparent 6.6mm, #111 6.8mm); }
:deep(.v3-amount) { display: grid; grid-template-columns: auto 30mm 1fr; align-items: center; gap: 7mm; }
:deep(.v3-amount strong) { border-bottom: 1px solid #111; text-align: center; }
:deep(.v3-sign) { display: grid; grid-template-columns: 1.2fr 1fr 0.8fr; gap: 3mm; }
:deep(.v3-payment) { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #111; }
:deep(.v3-pay-left),
:deep(.v3-pay-right) { padding: 1.05mm 1.5mm; min-height: 20mm; }
:deep(.v3-pay-right) { border-left: 1px solid #111; }
:deep(.v3-bank) { font-weight: 800; padding-left: 8mm; }
:deep(.v3-email) { border: 1px solid #008b45; color: #111; }
:deep(.v3-sign-table) { width: 100%; border-collapse: collapse; table-layout: fixed; }
:deep(.v3-sign-table th),
:deep(.v3-sign-table td) { border: 1px solid #111; height: 8.2mm; padding: 1mm 1.5mm; vertical-align: top; text-align: left; }
:deep(.v3-sign-table th) { height: 4.8mm; font-weight: 800; }
:deep(.v3-sign-table small) { font-size: 7px; }
:deep(.v3-sign-table .center) { text-align: center; vertical-align: bottom; font-weight: 800; }
:deep(.noncap-v3 .noncap-footer) { margin-top: auto; display: flex; justify-content: space-between; padding-top: 20mm; font-size: 7px; }

/* ── PETTY CASH REPORT PREVIEW ─────────────────────── */
:deep(.pc-report) { width: 194mm; min-height: 271mm; font-family: Arial, Tahoma, sans-serif; font-size: 8px; line-height: 1.2; color: #000; background: #fff; padding: 4mm; box-sizing: border-box; }
:deep(.pc-company) { text-align: center; font-size: 11px; font-weight: bold; color: #8B0000; border: none !important; }
:deep(.pc-logo-row td) { border: none !important; padding: 1mm 2mm; }
:deep(.pc-logo) { height: 10mm; }
:deep(.pc-title) { text-align: center; font-size: 13px; font-weight: bold; border: none !important; }
:deep(.pc-table) { width: 100%; border-collapse: collapse; table-layout: fixed; }
:deep(.pc-table td) { border: 1px solid #555; padding: 1.5mm 2mm; vertical-align: middle; font-size: 8px; }
:deep(.pc-nb) { border: none !important; background: transparent; }
:deep(.pc-box) { display: inline-block; width: 10px; height: 10px; border: 1.5px solid #333; margin-right: 3px; vertical-align: middle; text-align: center; line-height: 10px; font-size: 9px; font-weight: bold; }
:deep(.pc-lbl) { font-weight: bold; white-space: nowrap; }
:deep(.pc-th) { font-weight: bold; text-align: center; background: #6B1010; color: white; }
:deep(.pc-amount) { text-align: right; white-space: nowrap; }
:deep(.pc-center) { text-align: center; }
:deep(.pc-item-row td) { height: 7mm; }
:deep(.pc-total-row td) { font-weight: bold; }
:deep(.pc-tiny td) { height: 3mm; border: none !important; }
:deep(.pc-check-row td) { padding: 1mm 2mm; border: none !important; font-size: 8px; }
:deep(.pc-sig-head td) { font-weight: bold; font-size: 8px; text-align: center; }
:deep(.pc-sig-row td) { height: 14mm; }
:deep(.pc-finance-head td) { font-weight: bold; font-size: 10px; border: none !important; padding-top: 3mm; }
:deep(.pc-remark-extra td) { height: 6mm; border-top: none !important; }
:deep(.pc-sig-gap td) { height: 4mm; border: none !important; }

:deep(.as-report) { width: 196mm; min-height: 0; display: flex; flex-direction: column; font-family: Arial, Tahoma, sans-serif; font-size: 8px; line-height: 1.3; color: #000; background: #fff; }
:deep(.as-report table) { width: 100%; border-collapse: collapse; table-layout: fixed; }
:deep(.as-report td), :deep(.as-report th) { border: none; padding: 0.5mm 1.5mm; vertical-align: middle; overflow-wrap: anywhere; }
:deep(.as-logo-cell) { text-align: center; vertical-align: middle; }
:deep(.as-logo) { max-height: 12mm; max-width: 100%; width: auto; height: auto; display: block; margin: 0 auto; }
:deep(.as-co-name) { font-size: 9px; font-weight: 800; color: #0070C0; text-align: center; vertical-align: bottom; padding-bottom: 1mm; }
:deep(.as-frm-title) { font-size: 10px; font-weight: 900; text-align: center; vertical-align: top; padding-top: 1mm; letter-spacing: 1px; }
:deep(.as-formno-cell) { font-size: 8px; font-weight: 800; text-align: center; vertical-align: middle; }
:deep(.as-head-t) { margin-bottom: 0; }
:deep(.as-info-t) { margin-bottom: 1mm; }
:deep(.as-nb) { border: none !important; }
:deep(.as-red-lbl) { font-weight: 700; font-size: 7.5px; color: #C00000; white-space: nowrap; }
:deep(.as-val) { font-size: 7.5px; border-bottom: 1px solid #bbb !important; }
:deep(.as-rval-box) { font-size: 7.5px; border-bottom: 1px solid #bbb !important; text-align: center; }
:deep(.as-sum-lbl) { font-weight: 800; font-size: 7.5px; color: #C00000; }
:deep(.as-sum-val) { font-weight: 800; font-size: 7.5px; text-align: right; padding-right: 1.5mm; }
:deep(.as-items-t) { flex: 1; margin-top: 1mm; }
:deep(.as-ih th) { font-weight: 800; font-size: 7.5px; text-align: center; vertical-align: middle; height: 7mm; border: 1px solid #666 !important; padding: 0.5mm; }
:deep(.as-item-row td) { height: 5.5mm; padding: 0.4mm 1.5mm; border: 1px solid #ccc !important; border-bottom: 1px dashed #aaa !important; }
:deep(.as-remark-row td) { height: 5mm; font-size: 7px; border: 1px solid #ccc !important; }
:deep(.as-total-row td) { height: 6mm; border-top: 2px solid #555 !important; border: 1px solid #666 !important; }
:deep(.as-r) { text-align: right; }
:deep(.as-b) { font-weight: 700; }
:deep(.as-sign-t th), :deep(.as-sign-t td) { border: 1px solid #666 !important; padding: 0.5mm 1.5mm; }
:deep(.as-sh th) { height: 6mm; font-size: 7.5px; font-weight: 800; text-align: left; }
:deep(.as-sign-row td) { height: 10mm; vertical-align: top; padding-top: 1mm; font-size: 7.5px; }
:deep(.as-bank-return) { padding: 2mm 0 0; font-size: 7px; }
:deep(.as-bank-return div) { margin-bottom: 0.5mm; }

:deep(.csr-page) { width: 194mm; min-height: 271mm; font-family: Arial, Tahoma, sans-serif; font-size: 9px; color: #111; padding: 6mm 8mm 8mm; margin-top: 10mm; border: 1px solid #ccc; background: #fff; }
:deep(.csr-company) { text-align: center; font-size: 10px; font-weight: bold; margin-bottom: 1mm; }
:deep(.csr-title) { text-align: center; font-size: 13px; font-weight: bold; margin-bottom: 4mm; text-decoration: underline; }
:deep(.csr-table) { width: 100%; border-collapse: collapse; table-layout: fixed; }
:deep(.csr-table th), :deep(.csr-table td) { border: 1px solid #555; padding: 1.5mm 2mm; vertical-align: middle; font-size: 9px; }
:deep(.csr-table th) { background: #1a5c36; color: #fff; font-weight: bold; text-align: center; }
:deep(.csr-center) { text-align: center; }
:deep(.csr-amount) { text-align: right; white-space: nowrap; }
:deep(.csr-total td) { border-top: 2px solid #333; font-weight: bold; }
:deep(.csr-total-lbl) { text-align: right; }
:deep(.csr-total-val) { text-align: right; }

@media (max-width: 900px) {
  .report-toolbar {
    flex-direction: column;
  }

  .toolbar-actions {
    justify-content: flex-start;
  }

  .report-stage {
    padding: 8px;
  }

  .report-sheet {
    transform-origin: top left;
    width: 210mm;
  }
}

@media print {
  :global(html),
  :global(body) {
    width: 210mm;
    height: 297mm;
    margin: 0 !important;
    padding: 0 !important;
    background: #fff;
  }

  :global(body *) {
    visibility: hidden !important;
  }

  .report-sheet,
  .report-sheet * {
    visibility: visible !important;
  }

  :global(.layout) {
    padding-top: 0 !important;
    display: block !important;
  }

  :global(.body) {
    height: auto !important;
  }

  :global(header),
  :global(.side-menu),
  .report-toolbar {
    display: none !important;
  }

  :global(.content) {
    width: 100% !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: visible !important;
    background: #fff !important;
  }

  :global(.layout),
  :global(.body),
  :global(.content),
  .report-page,
  .report-stage {
    position: static !important;
    display: block !important;
    width: 210mm !important;
    height: 297mm !important;
    max-width: none !important;
    max-height: none !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    background: #fff !important;
    box-shadow: none !important;
    overflow: visible !important;
  }

  .report-sheet {
    position: relative !important;
    display: block !important;
    width: 210mm !important;
    height: 297mm !important;
    min-width: 0 !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 7mm !important;
    border: 0 !important;
    background: #fff !important;
    box-shadow: none !important;
    overflow: hidden !important;
    page-break-after: auto !important;
    break-after: auto !important;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
  }

  :deep(.noncap-report) {
    width: 196mm !important;
    min-height: 0 !important;
    transform: none !important;
    transform-origin: top left !important;
  }

  :deep(.noncap-v3) {
    width: 196mm !important;
  }

  @page {
    size: A4;
    margin: 0;
  }
}
</style>
