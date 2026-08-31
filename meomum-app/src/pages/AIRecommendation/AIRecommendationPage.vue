<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getRecommendations } from '@/api/recommendations.js'
import { getCurrentWellnessType } from '@/api/wellness.js'
import { createTripFromProgram } from '@/api/trips.js'
import { ApiError } from '@/api/http.js'

const router = useRouter()

const WELLNESS_TYPE_LABEL = {
  FOREST: { icon: '🌲', name: '숲에 머무는 사람', description: '자연과 고요함에서 에너지를 얻는 유형' },
  WATER: { icon: '💧', name: '물가에서 쉬는 사람', description: '물과 흐름 곁에서 마음이 편안해지는 유형' },
  INNER: { icon: '🧘', name: '내면에 집중하는 사람', description: '고요히 나에게 집중할 때 회복되는 유형' },
  ACTIVITY: { icon: '⚡', name: '움직이며 회복하는 사람', description: '활동적인 경험을 통해 에너지를 얻는 유형' },
}

const AXIS_LABEL = [
  { key: 'scoreForest', label: '숲' },
  { key: 'scoreWater', label: '물' },
  { key: 'scoreInner', label: '내면' },
  { key: 'scoreActivity', label: '활동' },
]

const wellnessResult = ref(null)
const recommendations = ref([])
const loading = ref(true)
const needsTest = ref(false)
const errorMessage = ref('')
const addingId = ref(null)

const typeInfo = ref(WELLNESS_TYPE_LABEL.FOREST)

async function load() {
  loading.value = true
  errorMessage.value = ''
  needsTest.value = false
  try {
    const [result, recs] = await Promise.all([getCurrentWellnessType(), getRecommendations(10)])
    wellnessResult.value = result
    typeInfo.value = WELLNESS_TYPE_LABEL[result.wellnessType] || WELLNESS_TYPE_LABEL.FOREST
    recommendations.value = recs
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      needsTest.value = true
    } else {
      errorMessage.value = '추천 결과를 불러오지 못했어요.'
    }
  } finally {
    loading.value = false
  }
}

onMounted(load)

function goToWellnessTest() {
  router.push({ name: 'wellness-test-intro' })
}

function viewDetail(facilityId) {
  router.push({ name: 'program-detail', params: { facilityId } })
}

async function addToTrip(rec) {
  if (!rec.programId || addingId.value) return
  addingId.value = rec.facilityId
  try {
    const trip = await createTripFromProgram(rec.programId)
    router.push({ name: 'trip-plan', query: { tripId: trip.tripId } })
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '일정에 담지 못했어요.'
  } finally {
    addingId.value = null
  }
}
</script>

<template>
  <main class="ai-rec-page page-content">
    <div v-if="loading" class="ai-rec-page__state">불러오는 중...</div>

    <div v-else-if="needsTest" class="ai-rec-page__state">
      <p>웰니스 유형 검사를 먼저 진행해주세요.</p>
      <button class="ai-rec-page__add-btn" style="margin-top: 12px; padding: 10px 20px;" @click="goToWellnessTest">
        검사하러 가기
      </button>
    </div>

    <template v-else>
      <div class="ai-rec-page__badge">🌿 추천 결과</div>

      <h1 class="ai-rec-page__title">당신에게 맞는 웰니스 코스</h1>
      <p class="ai-rec-page__subtitle">웰니스 유형 검사 결과를 바탕으로 찾은 프로그램이에요.</p>

      <!-- 내 웰니스 유형 카드 -->
      <div class="ai-rec-page__type-card">
        <span class="ai-rec-page__type-icon">{{ typeInfo.icon }}</span>
        <div class="ai-rec-page__type-info">
          <p class="ai-rec-page__type-name">{{ typeInfo.name }}</p>
          <p class="ai-rec-page__type-desc">{{ typeInfo.description }}</p>
        </div>
      </div>

      <!-- 유형별 점수 -->
      <div v-if="wellnessResult" class="ai-rec-page__score-section">
        <div class="ai-rec-page__score-bars" style="flex: 1;">
          <div v-for="axis in AXIS_LABEL" :key="axis.key" class="ai-rec-page__score-bar-item">
            <span class="ai-rec-page__score-bar-label">{{ axis.label }}</span>
            <div class="progress-bar">
              <div class="progress-bar__fill" :style="{ width: Number(wellnessResult[axis.key] || 0) + '%' }"></div>
            </div>
            <span class="ai-rec-page__score-bar-value">{{ wellnessResult[axis.key] }}</span>
          </div>
        </div>
      </div>
      <p v-if="wellnessResult?.disclaimer" class="ai-rec-page__disclaimer">{{ wellnessResult.disclaimer }}</p>

      <p v-if="errorMessage" class="ai-rec-page__error">{{ errorMessage }}</p>

      <!-- 추천 프로그램 -->
      <section class="ai-rec-page__recommendations">
        <p class="section-label" style="margin-bottom: var(--spacing-xs);">RECOMMENDATIONS</p>
        <h2 class="ai-rec-page__section-title">추천 웰니스 시설</h2>

        <div class="ai-rec-page__rec-list">
          <div
            v-for="rec in recommendations"
            :key="rec.facilityId"
            class="ai-rec-page__rec-card"
          >
            <div class="ai-rec-page__rec-top">
              <div>
                <p class="ai-rec-page__rec-name">{{ rec.facilityName }}</p>
                <p class="ai-rec-page__rec-location">📍 {{ rec.baseAddr }}</p>
                <p v-if="rec.programName" class="ai-rec-page__rec-price">{{ rec.programName }} · {{ rec.priceText || '가격 문의' }}</p>
              </div>
              <span class="ai-rec-page__rec-match">{{ rec.matchPercent }}%<br><small>매칭</small></span>
            </div>
            <div class="ai-rec-page__rec-actions">
              <button class="ai-rec-page__detail-btn" @click="viewDetail(rec.facilityId)">
                자세히 보기
              </button>
              <button
                v-if="rec.programId"
                class="ai-rec-page__add-btn"
                :disabled="addingId === rec.facilityId"
                @click="addToTrip(rec)"
              >
                + 일정 추가
              </button>
            </div>
          </div>

          <p v-if="!recommendations.length" class="ai-rec-page__state">아직 추천할 시설이 없어요.</p>
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
.ai-rec-page {
  padding-bottom: calc(var(--nav-height) + var(--spacing-xl));
}

.ai-rec-page__state {
  padding: var(--spacing-2xl) 0;
  text-align: center;
  color: var(--color-text-secondary);
}

.ai-rec-page__error {
  font-size: var(--font-size-sm);
  color: var(--color-error);
  margin-bottom: var(--spacing-md);
}

.ai-rec-page__disclaimer {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-bottom: var(--spacing-lg);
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
  margin-bottom: var(--spacing-sm);
  align-items: center;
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

.ai-rec-page__add-btn:disabled {
  opacity: 0.6;
}
</style>
