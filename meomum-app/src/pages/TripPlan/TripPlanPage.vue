<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useTripStore } from '@/stores/tripStore.js'
import TripScheduleItem from './components/TripScheduleItem.vue'
import { aiSuggestions, defaultTripTemplate } from './data.js'

const router = useRouter()
const tripStore = useTripStore()

const trip = ref(
  tripStore.currentTripDraft
    ? { ...tripStore.currentTripDraft }
    : { ...defaultTripTemplate, schedule: defaultTripTemplate.schedule.map(s => ({ ...s })) }
)

const selectedDay = ref(1)

const totalDays = computed(() => {
  if (!trip.value.startDate || !trip.value.endDate) return 3
  const start = new Date(trip.value.startDate)
  const end = new Date(trip.value.endDate)
  return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1)
})

const days = computed(() => Array.from({ length: totalDays.value }, (_, i) => i + 1))

const daySchedule = computed(() =>
  trip.value.schedule
    .filter(item => item.day === selectedDay.value)
    .sort((a, b) => a.time.localeCompare(b.time))
)

const showAiSuggestion = computed(() => daySchedule.value.length > 0 && daySchedule.value.length < 4)

let nextId = trip.value.schedule.length + 1

function addCourse() {
  trip.value.schedule.push({
    id: nextId++,
    day: selectedDay.value,
    time: '10:00',
    title: '새 일정',
    type: '웰니스 코스',
  })
}

function removeScheduleItem(itemId) {
  trip.value.schedule = trip.value.schedule.filter(item => item.id !== itemId)
}

function addAiSuggestion(suggestion) {
  trip.value.schedule.push({
    id: nextId++,
    day: selectedDay.value,
    time: '12:00',
    title: suggestion.name,
    type: '주변 관광',
  })
}

function saveTrip() {
  tripStore.saveTrip({ ...trip.value, tripId: trip.value.tripId || Date.now() })
  router.push({ name: 'my-page' })
}
</script>

<template>
  <div class="trip-plan-page">
    <!-- 상단 헤더 -->
    <header class="trip-plan-page__header">
      <button class="trip-plan-page__back" @click="router.back()" aria-label="뒤로가기">←</button>
      <h1 class="trip-plan-page__title">일정 만들기</h1>
      <button class="trip-plan-page__save-draft">임시저장</button>
    </header>

    <!-- 여행 정보 -->
    <div class="trip-plan-page__info">
      <h2 class="trip-plan-page__trip-title">{{ trip.title }}</h2>
      <div class="trip-plan-page__chips">
        <span class="trip-plan-page__chip">📍 {{ trip.location || '장소 미정' }}</span>
        <span class="trip-plan-page__chip">
          📅 {{ trip.startDate?.slice(5).replace('-', '.') }} – {{ trip.endDate?.slice(5).replace('-', '.') }}
        </span>
      </div>
    </div>

    <!-- Day 탭 -->
    <div class="trip-plan-page__day-tabs scroll-hidden">
      <button
        v-for="day in days"
        :key="day"
        class="trip-plan-page__day-tab"
        :class="{ 'trip-plan-page__day-tab--active': selectedDay === day }"
        @click="selectedDay = day"
      >
        Day {{ day }}
      </button>
    </div>

    <!-- 타임라인 -->
    <main class="trip-plan-page__timeline">
      <ul v-if="daySchedule.length" class="trip-plan-page__schedule-list">
        <template v-for="(item, index) in daySchedule" :key="item.id">
          <TripScheduleItem :item="item" @remove="removeScheduleItem" />

          <!-- AI 추천 인서트 (첫 번째 아이템 뒤에 표시) -->
          <li v-if="index === 0 && showAiSuggestion" class="trip-plan-page__ai-insert">
            <div class="trip-plan-page__ai-card">
              <p class="trip-plan-page__ai-text">이 사이에 이런 곳은 어때요?</p>
              <div class="trip-plan-page__ai-suggestions">
                <button
                  v-for="sug in aiSuggestions"
                  :key="sug.id"
                  class="trip-plan-page__ai-chip"
                  @click="addAiSuggestion(sug)"
                >
                  {{ sug.emoji }} {{ sug.name }} +
                </button>
                <button class="trip-plan-page__ai-skip">건너뛰기</button>
              </div>
            </div>
          </li>
        </template>
      </ul>

      <div v-else class="trip-plan-page__empty">
        <span>🌿</span>
        <p>Day {{ selectedDay }} 일정을 추가해주세요.</p>
      </div>

      <button class="trip-plan-page__add-course" @click="addCourse">
        + 코스 추가하기
      </button>
    </main>

    <!-- 하단 고정 버튼 -->
    <footer class="trip-plan-page__footer">
      <button class="trip-plan-page__finish-btn" @click="saveTrip">
        일정 완성하기
      </button>
    </footer>
  </div>
