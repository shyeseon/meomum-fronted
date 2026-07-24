<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { wellnessTypeResults } from './data.js'
import { useTripStore } from '@/stores/tripStore.js'

const route = useRoute()
const router = useRouter()
const tripStore = useTripStore()

const typeCode = computed(() => route.query.type || 'FOREST')
const result = computed(() => wellnessTypeResults[typeCode.value] || wellnessTypeResults.FOREST)

function addToTrip(rec) {
  tripStore.addProgramToTrip({ programId: rec.programId, programName: rec.name, cityName: '' })
  router.push({ name: 'trip-plan' })
}
</script>

<template>
  <main class="result-page page-content">
    <div class="result-page__badge">
      🤖 AI 분석 결과
    </div>

    <p class="result-page__sub section-label">나의 웰니스 유형</p>
    <h1 class="result-page__title">{{ result.typeName }}</h1>
    <span class="result-page__type-icon">{{ result.typeIcon }}</span>
    <p class="result-page__desc">{{ result.description }}</p>

    <!-- 점수 바 -->
    <div class="result-page__scores">
      <div
        v-for="score in result.scores"
        :key="score.label"
        class="result-page__score-item"
      >
        <span class="result-page__score-label">{{ score.label }}</span>
        <div class="result-page__score-bar">
          <div
            class="result-page__score-fill"
            :style="{ width: (score.score / score.maxScore * 100) + '%' }"
          ></div>
        </div>
        <span class="result-page__score-value">{{ score.score }}/{{ score.maxScore }}</span>
      </div>
    </div>

    <!-- 팁 -->
    <section class="result-page__tips">
      <h2 class="result-page__section-title">{{ result.typeName.split(' ')[0] }} 치유를 더 깊게 즐기는 팁</h2>
      <ol class="result-page__tip-list">
        <li v-for="(tip, i) in result.tips" :key="i" class="result-page__tip-item">
          <span class="result-page__tip-num">{{ i + 1 }}</span>
          <span>{{ tip }}</span>
        </li>
      </ol>
      <div class="result-page__hashtags">
        <span v-for="tag in result.hashtags" :key="tag" class="tag">{{ tag }}</span>
      </div>
    </section>

    <!-- 추천 코스 -->
    <section class="result-page__recommendations">
      <h2 class="result-page__section-title">추천 코스</h2>
      <div class="result-page__rec-list">
        <div
          v-for="rec in result.recommendations"
          :key="rec.id"
          class="result-page__rec-card"
        >
          <div class="result-page__rec-header">
            <div>
              <p class="result-page__rec-name">{{ rec.name }}</p>
              <p class="result-page__rec-location">📍 {{ rec.location }}</p>
              <p class="result-page__rec-meta">{{ rec.duration }} · {{ rec.price.toLocaleString() }}원~</p>
            </div>
            <span class="result-page__rec-match">{{ rec.matchPercent }}%</span>
          </div>
          <p class="result-page__rec-desc">{{ rec.description }}</p>
          <button class="result-page__rec-add" @click="addToTrip(rec)">
            + 일정 추가
          </button>
        </div>
      </div>
    </section>

    <!-- 하단 CTA -->
    <div class="result-page__cta-group">
      <button
        class="btn-outline"
        @click="router.push({ name: 'wellness-test-intro' })"
      >
        ↺ 다시 테스트하기
      </button>
      <button
        class="btn-primary"
        @click="router.push({ name: 'status-check' })"
      >
        지금 내 상태도 체크하기 →
      </button>
    </div>
  </main>
</template>

<style scoped>
.result-page {
  padding-bottom: calc(var(--nav-height) + var(--spacing-xl));
}

.result-page__badge {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  background-color: var(--color-accent);
  color: #6b4c00;
  border-radius: var(--radius-full);
  padding: 6px 14px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  margin-bottom: var(--spacing-lg);
}

.result-page__sub {
  color: var(--color-primary);
  margin-bottom: var(--spacing-xs);
}

.result-page__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-sm);
}

.result-page__type-icon {
  font-size: 48px;
  display: block;
  margin-bottom: var(--spacing-md);
}

.result-page__desc {
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  line-height: 1.7;
  margin-bottom: var(--spacing-xl);
}

/* 점수 */
.result-page__scores {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-xl);
}

.result-page__score-item {
  display: grid;
  grid-template-columns: 60px 1fr 40px;
  align-items: center;
  gap: var(--spacing-md);
}

.result-page__score-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.result-page__score-bar {
  height: 8px;
  background-color: var(--color-border);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.result-page__score-fill {
  height: 100%;
  background-color: var(--color-primary);
  border-radius: var(--radius-full);
  transition: width 0.6s ease;
}

.result-page__score-value {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-align: right;
}

/* 팁 */
.result-page__tips {
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-md);
  padding: var(--spacing-lg);
  margin-bottom: var(--spacing-xl);
}

.result-page__section-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-md);
}

.result-page__tip-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.result-page__tip-item {
  display: flex;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.result-page__tip-num {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  flex-shrink: 0;
  margin-top: 2px;
}

.result-page__hashtags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
}

/* 추천 카드 */
.result-page__recommendations {
  margin-bottom: var(--spacing-xl);
}

.result-page__rec-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  margin-top: var(--spacing-md);
}

.result-page__rec-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  box-shadow: var(--shadow-sm);
}

.result-page__rec-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--spacing-sm);
}

.result-page__rec-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  margin-bottom: 4px;
}

.result-page__rec-location {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.result-page__rec-meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-top: 2px;
}

.result-page__rec-match {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 4px 10px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  flex-shrink: 0;
}

.result-page__rec-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-md);
}

.result-page__rec-add {
  border: 1.5px solid var(--color-primary);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 7px 14px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  transition: all 0.2s;
}

.result-page__rec-add:hover {
  background-color: var(--color-primary);
  color: #fff;
}

/* CTA */
.result-page__cta-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}
</style>
