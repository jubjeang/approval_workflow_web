<template>
  <!-- <span role="button">, not <button>: detail forms sit inside <fieldset disabled>, which blocks button clicks -->
  <span
    v-if="hasValue"
    class="copy-icon-btn"
    :class="{ copied }"
    role="button"
    tabindex="0"
    :title="copied ? 'Copied' : title"
    :aria-label="title"
    @click.stop.prevent="copy"
    @keydown.enter.prevent="copy"
    @keydown.space.prevent="copy"
  >
    <svg v-if="!copied" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"
      />
    </svg>
    <svg v-else viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path fill="currentColor" d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" />
    </svg>
  </span>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'

const props = defineProps({
  text: { type: [String, Number], default: '' },
  title: { type: String, default: 'Copy' },
})

const copied = ref(false)
let timer = null

const value = computed(() => String(props.text ?? '').trim())
// Nothing to copy for a new document (no number yet) or the "-" placeholder.
const hasValue = computed(() => value.value !== '' && value.value !== '-')

const fallbackCopy = (text) => {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  try {
    document.execCommand('copy')
  } finally {
    document.body.removeChild(ta)
  }
}

const copy = async () => {
  const text = value.value
  if (!text) return
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      fallbackCopy(text)
    }
  } catch {
    fallbackCopy(text)
  }
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 1500)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.copy-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  border: 1px solid #cfd8d4;
  border-radius: 6px;
  background: #fff;
  color: #1a6b3c;
  cursor: pointer;
  user-select: none;
}
.copy-icon-btn:hover {
  background: #e8f3ec;
}
.copy-icon-btn.copied {
  color: #15803d;
  border-color: #15803d;
}
</style>
