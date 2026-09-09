<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'

const router = useRouter()
const authStore = useAuthStore()

async function handleLogout() {
  await authStore.logout()
  router.push({ name: 'home' })
}
</script>

<template>
  <header class="app-header">
    <button class="app-header__logo" @click="router.push({ name: 'home' })" aria-label="홈으로 이동">
      <span class="app-header__logo-icon">🌿</span>
      <span class="app-header__logo-text">머뭄</span>
    </button>

    <div class="app-header__right">
      <template v-if="authStore.isAuthenticated">
        <span class="app-header__user-name">{{ authStore.user?.nickname }}</span>
        <button class="app-header__auth-btn app-header__auth-btn--outline" @click="handleLogout">
          로그아웃
        </button>
      </template>
      <template v-else>
        <button class="app-header__auth-btn app-header__auth-btn--primary" @click="router.push({ name: 'login' })">
          로그인
        </button>
        <button class="app-header__auth-btn app-header__auth-btn--outline" @click="router.push({ name: 'signup' })">
          회원가입
        </button>
      </template>
      <!-- <button class="app-header__menu" aria-label="메뉴 열기">
        <span class="app-header__menu-bar"></span>
        <span class="app-header__menu-bar"></span>
        <span class="app-header__menu-bar"></span>
      </button> -->
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: fixed;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--page-max-width);
  height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--page-padding);
  background-color: var(--color-surface);
  border-bottom: 1px solid var(--color-border-light);
  z-index: 100;
}

.app-header__logo {
  display: flex;
  align-items: center;
  gap: 6px;
}

.app-header__logo-icon {
  font-size: 20px;
}

.app-header__logo-text {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
  letter-spacing: -0.02em;
}

.app-header__right {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.app-header__auth-btn {
  border-radius: var(--radius-full);
  padding: 7px 14px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  transition: background-color 0.2s, opacity 0.2s;
}

.app-header__auth-btn--primary {
  background-color: var(--color-primary);
  color: #fff;
}

.app-header__auth-btn--primary:hover {
  background-color: var(--color-primary-dark);
}

.app-header__auth-btn--outline {
  background-color: transparent;
  color: var(--color-primary);
  border: 1.5px solid var(--color-primary);
}

.app-header__auth-btn--outline:hover {
  background-color: var(--color-primary-subtle);
}

.app-header__user-name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  white-space: nowrap;
}

.app-header__menu {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 4px;
}

.app-header__menu-bar {
  display: block;
  width: 22px;
  height: 2px;
  background-color: var(--color-text-primary);
  border-radius: 2px;
}
</style>
