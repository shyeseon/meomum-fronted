<script setup>
import { ref, computed, onMounted } from 'vue'
import { getFeed, getWeeklyBest } from '@/api/feed.js'
import { getCurrentWellnessType } from '@/api/wellness.js'
import { useAuthStore } from '@/stores/authStore.js'

const authStore = useAuthStore()

const WELLNESS_TYPE_LABEL = {
  FOREST: { emoji: '🌲', name: '숲에 머무는 사람' },
  WATER: { emoji: '💧', name: '물가에서 쉬는 사람' },
  INNER: { emoji: '🧘', name: '내면에 집중하는 사람' },
  ACTIVITY: { emoji: '⚡', name: '움직이며 회복하는 사람' },
}

const AXIS_LABEL = [
  { key: 'deltaBodyRelaxation', label: '몸' },
  { key: 'deltaMentalCalm', label: '마음' },
  { key: 'deltaVitality', label: '활력' },
  { key: 'deltaRecoverySense', label: '회복' },
]

const filters = [
  { code: '', label: '전체' },
  { code: 'FOREST', label: '🌲 숲' },
  { code: 'WATER', label: '💧 물' },
  { code: 'INNER', label: '🧘 내면' },
  { code: 'ACTIVITY', label: '⚡ 활동' },
]

const selectedFilter = ref('')
const records = ref([])
const loading = ref(true)
const errorMessage = ref('')
const myWellnessType = ref(null)
const weeklyBest = ref(null)

function scoresOf(record) {
  return AXIS_LABEL.map((axis) => ({ label: axis.label, value: record[axis.key] }))
    .filter((s) => s.value != null)
}

function maxScore(scores) {
  return Math.max(...scores.map((s) => s.value))
}

const filteredRecords = computed(() => records.value)

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    records.value = await getFeed({ wellnessType: selectedFilter.value || undefined })
  } catch (error) {
    errorMessage.value = '피드를 불러오지 못했어요.'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  if (authStore.isAuthenticated) {
    myWellnessType.value = await getCurrentWellnessType().catch(() => null)
  }
  weeklyBest.value = await getWeeklyBest().catch(() => null)
  load()
})
</script>

<template>
  <main class="feed-page page-content">
    <!-- 헤더 -->
    <div class="feed-page__header">
      <p class="feed-page__label">RECOVERY FEED</p>
      <h1 class="feed-page__title">다른 사람들은<br>어디서 회복했을까요?</h1>
      <p class="feed-page__desc">
        사진 대신 회복의 숫자로 남긴 기록들이에요.<br>
        나와 같은 유형인 사람의 기록을 참고해보세요.
      </p>
    </div>

    <!-- 필터 칩 -->
    <div class="feed-page__filters scroll-hidden">
      <button
        v-for="f in filters"
        :key="f.code"
        class="feed-page__filter-chip"
        :class="{ 'feed-page__filter-chip--active': selectedFilter === f.code }"
        @click="selectedFilter = f.code; load()"
      >
        {{ f.label }}
      </button>
    </div>

    <!-- 이번 주 Best 카드 -->
    <div v-if="weeklyBest" class="feed-page__weekly-card">
      <p class="feed-page__weekly-label">THIS WEEK'S DEEPEST RECOVERY</p>
      <p class="feed-page__weekly-score">
        {{ weeklyBest.bestAxisLabel }} <span>+{{ weeklyBest.bestDeltaValue }}</span>
      </p>
      <p v-if="weeklyBest.reviewText" class="feed-page__weekly-program">{{ weeklyBest.reviewText }}</p>
      <p v-if="weeklyBest.stops?.length" class="feed-page__weekly-stops">
        📍 {{ weeklyBest.stops.map((s) => s.facilityNameSnapshot || s.titleSnapshot).join(' · ') }}
      </p>
      <p class="feed-page__weekly-meta">{{ weeklyBest.visitedYm }}</p>
      <span class="feed-page__weekly-type">
        {{ WELLNESS_TYPE_LABEL[weeklyBest.wellnessTypeSnapshot]?.emoji }} {{ WELLNESS_TYPE_LABEL[weeklyBest.wellnessTypeSnapshot]?.name || weeklyBest.wellnessTypeSnapshot }}
      </span>
    </div>

    <p v-if="errorMessage" class="feed-page__empty">{{ errorMessage }}</p>

    <!-- 최근 회복 기록 -->
    <div class="feed-page__section-header">
      <span class="feed-page__section-title">최근 회복 기록</span>
      <span class="feed-page__section-count">{{ filteredRecords.length }}건</span>
    </div>

    <!-- 피드 카드 목록 -->
    <div v-if="!loading" class="feed-page__list">
      <article
        v-for="record in filteredRecords"
        :key="record.shareId"
        class="feed-card"
      >
        <!-- 유저 정보 -->
        <div class="feed-card__user-row">
          <div class="feed-card__user-info">
            <span class="feed-card__user-emoji">{{ WELLNESS_TYPE_LABEL[record.wellnessTypeSnapshot]?.emoji || '🌿' }}</span>
            <div class="feed-card__user-text">
              <span class="feed-card__user-type">{{ WELLNESS_TYPE_LABEL[record.wellnessTypeSnapshot]?.name || record.wellnessTypeSnapshot }}</span>
              <span class="feed-card__user-meta">{{ record.visitedYm }}</span>
            </div>
          </div>
          <span v-if="myWellnessType && record.wellnessTypeSnapshot === myWellnessType.wellnessType" class="feed-card__same-type-badge">
            나와 같은 유형
          </span>
        </div>

        <!-- 회복 점수 칩 -->
        <div class="feed-card__scores">
          <div
            v-for="score in scoresOf(record)"
            :key="score.label"
            class="feed-card__score-chip"
            :class="{ 'feed-card__score-chip--top': score.value === maxScore(scoresOf(record)) }"
          >
            <span class="feed-card__score-value">{{ score.value >= 0 ? '+' : '' }}{{ score.value }}</span>
            <span class="feed-card__score-label">{{ score.label }}</span>
          </div>
        </div>

        <!-- 방문지 -->
        <div v-if="record.stops?.length" class="feed-card__stops">
          <span v-for="(stop, i) in record.stops" :key="i" class="feed-card__stop-chip">
            📍 {{ stop.facilityNameSnapshot || stop.titleSnapshot }}
          </span>
        </div>

        <!-- 리뷰 -->
        <p v-if="record.reviewText" class="feed-card__review">{{ record.reviewText }}</p>
      </article>

      <!-- 빈 상태 -->
      <div v-if="filteredRecords.length === 0" class="feed-page__empty">
        <p>😶 아직 공유된 회복 기록이 없어요.</p>
      </div>
    </div>
    <div v-else class="feed-page__empty">불러오는 중...</div>
  </main>
