<template>
  <Teleport to="body">
    <Transition name="notify-fade">
      <div v-if="dialog" class="notify-backdrop" @click.self="cancel">
        <section class="notify-dialog action-remark-dialog" role="dialog" aria-modal="true" aria-labelledby="action-remark-title">
          <div class="notify-content">
            <h2 id="action-remark-title">{{ dialog.title }}</h2>
            <p>{{ dialog.message }}</p>

            <div class="remark-field">
              <label for="action-remark-input">
                Remark <span v-if="dialog.required" class="required-mark">*</span>
              </label>
              <textarea
                id="action-remark-input"
                v-model="dialog.remark"
                :placeholder="dialog.required ? 'Remark is required' : 'Remark (optional)'"
              ></textarea>
              <p v-if="dialog.error" class="remark-error">{{ dialog.error }}</p>
            </div>

            <div v-if="dialog.requirePoNumber" class="remark-field">
              <label for="action-po-number-input">
                PO Number <span class="required-mark">*</span>
              </label>
              <input
                id="action-po-number-input"
                v-model="dialog.poNumber"
                type="text"
                placeholder="PO Number is required"
              />
              <p v-if="dialog.poNumberError" class="remark-error">{{ dialog.poNumberError }}</p>
            </div>
          </div>

          <div class="notify-actions">
            <button class="notify-btn notify-btn-secondary" type="button" @click="cancel">Cancel</button>
            <button class="notify-btn notify-btn-primary" type="button" @click="confirm">{{ dialog.confirmLabel }}</button>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import { approvalActionState, closeApprovalActionDialog } from '@/services/approvalActionDialog'

const dialog = computed(() => approvalActionState.dialog)

const confirm = () => {
  if (!dialog.value) return
  if (dialog.value.required && !dialog.value.remark.trim()) {
    dialog.value.error = 'Please enter a remark before proceeding.'
    return
  }
  if (dialog.value.requirePoNumber && !dialog.value.poNumber.trim()) {
    dialog.value.poNumberError = 'Please enter a PO Number before proceeding.'
    return
  }
  closeApprovalActionDialog({ confirmed: true, remark: dialog.value.remark, poNumber: dialog.value.poNumber })
}

const cancel = () => closeApprovalActionDialog({ confirmed: false, remark: '', poNumber: '' })
</script>

<style scoped>
.notify-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(12, 22, 17, 0.48);
  backdrop-filter: blur(3px);
}

.notify-dialog {
  width: min(440px, 100%);
  display: grid;
  gap: 16px;
  padding: 22px;
  border: 1px solid #dce7df;
  border-radius: 8px;
  background: #ffffff;
  color: #20362b;
  box-shadow: 0 20px 60px rgba(14, 27, 20, 0.24);
}

.notify-content h2 {
  margin: 2px 0 6px;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.25;
}

.notify-content p {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: #4c5f54;
  font-size: 14px;
  line-height: 1.55;
}

.remark-field {
  margin-top: 16px;
}

.remark-field label {
  display: block;
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 700;
  color: #214332;
}

.required-mark {
  color: #b42318;
}

.remark-field textarea,
.remark-field input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cfd8d4;
  border-radius: 8px;
  font-size: 13px;
  background: #fff;
}

.remark-field textarea {
  min-height: 96px;
  resize: vertical;
}

.remark-error {
  margin: 8px 0 0;
  font-size: 13px;
  color: #b42318;
}

.notify-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.notify-btn {
  min-width: 96px;
  min-height: 40px;
  border: 0;
  border-radius: 6px;
  padding: 9px 16px;
  font-weight: 700;
  cursor: pointer;
}

.notify-btn-primary {
  background: #0f6b3e;
  color: #ffffff;
}

.notify-btn-secondary {
  background: #eef2f0;
  color: #26382f;
}

.notify-fade-enter-active,
.notify-fade-leave-active {
  transition: opacity 160ms ease;
}

.notify-fade-enter-active .notify-dialog,
.notify-fade-leave-active .notify-dialog {
  transition:
    transform 160ms ease,
    opacity 160ms ease;
}

.notify-fade-enter-from,
.notify-fade-leave-to {
  opacity: 0;
}

.notify-fade-enter-from .notify-dialog,
.notify-fade-leave-to .notify-dialog {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
}

@media (max-width: 520px) {
  .notify-backdrop {
    align-items: end;
    padding: 16px;
  }

  .notify-dialog {
    padding: 18px;
  }

  .notify-actions {
    flex-direction: column-reverse;
  }

  .notify-btn {
    width: 100%;
  }
}
</style>
