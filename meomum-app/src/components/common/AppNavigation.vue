<script setup>
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const navItems = [
  { name: 'home', label: '홈', icon: '⌂' },
  { name: 'explore', label: '탐색', icon: '◎' },
  { name: 'feed', label: '', icon: '🌿', isFab: true },
  { name: 'report', label: '리포트', icon: '📋' },
  { name: 'my-page', label: 'MY', icon: '◉' },
]

function isActive(itemName) {
  if (itemName === 'report') return route.name === 'report'
  return route.name === itemName || route.name?.startsWith(itemName)
}

// 리포트는 여행 1건당 1개라 tripId 없이는 조회할 대상이 없다. 어떤 여행인지 고를 수 있는
// 마이페이지 여행기록 탭으로 보낸다 — report 라우트로 params 없이 바로 push하지 않는다.
function goTo(itemName) {
  if (itemName === 'report') {
    router.push({ name: 'my-page' })
    return
  }
  router.push({ name: itemName })
}
</script>

<template>
  <nav class="app-nav">
    <template v-for="item in navItems" :key="item.name">
      <button
        v-if="item.isFab"
        class="app-nav__fab"
        @click="goTo(item.name)"
        aria-label="기록하기"
      >
        <span class="app-nav__fab-icon">{{ item.icon }}</span>
      </button>
      <button
        v-else
        class="app-nav__item"
        :class="{ 'app-nav__item--active': isActive(item.name) }"
        @click="goTo(item.name)"
      >
        <span class="app-nav__item-icon">{{ item.icon }}</span>
        <span class="app-nav__item-label">{{ item.label }}</span>
      </button>
    </template>
  </nav>
</template>

<style scoped>
.app-nav {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--page-max-width);
  height: var(--nav-height);
  display: flex;
  align-items: center;
  background-color: var(--color-surface);
  border-top: 1px solid var(--color-border-light);
  z-index: 100;
}

.app-nav__item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 8px 4px;
  color: var(--color-text-muted);
  transition: color 0.2s;
}

.app-nav__item--active {
  color: var(--color-primary);
}

.app-nav__item-icon {
  font-size: 20px;
  line-height: 1;
}

.app-nav__item-label {
  font-size: 10px;
  font-weight: var(--font-weight-medium);
}

.app-nav__fab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.app-nav__fab-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background-color: var(--color-primary);
  border-radius: var(--radius-full);
  font-size: 22px;
  box-shadow: 0 4px 14px rgba(45, 92, 58, 0.35);
  transition: background-color 0.2s, transform 0.2s;
}

.app-nav__fab-icon:hover {
  background-color: var(--color-primary-dark);
  transform: scale(1.05);
}
</style>
