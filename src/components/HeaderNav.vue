<template>
  <header class="header">
    <div class="left">
      <button
        class="toggle-btn"
        :class="{ 'is-active': !sidebarOpen }"
        @click="$emit('toggle-sidebar')"
        aria-label="Toggle menu"
        :aria-expanded="String(sidebarOpen)"
      >
        <span aria-hidden="true">toggle menu</span>
      </button>

      <img :src="logo" class="logo" alt="GFCS" @click="goMain" />
    </div>

    <div class="right">
      <span class="username">{{ username }}</span>
      <button class="logout-btn" @click="logout">Logout</button>
    </div>
  </header>
</template>

<script setup>
import { useRouter } from 'vue-router'
import logo from '@/assets/images/gfcs_logo_green.png'

defineProps({
  username: String,
  sidebarOpen: {
    type: Boolean,
    default: true,
  },
})

const router = useRouter()

const goMain = () => {
  router.replace('/main')
}

const logout = () => {
  localStorage.clear()
  sessionStorage.clear()
  router.replace('/')
}
</script>

<style scoped>
.header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 60;
  height: 64px;
  background: linear-gradient(90deg, #135f37 0%, #178f43 100%);
  display: flex;
  align-items: center;
  padding: 0 20px;
  gap: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.left {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: 1;
  min-width: 0;
}

.toggle-btn {
  flex-shrink: 0;
  position: relative;
  overflow: hidden;
  width: 40px;
  height: 40px;
  background: transparent;
  border: none;
  border-radius: 10px;
  padding: 0;
  cursor: pointer;
  font-size: 0;
  text-indent: -9999px;
  appearance: none;
  transition: background 0.2s ease, opacity 0.2s ease;
}

.toggle-btn span {
  position: absolute;
  display: block;
  top: 19px;
  left: 10px;
  right: 10px;
  height: 2px;
  background: #ffffff;
  border-radius: 2px;
  transition: transform 0.3s ease;
}

.toggle-btn span::before,
.toggle-btn span::after {
  position: absolute;
  display: block;
  left: 0;
  width: 100%;
  height: 2px;
  background: #ffffff;
  border-radius: 2px;
  content: '';
}

.toggle-btn span::before {
  top: -8px;
}

.toggle-btn span::after {
  bottom: -8px;
}

.toggle-btn:hover {
  background: rgba(255, 255, 255, 0.14);
}

.toggle-btn:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.85);
  outline-offset: 2px;
}

.toggle-btn.is-active span {
  transform: rotate(90deg);
}

.logo {
  height: 36px;
  width: auto;
  flex-shrink: 0;
  cursor: pointer;
  transition: opacity 0.15s ease;
}

.logo:hover {
  opacity: 0.85;
}

.right {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 12px;
}

.username {
  color: #d4f0e0;
  font-size: 14px;
  font-weight: 500;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.logout-btn {
  background: rgba(255, 255, 255, 0.15);
  border: 1.5px solid rgba(255, 255, 255, 0.5);
  color: #ffffff;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;
  white-space: nowrap;
}

.logout-btn:hover {
  background: rgba(255, 255, 255, 0.28);
}

@media (max-width: 768px) {
  .header {
    padding: 0 14px;
  }

  .logo {
    height: 30px;
  }

  .username {
    max-width: 130px;
    font-size: 13px;
  }
}

@media (max-width: 560px) {
  .username {
    display: none;
  }

  .logout-btn {
    padding: 6px 12px;
  }
}
</style>