</template>

<style scoped>
.trip-plan-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-bottom: 80px;
}

.trip-plan-page__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md) var(--page-padding);
  background-color: var(--color-surface);
  border-bottom: 1px solid var(--color-border-light);
  position: sticky;
  top: 0;
  z-index: 10;
}

.trip-plan-page__back {
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
  padding: 4px 8px;
}

.trip-plan-page__title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
}

.trip-plan-page__save-draft {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.trip-plan-page__info {
  padding: var(--spacing-md) var(--page-padding);
  border-bottom: 1px solid var(--color-border-light);
}

.trip-plan-page__trip-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-sm);
}

.trip-plan-page__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
}

.trip-plan-page__chip {
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-full);
  padding: 5px 12px;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border-light);
}

.trip-plan-page__day-tabs {
  display: flex;
  gap: var(--spacing-xs);
  overflow-x: auto;
  padding: var(--spacing-md) var(--page-padding);
  border-bottom: 1px solid var(--color-border-light);
}

.trip-plan-page__day-tab {
  flex-shrink: 0;
  padding: 8px 18px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  border: 1.5px solid var(--color-border);
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.trip-plan-page__day-tab--active {
  background-color: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.trip-plan-page__timeline {
  flex: 1;
  padding: var(--spacing-lg) var(--page-padding);
}

.trip-plan-page__schedule-list {
  display: flex;
  flex-direction: column;
  margin-bottom: var(--spacing-lg);
}

.trip-plan-page__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-2xl) 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.trip-plan-page__empty span {
  font-size: 36px;
}

/* AI 추천 인서트 */
.trip-plan-page__ai-insert {
  margin: var(--spacing-sm) 0;
  padding-left: 60px;
}

.trip-plan-page__ai-card {
  background-color: #fef9e7;
  border: 1px solid #fde68a;
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
}

.trip-plan-page__ai-text {
  font-size: var(--font-size-sm);
  color: #92400e;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--spacing-sm);
}

.trip-plan-page__ai-suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
}

.trip-plan-page__ai-chip {
  background-color: #fff;
  border: 1px solid #fcd34d;
  border-radius: var(--radius-full);
  padding: 5px 10px;
  font-size: var(--font-size-xs);
  color: #92400e;
  font-weight: var(--font-weight-medium);
  transition: all 0.2s;
}

.trip-plan-page__ai-chip:hover {
  background-color: #fef3c7;
}

.trip-plan-page__ai-skip {
  padding: 5px 10px;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.trip-plan-page__add-course {
  width: 100%;
  padding: 12px;
  border: 1.5px dashed var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.trip-plan-page__add-course:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background-color: var(--color-primary-subtle);
}

.trip-plan-page__footer {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--page-max-width);
  padding: var(--spacing-md) var(--page-padding);
  background-color: var(--color-surface);
  border-top: 1px solid var(--color-border-light);
  z-index: 50;
}

.trip-plan-page__finish-btn {
  width: 100%;
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 14px;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  transition: background-color 0.2s;
}

.trip-plan-page__finish-btn:hover {
  background-color: var(--color-primary-dark);
}
</style>