</template>

<style scoped>
.feed-page {
  padding-bottom: calc(var(--nav-height) + var(--spacing-xl));
}

/* 헤더 */
.feed-page__header {
  padding-bottom: var(--spacing-lg);
}

.feed-page__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
  letter-spacing: 0.1em;
  margin-bottom: var(--spacing-xs);
}

.feed-page__title {
  font-size: 26px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  line-height: 1.3;
  margin-bottom: var(--spacing-sm);
}

.feed-page__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

/* 필터 */
.feed-page__filters {
  display: flex;
  gap: var(--spacing-xs);
  overflow-x: auto;
  padding-bottom: 4px;
  margin-bottom: var(--spacing-lg);
}

.feed-page__filter-chip {
  flex-shrink: 0;
  padding: 8px 18px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  border: 1.5px solid var(--color-border);
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  transition: all 0.2s;
  white-space: nowrap;
}

.feed-page__filter-chip--active {
  background-color: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

/* 이번 주 Best 카드 */
.feed-page__weekly-card {
  background: linear-gradient(145deg, #1e3d27 0%, #2d5c3a 100%);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg) var(--spacing-xl);
  margin-bottom: var(--spacing-xl);
  position: relative;
  overflow: hidden;
}

.feed-page__weekly-card::after {
  content: '🌿';
  position: absolute;
  right: var(--spacing-lg);
  bottom: var(--spacing-lg);
  font-size: 72px;
  opacity: 0.15;
  pointer-events: none;
}

.feed-page__weekly-label {
  font-size: 10px;
  font-weight: var(--font-weight-bold);
  color: rgba(255, 255, 255, 0.55);
  letter-spacing: 0.08em;
  margin-bottom: var(--spacing-sm);
}

.feed-page__weekly-score {
  font-size: 16px;
  font-weight: var(--font-weight-bold);
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 4px;
}

.feed-page__weekly-score span {
  font-size: 42px;
  color: #fff;
  line-height: 1;
}

.feed-page__weekly-program {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: #fff;
  margin-bottom: 4px;
}

.feed-page__weekly-stops {
  font-size: var(--font-size-xs);
  color: rgba(255, 255, 255, 0.75);
  margin-bottom: 4px;
}

.feed-page__weekly-meta {
  font-size: var(--font-size-xs);
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: var(--spacing-md);
}

.feed-page__weekly-type {
  display: inline-block;
  background-color: rgba(255, 255, 255, 0.15);
  border-radius: var(--radius-full);
  padding: 5px 14px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: rgba(255, 255, 255, 0.9);
}

/* 섹션 헤더 */
.feed-page__section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-md);
}

.feed-page__section-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.feed-page__section-count {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

/* 피드 목록 */
.feed-page__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

/* 피드 카드 */
.feed-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md) var(--spacing-lg);
}

.feed-card__user-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-sm);
}

.feed-card__user-info {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.feed-card__user-emoji {
  font-size: 28px;
  line-height: 1;
}

.feed-card__user-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.feed-card__user-type {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.feed-card__user-meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.feed-card__same-type-badge {
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 3px 10px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
}

/* 점수 칩 */
.feed-card__scores {
  display: flex;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-md);
}

.feed-card__score-chip {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 10px 6px;
  background-color: var(--color-bg);
  border-radius: var(--radius-md);
}

.feed-card__score-chip--top {
  background-color: var(--color-primary);
}

.feed-card__score-chip--top .feed-card__score-value,
.feed-card__score-chip--top .feed-card__score-label {
  color: #fff;
}

.feed-card__score-value {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  line-height: 1;
}

.feed-card__score-label {
  font-size: 10px;
  color: var(--color-text-muted);
}

/* 방문지 */
.feed-card__stops {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: var(--spacing-sm);
}

.feed-card__stop-chip {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  background-color: var(--color-bg);
  border-radius: var(--radius-full);
  padding: 3px 10px;
}

/* 리뷰 */
.feed-card__review {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.7;
}

/* 빈 상태 */
.feed-page__empty {
  text-align: center;
  padding: var(--spacing-xxl) 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
