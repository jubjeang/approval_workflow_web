<template>
  <aside class="side-menu" :class="{ closed: !open }">
    <nav v-if="open">
      <div
        v-for="menu in visibleMenus"
        :key="menu.path"
        class="menu-item"
        :class="{ active: isActive(menu.path) }"
        @click="go(menu.path)"
      >
        <span class="menu-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path :d="menu.icon" />
          </svg>
        </span>
        <span class="menu-label">{{ menu.label }}</span>
      </div>
    </nav>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

defineProps({
  open: {
    type: Boolean,
    default: true,
  },
})

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const baseMenus = [
  {
    label: 'My List',
    path: '/approvals',
    icon: 'M5 5h4v4H5V5zm5 0h4v4h-4V5zm5 0h4v4h-4V5zM5 10h4v4H5v-4zm5 0h4v4h-4v-4zm5 0h4v4h-4v-4zM5 15h4v4H5v-4zm5 0h4v4h-4v-4zm5 0h4v4h-4v-4z',
    hidden: () => false,
  },
  {
    label: 'All List',
    path: '/approvals/all',
    icon: 'M4 5h16v2H4V5zm0 6h16v2H4v-2zm0 6h10v2H4v-2zm13.5-.5 1.5 1.5 3-3.5',
    hidden: () => !(authStore.hasRole('Admin') || authStore.hasRole('Secretary_Director')),
  },
  {
    label: 'Pending Approvals',
    path: '/main/waiting',
    icon: 'M12 3.75A8.25 8.25 0 1 0 20.25 12 8.26 8.26 0 0 0 12 3.75zm0 1.5A6.75 6.75 0 1 1 5.25 12 6.76 6.76 0 0 1 12 5.25zm.75 2.5h-1.5V12a.75.75 0 0 0 .75.75H16v-1.5h-3.25V7.75z',
    hidden: () => false,
  },
  {
    label: 'User Management',
    path: '/admin/users',
    icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    hidden: () => !(authStore.hasRole('Admin') || authStore.can('user:manage')),
  },
  {
    label: 'Approver2 Config',
    path: '/admin/approver2-config',
    icon: 'M12 3.5 19.5 7v5.2c0 4.3-3.1 7.3-7.5 8.3-4.4-1-7.5-4-7.5-8.3V7L12 3.5zm0 1.7L6 8v4.2c0 3.4 2.3 5.7 6 6.8 3.7-1.1 6-3.4 6-6.8V8l-6-2.8zm-1 4.1h2v2h2v2h-2v2h-2v-2H9v-2h2v-2z',
    hidden: () => !(authStore.hasRole('Admin') || authStore.can('user:manage')),
  },
  {
    label: 'Petty Cash Budget',
    path: '/admin/pettycash-budget',
    icon: 'M4 6h16v2H4V6zm0 4h16v8H4v-8zm2 2v4h12v-4H6zm3 1h2v2H9v-2z',
    hidden: () => !(authStore.hasRole('Admin') || authStore.can('user:manage')),
  },
  {
    label: 'Completion Notification',
    path: '/admin/completion-notify',
    icon: 'M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v9a2.5 2.5 0 0 1-2.5 2.5H9l-4 3v-3.2A2.5 2.5 0 0 1 4 15.5v-9zm2.5-1A1 1 0 0 0 5.5 6.5v9a1 1 0 0 0 1 1H7v1.2l1.6-1.2h8.9a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-11zM8 8h8v1.5H8V8zm0 3h5v1.5H8V11z',
    hidden: () => !(authStore.hasRole('Admin') || authStore.can('user:manage')),
  },
  {
    label: 'Application Logs',
    path: '/admin/logs',
    icon: 'M5 4.5h14v3H5v-3zm0 5h14v10H5v-10zm2 2v1.5h10v-1.5H7zm0 3v1.5h6v-1.5H7z',
    hidden: () => !(authStore.hasRole('Admin') || authStore.can('user:manage')),
  },
  {
    label: 'Template',
    path: '/admin/templates',
    icon: 'M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5zm0 1.5v12h14V6H5zm2 2h10v1.5H7V8zm0 3h10v1.5H7V11zm0 3h6v1.5H7V14z',
    hidden: () => false,
  },
  {
    label: 'User Manual',
    path: '/main/manual',
    icon: 'M7 4.5h8.25A2.75 2.75 0 0 1 18 7.25v11a.75.75 0 0 1-1.09.67 4.42 4.42 0 0 0-2.01-.42H7A2.75 2.75 0 0 1 4.25 15.75V7.25A2.75 2.75 0 0 1 7 4.5zm0 1.5c-.69 0-1.25.56-1.25 1.25v8.5c0 .69.56 1.25 1.25 1.25h7.47c.69 0 1.35.13 2.03.4V7.25c0-.69-.56-1.25-1.25-1.25H7zm1.5 2h6v1.5h-6V8zm0 3h6v1.5h-6V11z',
    hidden: () => false,
  },
]

