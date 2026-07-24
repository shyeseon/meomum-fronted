<script setup>
import { useRouter } from 'vue-router'
import TodayConditionCard from './components/TodayConditionCard.vue'
import RecentSetlogCard from './components/RecentSetlogCard.vue'
import { heroStats, todayCondition, wellnessType, recentSetlogs } from './data.js'

const router = useRouter()
</script>

<template>
  <main class="home-page page-content">
    <!-- 히어로 배너 -->
    <section class="home-page__hero">
      <div class="home-page__hero-banner">
        <p class="home-page__hero-sub section-label">WELLNESS JOURNALING</p>
        <h1 class="home-page__hero-title">잠시, 숲의 호흡에<br>머무르는 여행.</h1>
        <p class="home-page__hero-desc">
          여행 전후의 몸과 마음을 기록하면,<br>
          AI가 당신만의 회복 이야기를 만들어 드려요.
        </p>
      </div>

      <!-- <div class="home-page__cta-group">
        <button class="home-page__cta-primary" @click="router.push({ name: 'wellness-test-intro' })">
          웰니스 유형 알아보기 →
        </button>
        <button class="home-page__cta-secondary" @click="router.push({ name: 'explore' })">
          🌿 프로그램 둘러보기
        </button>
      </div> -->

      <!-- <div class="home-page__stats">
        <div v-for="stat in heroStats" :key="stat.id" class="home-page__stat-card">
          <span class="home-page__stat-label">{{ stat.label }}</span>
          <span class="home-page__stat-value">{{ stat.value }}</span>
          <span class="home-page__stat-desc">{{ stat.description }}</span>
        </div>
      </div> -->
    </section>

    <!-- 오늘의 컨디션 -->
    <TodayConditionCard :condition="todayCondition" />

    <!-- 내 웰니스 유형 -->
    <section class="home-page__type-section">
      <h2 class="home-page__section-title">당신은 어떤 사람일까요?</h2>
      <div class="home-page__type-card">
        <div class="home-page__type-header">
          <span class="home-page__type-icon">{{ wellnessType.typeIcon }}</span>
          <p class="home-page__type-label section-label" style="color: #a8c5b0;">{{ wellnessType.typeLabel }}</p>
        </div>
        <h3 class="home-page__type-name">{{ wellnessType.typeName }}</h3>
        <p class="home-page__type-desc">{{ wellnessType.description }}</p>
        <div class="home-page__type-tags">
          <span v-for="tag in wellnessType.hashtags" :key="tag" class="home-page__type-tag">{{ tag }}</span>
        </div>
        <button
          class="home-page__type-retry"
          @click="router.push({ name: 'wellness-test-intro' })"
        >
          ↺ 다시 분석하기
        </button>
      </div>
    </section>

    <!-- 최근 셋로그 -->
    <section class="home-page__setlog-section">
      <div class="home-page__setlog-header">
        <p class="section-label">RECENT SETLOGS</p>
        <p class="home-page__setlog-subtitle">최근에 기록한 순간들</p>
      </div>
      <div class="home-page__setlog-list">
        <RecentSetlogCard
          v-for="setlog in recentSetlogs"
          :key="setlog.setlogId"
          :setlog="setlog"
        />
      </div>
    </section>
  </main>
</template>

<style scoped>
.home-page {
  padding-bottom: calc(var(--nav-height) + var(--spacing-xl));
}

/* 히어로 */
.home-page__hero {
  padding: var(--spacing-lg) 0;
  border-bottom: 1px solid var(--color-border-light);
}

.home-page__hero-banner {
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-lg);
  padding: var(--spacing-xl) var(--spacing-lg);
}

.home-page__hero-sub {
  margin-bottom: var(--spacing-sm);
  color: var(--color-primary);
}

.home-page__hero-title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  margin-bottom: var(--spacing-sm);
  color: var(--color-primary-dark);
}

.home-page__hero-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.home-page__cta-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-lg);
}

.home-page__cta-primary {
  background-color: var(--color-surface);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-full);
  padding: 14px var(--spacing-lg);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  text-align: left;
  transition: border-color 0.2s;
}

.home-page__cta-primary:hover {
  border-color: var(--color-primary);
}

.home-page__cta-secondary {
  border: 1.5px solid var(--color-primary);
  border-radius: var(--radius-full);
  padding: 12px var(--spacing-lg);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
  transition: background-color 0.2s;
}

.home-page__cta-secondary:hover {
  background-color: var(--color-primary-subtle);
}

.home-page__stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-sm);
}

.home-page__stat-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.home-page__stat-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
}

.home-page__stat-value {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
}

.home-page__stat-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

/* 웰니스 유형 */
.home-page__type-section {
  padding: var(--spacing-lg) 0;
  border-bottom: 1px solid var(--color-border-light);
}

.home-page__section-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-md);
}

.home-page__type-card {
  background-color: var(--color-primary-dark);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  color: #fff;
}

.home-page__type-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-sm);
}

.home-page__type-icon {
  font-size: 24px;
}

.home-page__type-name {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-sm);
}

.home-page__type-desc {
  font-size: var(--font-size-sm);
  color: rgba(255,255,255,0.8);
  line-height: 1.6;
  margin-bottom: var(--spacing-md);
}

.home-page__type-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-md);
}

.home-page__type-tag {
  background-color: rgba(255,255,255,0.15);
  color: rgba(255,255,255,0.9);
  border-radius: var(--radius-full);
  padding: 4px 10px;
  font-size: var(--font-size-xs);
}

.home-page__type-retry {
  color: rgba(255,255,255,0.7);
  font-size: var(--font-size-sm);
  border: 1px solid rgba(255,255,255,0.3);
  border-radius: var(--radius-full);
  padding: 6px 14px;
  transition: all 0.2s;
}

.home-page__type-retry:hover {
  background-color: rgba(255,255,255,0.1);
}

/* 최근 셋로그 */
.home-page__setlog-section {
  padding: var(--spacing-lg) 0;
}

.home-page__setlog-header {
  margin-bottom: var(--spacing-md);
}

.home-page__setlog-subtitle {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  margin-top: 4px;
}

.home-page__setlog-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}
</style>
