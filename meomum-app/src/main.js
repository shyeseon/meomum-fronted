import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router/index.js'
import { useAuthStore } from './stores/authStore.js'
import './assets/styles/global.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)

const authStore = useAuthStore()
if (authStore.isAuthenticated) {
  // 저장된 토큰이 있으면 내 프로필을 미리 받아둔다. 실패해도(토큰 만료 등) 앱 실행은 막지 않는다.
  authStore.fetchMe().catch(() => {})
}

app.mount('#app')