const visibleMenus = computed(() => baseMenus.filter((menu) => !menu.hidden()))

// /approvals/all (All List) must not also highlight My List (/approvals).
const isActive = (path) =>
  path === '/approvals' ? route.path === path || (route.path.startsWith('/approvals/') && route.path !== '/approvals/all') : route.path.startsWith(path)
const go = (path) => router.push(path)
</script>

<style scoped>
.side-menu {
  width: 220px;
  background: #e9f6ee;
  padding-top: 20px;
  transition: width 0.25s ease;
  flex-shrink: 0;
  overflow: auto;
  position: fixed;
  top: 64px;
  left: 0;
  bottom: 0;
  z-index: 30;
  height: auto;
}

.side-menu.closed {
  width: 0;
  padding: 0;
  overflow: hidden;
}

.menu-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 48px;
  padding: 12px 22px;
  cursor: pointer;
  color: #1f5130;
  font-weight: 600;
  background: transparent;
  border: 0;
  border-radius: 0;
  transition: background 0.2s ease, color 0.2s ease;
}

.menu-item::after {
  content: '';
  position: absolute;
  left: 68px;
  bottom: 6px;
  width: calc(100% - 94px);
  height: 1px;
  background: rgba(31, 81, 48, 0.25);
  transition: all 0.25s ease;
}

.menu-item:hover {
  background: #d6efdf;
}

.menu-item:hover::after {
  background: rgba(31, 81, 48, 0.5);
  height: 2px;
}

.menu-item.active {
  background: #cfeedd;
  color: #145c35;
}

.menu-item.active::after {
  background: #178f43;
  height: 2px;
}

.menu-icon {
  flex: 0 0 18px;
  width: 18px;
  height: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #1a8f45;
  line-height: 1;
}

.menu-icon svg {
  width: 18px;
  height: 18px;
  fill: currentColor;
}

.menu-label {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.2;
  font-size: 16px;
  font-weight: 600;
}

@media (max-width: 900px) {
  .side-menu {
    position: fixed;
    top: 64px;
    left: 0;
    bottom: 0;
    width: min(78vw, 300px);
    z-index: 40;
    box-shadow: 0 18px 36px rgba(0, 0, 0, 0.12);
    transition: transform 0.25s ease;
  }

  .side-menu.closed {
    width: min(78vw, 300px);
    padding-top: 20px;
    overflow: auto;
    transform: translateX(-100%);
  }
}

@media (max-width: 640px) {
  .menu-item {
    min-height: 46px;
    padding: 11px 20px;
    gap: 12px;
  }

  .menu-item::after {
    left: 62px;
    width: calc(100% - 84px);
  }

  .menu-icon {
    flex-basis: 18px;
    width: 18px;
    height: 18px;
  }

  .menu-icon svg {
    width: 18px;
    height: 18px;
  }

  .menu-label {
    font-size: 15px;
  }
}
</style>
