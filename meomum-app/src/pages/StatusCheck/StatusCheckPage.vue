<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { indicators } from './data.js'
import { recordCourse, recordTrip } from '@/api/records.js'
import { ApiError } from '@/api/http.js'

const route = useRoute()
const router = useRouter()

const tripId = route.query.tripId || null
const itineraryItemId = route.query.itineraryItemId || null

// 지오펜스 이탈 알림 등에서 "마무리 설문"으로 바로 연결할 때 ?tab=after로 초기 탭을 지정할 수 있다.
const activeTab = ref(route.query.tab === 'after' ? 'after' : 'before')
const scores = ref(
  Object.fromEntries(indicators.map(ind => [ind.id, ind.defaultValue]))
)
const submitting = ref(false)
const errorMessage = ref('')

function getScoreLabel(score) {
  if (score >= 75) return '좋음'
  if (score >= 50) return '보통'
  if (score >= 25) return '낮음'
  return '매우 낮음'
}

async function submit() {
  if (submitting.value) return

  if (!tripId) {
    errorMessage.value = '연결된 여행 일정이 없어요. 일정 화면에서 다시 시도해주세요.'
    return
  }

  const payload = {
    recordPhase: activeTab.value === 'before' ? 'BEFORE' : 'AFTER',
    scoreBodyRelaxation: scores.value.body,
    scoreMentalCalm: scores.value.mind,
    scoreVitality: scores.value.energy,
    scoreRecoverySense: scores.value.refresh,
  }

  submitting.value = true
  errorMessage.value = ''
  try {
    if (itineraryItemId) {
      await recordCourse(tripId, itineraryItemId, payload)
    } else {
      await recordTrip(tripId, payload)
    }
    router.push({ name: 'ai-recommendation' })
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '기록을 저장하지 못했어요.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="status-page page-content">
    <h1 class="status-page__title">지금 나의 상태는?</h1>
    <p class="status-page__desc">4가지 지표로 현재 웰니스 상태를 기록해요.</p>

    <div class="status-page__tabs" role="tablist">
      <button
        role="tab"
        class="status-page__tab"
        :class="{ 'status-page__tab--active': activeTab === 'before' }"
        :aria-selected="activeTab === 'before'"
        @click="activeTab = 'before'"
      >
        여행 전 설문
      </button>
      <button
        role="tab"
        class="status-page__tab"
        :class="{ 'status-page__tab--active': activeTab === 'after' }"
        :aria-selected="activeTab === 'after'"
        @click="activeTab = 'after'"
      >
        여행 후 설문
      </button>
    </div>

    <div class="status-page__sliders">
      <div
        v-for="indicator in indicators"
        :key="indicator.id"
        class="status-page__slider-item"
      >
        <div class="status-page__slider-header">
          <span class="status-page__slider-icon">{{ indicator.icon }}</span>
          <div class="status-page__slider-info">
            <div class="status-page__slider-title-row">
              <p class="status-page__slider-label">{{ indicator.label }}</p>
              <span class="status-page__slider-score">{{ scores[indicator.id] }}</span>
            </div>
            <p class="status-page__slider-desc">{{ indicator.description }}</p>
          </div>
        </div>

        <input
          type="range"
          :id="`slider-${indicator.id}`"
          min="0"
          max="100"
          :value="scores[indicator.id]"
          class="status-page__range"
          :aria-label="indicator.label"
          @input="scores[indicator.id] = Number($event.target.value)"
        />

        <div class="status-page__slider-labels">
          <span>{{ indicator.minLabel }}</span>
          <span>{{ getScoreLabel(scores[indicator.id]) }}</span>
          <span>{{ indicator.maxLabel }}</span>
        </div>
      </div>
    </div>

    <p v-if="errorMessage" class="status-page__error">{{ errorMessage }}</p>

    <button class="btn-primary status-page__submit" :disabled="submitting" @click="submit">
      {{ submitting ? '저장하는 중...' : 'AI 분석 결과 보기 →' }}
    </button>
  </main>
</template>

<style scoped>
.status-page {
  padding-bottom: calc(var(--nav-height) + var(--spacing-xl));
}

.status-page__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-xs);
}

.status-page__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-lg);
}

.status-page__tabs {
  display: flex;
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-full);
  padding: 4px;
  margin-bottom: var(--spacing-xl);
}

.status-page__tab {
  flex: 1;
  padding: 9px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.status-page__tab--active {
  background-color: var(--color-surface);
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
  box-shadow: var(--shadow-sm);
}

.status-page__sliders {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xl);
  margin-bottom: var(--spacing-xl);
}

.status-page__slider-item {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.status-page__slider-header {
  display: flex;
  gap: var(--spacing-sm);
}

.status-page__slider-icon {
  font-size: 22px;
  flex-shrink: 0;
  margin-top: 2px;
}

.status-page__slider-info {
  flex: 1;
}

.status-page__slider-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2px;
}

.status-page__slider-label {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
}

.status-page__slider-score {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
}

.status-page__slider-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.status-page__range {
  width: 100%;
  -webkit-appearance: none;
  appearance: none;
  height: 6px;
  background: linear-gradient(
    to right,
    var(--color-primary) 0%,
    var(--color-primary) v-bind("scores[indicator.id] + '%'"),
    var(--color-border) v-bind("scores[indicator.id] + '%'"),
    var(--color-border) 100%
  );
  border-radius: var(--radius-full);
  outline: none;
  cursor: pointer;
}

.status-page__range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: var(--color-primary);
  box-shadow: 0 2px 6px rgba(45, 92, 58, 0.35);
  cursor: pointer;
}

.status-page__range::-moz-range-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: var(--color-primary);
  box-shadow: 0 2px 6px rgba(45, 92, 58, 0.35);
  cursor: pointer;
  border: none;
}

.status-page__slider-labels {
  display: flex;
  justify-content: space-between;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.status-page__error {
  font-size: var(--font-size-sm);
  color: var(--color-error);
  margin-bottom: var(--spacing-sm);
}

.status-page__submit {
  margin-top: var(--spacing-lg);
}

.status-page__submit:disabled {
  opacity: 0.6;
}
</style>
