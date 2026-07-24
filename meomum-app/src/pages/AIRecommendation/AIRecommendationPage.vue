<script setup>
import { useRouter } from 'vue-router'
import { useTripStore } from '@/stores/tripStore.js'
import { analysisResult } from './data.js'

const router = useRouter()
const tripStore = useTripStore()

function addToTrip(rec) {
  tripStore.addProgramToTrip({
    programId: rec.programId,
    programName: rec.name,
    cityName: rec.location,
  })
  router.push({ name: 'trip-plan' })
}

function viewDetail(programId) {
  router.push({ name: 'program-detail', params: { programId } })
}
</script>

<template>
  <main class="ai-rec-page page-content">
    <div class="ai-rec-page__badge">🤖 AI 분석 결과</div>

    <h1 class="ai-rec-page__title">당신에게 맞는 웰니스 코스</h1>
    <p class="ai-rec-page__subtitle">설문 결과를 분석해 가장 적합한 프로그램을 찾았어요.</p>

    <!-- 내 웰니스 유형 카드 -->
    <div class="ai-rec-page__type-card">
      <span class="ai-rec-page__type-icon">{{ analysisResult.wellnessType.icon }}</span>
      <div class="ai-rec-page__type-info">
        <p class="ai-rec-page__type-name">{{ analysisResult.wellnessType.name }}</p>
        <p class="ai-rec-page__type-desc">{{ analysisResult.wellnessType.description }}</p>
      </div>
    </div>

    <!-- 현재 행복 지수 -->
    <div class="ai-rec-page__score-section">
      <div class="ai-rec-page__score-main">
        <p class="section-label" style="color: var(--color-text-muted);">현재 행복 지수</p>
        <span class="ai-rec-page__score-num">{{ analysisResult.wellnessScore }}</span>
      </div>
      <div class="ai-rec-page__score-bars">
        <div
          v-for="(value, key) in analysisResult.beforeScores"
          :key="key"
          class="ai-rec-page__score-bar-item"
        >
          <span class="ai-rec-page__score-bar-label">
            {{ { forest: '숲', mind: '마음', energy: '에너지', refresh: '리프레시' }[key] }}
          </span>
          <div class="progress-bar">
            <div class="progress-bar__fill" :style="{ width: value + '%' }"></div>
          </div>
          <span class="ai-rec-page__score-bar-value">{{ value }}</span>
        </div>
      </div>
    </div>

    <!-- 추천 프로그램 -->
    <section class="ai-rec-page__recommendations">
      <p class="section-label" style="margin-bottom: var(--spacing-xs);">RECOMMENDATIONS</p>
      <h2 class="ai-rec-page__section-title">추천 웰니스 프로그램</h2>

      <div class="ai-rec-page__rec-list">
        <div
          v-for="rec in analysisResult.recommendations"
          :key="rec.id"
          class="ai-rec-page__rec-card"
        >
          <div class="ai-rec-page__rec-top">
            <div>
              <p class="ai-rec-page__rec-name">{{ rec.name }}</p>
              <p class="ai-rec-page__rec-location">📍 {{ rec.location }} · {{ rec.duration }}</p>
              <p class="ai-rec-page__rec-price">{{ rec.price.toLocaleString() }}원~</p>
            </div>
            <span class="ai-rec-page__rec-match">{{ rec.matchPercent }}%<br><small>매칭</small></span>
          </div>
          <p class="ai-rec-page__rec-desc">{{ rec.description }}</p>
          <div class="ai-rec-page__rec-tags">
            <span v-for="tag in rec.tags" :key="tag" class="tag">{{ tag }}</span>
          </div>
          <div class="ai-rec-page__rec-actions">
            <button class="ai-rec-page__detail-btn" @click="viewDetail(rec.programId)">
              자세히 보기
            </button>
            <button class="ai-rec-page__add-btn" @click="addToTrip(rec)">
              + 일정 추가
            </button>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.ai-rec-page {
  padding-bottom: calc(var(--nav-height) + var(--spacing-xl));
}

.ai-rec-page__badge {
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

.ai-rec-page__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-xs);
}

.ai-rec-page__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-lg);
}

.ai-rec-page__type-card {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  background-color: var(--color-primary-dark);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
  color: #fff;
}

.ai-rec-page__type-icon {
  font-size: 32px;
}

.ai-rec-page__type-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  margin-bottom: 4px;
}

.ai-rec-page__type-desc {
  font-size: var(--font-size-sm);
  color: rgba(255,255,255,0.75);
}

.ai-rec-page__score-section {
  display: flex;
  gap: var(--spacing-lg);
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-xl);
  align-items: center;
}

.ai-rec-page__score-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  min-width: 60px;
}

.ai-rec-page__score-num {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
  line-height: 1;
  margin-top: var(--spacing-xs);
}

.ai-rec-page__score-bars {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.ai-rec-page__score-bar-item {
  display: grid;
  grid-template-columns: 52px 1fr 32px;
  align-items: center;
  gap: var(--spacing-sm);
}

.ai-rec-page__score-bar-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.ai-rec-page__score-bar-value {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-align: right;
}

.ai-rec-page__recommendations {
  margin-bottom: var(--spacing-lg);
}

.ai-rec-page__section-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-md);
}

.ai-rec-page__rec-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.ai-rec-page__rec-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  box-shadow: var(--shadow-sm);
}

.ai-rec-page__rec-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--spacing-sm);
}

.ai-rec-page__rec-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  margin-bottom: 4px;
}

.ai-rec-page__rec-location {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.ai-rec-page__rec-price {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-top: 2px;
}

.ai-rec-page__rec-match {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-md);
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  text-align: center;
  flex-shrink: 0;
  line-height: 1.3;
}

.ai-rec-page__rec-match small {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-regular);
}

.ai-rec-page__rec-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin-bottom: var(--spacing-sm);
}

.ai-rec-page__rec-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-md);
}

.ai-rec-page__rec-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.ai-rec-page__detail-btn {
  flex: 1;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-full);
  padding: 8px;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.ai-rec-page__detail-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.ai-rec-page__add-btn {
  flex: 1;
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 8px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  transition: background-color 0.2s;
}

.ai-rec-page__add-btn:hover {
  background-color: var(--color-primary-dark);
}
</style>
