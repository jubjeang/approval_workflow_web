import { createRouter, createWebHistory } from 'vue-router'
import Login from '../pages/Login.vue'
import Main from '../pages/MainPage.vue'
import { userHasPermission, userHasRole } from '@/utils/authz'

const isAuthenticated = () => {
  try {
    const token = localStorage.getItem('access_token')
    const userStr = localStorage.getItem('user')
    if (!token || !userStr) return false

    const payload = JSON.parse(atob(token.split('.')[1]))
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('authToken')
      localStorage.removeItem('user')
      return false
    }

    const user = JSON.parse(userStr)
    return !!user?.username
  } catch {
    return false
  }
}

const hasPermission = (perm) => {
  try {
    const token = localStorage.getItem('access_token')
    if (!token) return false
    const payload = JSON.parse(atob(token.split('.')[1]))
    return userHasPermission(payload, perm)
  } catch {
    return false
  }
}

const hasRole = (role) => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    return userHasRole(user, role)
  } catch {
    return false
  }
}

const hasAnyRole = (roles) => roles.some((role) => hasRole(role))

const hasUserManagementAccess = () => hasRole('Admin') || hasPermission('user:manage')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Login',
      component: Login,
    },
    {
      path: '/main',
      name: 'Main',
      component: Main,
      meta: { requiresAuth: true },
    },
    {
      path: '/approvals',
      name: 'Approvals',
      component: () => import('@/pages/ApprovalList.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/approvals/all',
      name: 'AllApprovals',
      component: () => import('@/pages/AllApprovalList.vue'),
      meta: { requiresAuth: true, requiresAnyRole: ['Admin', 'Secretary_Director'] },
    },
    {
      path: '/approvals/new',
      name: 'CreateApproval',
      component: () => import('@/pages/DocTypePickerPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/approvals/report/:id',
      name: 'ApprovalReport',
      component: () => import('@/pages/ReportView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/approvals/test_sendmail',
      name: 'TestSendMail',
      component: () => import('@/pages/TestSendMailView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/main/waiting',
      name: 'WaitingApprovals',
      component: () => import('@/pages/WaitingApprovalList.vue'),
      // No requiresPermission gate: this page's own API call is scoped to
      // items directly assigned to the logged-in user (see server.js), so an
      // ad-hoc Free Form approver with no Approver role can still reach it.
      meta: { requiresAuth: true },
    },
    {
      path: '/main/manual',
      name: 'UserManual',
      component: () => import('@/pages/UserManual.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/templates',
      name: 'Templates',
      component: () => import('@/pages/TemplatePage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/approvals/approve/:id',
      name: 'ApproveView',
      component: () => import('@/pages/ApproveView.vue'),
      // No requiresPermission gate: ApproveView's own canAct check (and the
      // sp_ProcessApproval authorization server-side) decide who can actually
      // act, so ad-hoc Free Form approvers with no Approver role can still open it.
      meta: { requiresAuth: true },
    },
    {
      path: '/public/approve/:token',
      name: 'PublicApproveView',
      component: () => import('@/pages/ApproveView.vue'),
    },
    {
      path: '/public/acknowledge/:token',
      name: 'PublicAcknowledgeView',
      component: () => import('@/pages/PublicAcknowledgeView.vue'),
    },
    {
      path: '/public/view/:token',
      name: 'PublicDocumentView',
      component: () => import('@/pages/PublicDocumentView.vue'),
    },
    {
      path: '/admin/users',
      name: 'AdminUsers',
      component: () => import('@/pages/AdminUserPage.vue'),
      meta: { requiresAuth: true, requiresUserManagement: true },
    },
    {
      path: '/admin/approver2-config',
      name: 'Approver2Config',
      component: () => import('@/pages/Approver2ConfigPage.vue'),
      meta: { requiresAuth: true, requiresUserManagement: true },
    },
    {
      path: '/admin/pettycash-budget',
      name: 'PettyCashBudget',
      component: () => import('@/pages/PettyCashBudgetPage.vue'),
      meta: { requiresAuth: true, requiresUserManagement: true },
    },
    {
      path: '/admin/completion-notify',
      name: 'CompletionNotify',
      component: () => import('@/pages/CompletionNotifyPage.vue'),
      meta: { requiresAuth: true, requiresUserManagement: true },
    },
    {
      path: '/admin/logs',
      name: 'ApplicationLogs',
      component: () => import('@/pages/ApplicationLogPage.vue'),
      meta: { requiresAuth: true, requiresUserManagement: true },
    },
    {
      path: '/forbidden',
      name: 'Forbidden',
      component: () => import('@/pages/ForbiddenView.vue'),
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach((to, from, next) => {
  const authed = isAuthenticated()

  if (to.meta?.requiresAuth && !authed) {
    return next({ path: '/', query: { redirect: to.fullPath } })
  }

  if (to.name === 'Login' && authed) {
    return next({ path: '/main' })
  }

  if (to.meta?.requiresPermission && !hasPermission(to.meta.requiresPermission)) {
    return next({ path: '/forbidden' })
  }

  if (to.meta?.requiresUserManagement && !hasUserManagementAccess()) {
    return next({ path: '/forbidden' })
  }

  if (to.meta?.requiresRole && !hasRole(to.meta.requiresRole)) {
    return next({ path: '/forbidden' })
  }

  if (to.meta?.requiresAnyRole && !hasAnyRole(to.meta.requiresAnyRole)) {
    return next({ path: '/forbidden' })
  }

  return next()
})

export default router
