// src/main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import axios from 'axios'
import { useAuthStore } from './stores/auth'
import { initApplicationLogger, logClientEvent } from './services/applicationLogger'
import './assets/styles/main.css'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap'

const pinia = createPinia()
const app = createApp(App)

app.use(pinia)
app.use(router)

// ✅ restore JWT header ทุกครั้งที่ refresh
const auth = useAuthStore()
auth.init()
initApplicationLogger()

// ✅ 401 interceptor → logout อัตโนมัติ
axios.interceptors.response.use(
  res => res,
  err => {
    logClientEvent({
      level: err?.response?.status >= 500 ? 'ERROR' : 'WARN',
      eventType: 'axios_error',
      appArea: 'api',
      route: err?.config?.url || window.location.pathname,
      statusCode: err?.response?.status || null,
      message: err?.message || 'Axios request failed',
      details: {
        method: err?.config?.method,
        response: err?.response?.data,
      },
    })
    if (err?.response?.status === 401) {
      auth.clearAuth()
      router.replace('/')
    }
    return Promise.reject(err)
  }
)

app.mount('#app')
