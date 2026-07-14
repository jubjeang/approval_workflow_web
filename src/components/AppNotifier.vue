<template>
  <Teleport to="body">
    <Transition name="notify-fade">
      <div v-if="dialog" class="notify-backdrop" @click.self="dismiss">
        <section class="notify-dialog" :class="`notify-${dialog.type}`" role="dialog" aria-modal="true" aria-labelledby="notify-title">
          <div class="notify-mark" aria-hidden="true">
            <span v-if="!dialog.loading">{{ markSymbol }}</span>
            <span v-else class="notify-spinner"></span>
          </div>

          <div class="notify-content">
            <h2 id="notify-title">{{ dialog.title }}</h2>
            <p>{{ dialog.message }}</p>
          </div>

          <div class="notify-actions">
            <button v-if="dialog.showCancel && !dialog.loading" class="notify-btn notify-btn-secondary" type="button" @click="cancel">
              {{ dialog.cancelLabel }}
            </button>
            <button v-if="!dialog.loading" class="notify-btn notify-btn-primary" type="button" @click="confirm">
              {{ dialog.confirmLabel }}
            </button>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { closeNotification, notifyState } from '@/services/notify'

const dialog = computed(() => notifyState.dialog)

const isSuccessDialog = computed(() => {
  const title = String(dialog.value?.title || '').toLowerCase()
  const message = String(dialog.value?.message || '').toLowerCase()
  return dialog.value?.type === 'success' || title.includes('completed') || message.includes('successfully')
})

const markSymbol = computed(() => {
  if (dialog.value?.loading) return ''
  if (isSuccessDialog.value) return '✓'
  return '!'
})

const confirm = () => closeNotification(true)
const cancel = () => closeNotification(false)
const dismiss = () => {
  if (dialog.value?.loading) return
  if (dialog.value?.showCancel) {
    cancel()
  } else {
    confirm()
  }
}

const handleKeydown = (event) => {
  if (!dialog.value) return
  if (dialog.value.loading) return
  if (event.key === 'Escape') dismiss()
  if (event.key === 'Enter') confirm()
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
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
  grid-template-columns: 48px 1fr;
  gap: 16px;
  padding: 22px;
  border: 1px solid #dce7df;
  border-radius: 8px;
  background: #ffffff;
  color: #20362b;
  box-shadow: 0 20px 60px rgba(14, 27, 20, 0.24);
}

.notify-mark {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #e9f3ee;
  color: #0f6b3e;
}

.notify-mark span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 800;
  line-height: 1;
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

.notify-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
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

.notify-loading .notify-mark {
  background: #eaf4ee;
  color: #0f6b3e;
}

.notify-spinner {
  width: 22px;
  height: 22px;
  border: 3px solid rgba(15, 107, 62, 0.18);
  border-top-color: #0f6b3e;
  border-radius: 50%;
  animation: notify-spin 0.8s linear infinite;
}

.notify-dialog:not(.notify-success) .notify-mark,
.notify-error .notify-mark {
  background: #fde8e8;
  color: #b42318;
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

@keyframes notify-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 520px) {
  .notify-backdrop {
    align-items: end;
    padding: 16px;
  }

  .notify-dialog {
    grid-template-columns: 40px 1fr;
    gap: 12px;
    padding: 18px;
  }

  .notify-mark {
    width: 40px;
    height: 40px;
  }

  .notify-actions {
    flex-direction: column-reverse;
  }

  .notify-btn {
    width: 100%;
  }
}
</style>
