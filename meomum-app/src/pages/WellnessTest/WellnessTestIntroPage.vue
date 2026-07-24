<script setup>
import { useRouter } from 'vue-router'
import { typeIcons } from './data.js'

const router = useRouter()
</script>

<template>
  <main class="intro-page page-content">
    <div class="intro-page__badge">
      <span class="intro-page__badge-dot"></span>
      웰니스 유형 테스트
    </div>

    <h1 class="intro-page__title">나에게 맞는 웰니스 유형은 무엇일까?</h1>
    <p class="intro-page__desc">
      8가지 질문에 답하면 당신의 웰니스 성향을 분석하고,<br>
      딱 맞는 치유 여행 코스를 추천해드려요.
    </p>

    <div class="intro-page__type-grid">
      <div
        v-for="type in typeIcons"
        :key="type.code"
        class="intro-page__type-item"
      >
        <span class="intro-page__type-icon">{{ type.icon }}</span>
        <span class="intro-page__type-label">{{ type.label }}</span>
      </div>
    </div>

    <button
      class="btn-primary intro-page__start-btn"
      @click="router.push({ name: 'wellness-test-questions' })"
    >
      테스트 시작하기 →
    </button>

    <p class="intro-page__meta">약 2분 소요 · 총 8문항</p>

    <div class="intro-page__footer">
      <div class="intro-page__footer-logo">
        <span>🌿</span>
        <strong>머뭄</strong>
      </div>
      <p class="intro-page__footer-desc">
        숲, 바다, 그리고 고요한 호흡.<br>
        셋로그는 당신의 웰니스 여행 전후를 기록하고,<br>
        AI가 회복의 흐름을 한 편의 이야기로 엮어드립니다.
      </p>
    </div>
  </main>
</template>

<style scoped>
.intro-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-bottom: calc(var(--nav-height) + var(--spacing-xl));
}

.intro-page__badge {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 6px 14px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  margin-bottom: var(--spacing-lg);
}

.intro-page__badge-dot {
  width: 7px;
  height: 7px;
  background-color: var(--color-primary);
  border-radius: 50%;
}

.intro-page__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
  margin-bottom: var(--spacing-md);
  max-width: 300px;
}

.intro-page__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.7;
  margin-bottom: var(--spacing-xl);
}

.intro-page__type-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--spacing-sm);
  width: 100%;
  margin-bottom: var(--spacing-xl);
}

.intro-page__type-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-md);
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
}

.intro-page__type-icon {
  font-size: 28px;
}

.intro-page__type-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
}

.intro-page__start-btn {
  margin-bottom: var(--spacing-sm);
}

.intro-page__meta {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-bottom: var(--spacing-2xl);
}

.intro-page__footer {
  width: 100%;
  background-color: var(--color-primary-dark);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  color: rgba(255,255,255,0.85);
  text-align: left;
}

.intro-page__footer-logo {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-lg);
  color: #fff;
  margin-bottom: var(--spacing-md);
}

.intro-page__footer-desc {
  font-size: var(--font-size-sm);
  line-height: 1.7;
}
</style>
