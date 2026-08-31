<script setup>
import { useRouter } from 'vue-router'

defineProps({
  condition: { type: Object, required: true },
})

const router = useRouter()
</script>

<template>
  <section class="today-condition">
    <p class="today-condition__label section-label">TODAY'S CONDITION</p>
    <h2 class="today-condition__greeting">오늘도 평온한 하루예요, {{ condition.userName }}님.</h2>
    <p class="today-condition__date">{{ condition.date }} · {{ condition.dayOfWeek }}</p>

    <div v-if="condition.scores?.length" class="today-condition__scores">
      <div
        v-for="item in condition.scores"
        :key="item.id"
        class="score-item"
      >
        <div class="score-item__gauge">
          <svg viewBox="0 0 56 56" class="score-item__svg" aria-hidden="true">
            <circle cx="28" cy="28" r="24" class="score-item__track" />
            <circle
              cx="28" cy="28" r="24"
              class="score-item__fill"
              :stroke-dasharray="`${item.score * 1.508} 150.8`"
            />
          </svg>
          <span class="score-item__value">{{ item.score }}</span>
        </div>
        <p class="score-item__label">{{ item.label }}</p>
      </div>
    </div>

    <div class="today-condition__ai-card">
      <span class="today-condition__ai-icon">🌿</span>
      <p class="today-condition__ai-message">{{ condition.aiMessage }}</p>
      <button class="today-condition__ai-cta" @click="router.push({ name: 'healing-reflection' })">
        오늘 기록하기 →
      </button>
    </div>

    <div v-if="condition.upcomingTrip" class="today-condition__trip-banner">
      <div class="today-condition__trip-info">
        <p class="today-condition__trip-label">다가오는 여행</p>
        <p class="today-condition__trip-period">{{ condition.upcomingTrip.period }}</p>
      </div>
      <span class="today-condition__trip-dday">{{ condition.upcomingTrip.dDay }}</span>
    </div>
  </section>
</template>

<style scoped>
.today-condition {
  padding: var(--spacing-lg) 0;
  border-bottom: 1px solid var(--color-border-light);
}

.today-condition__label {
  margin-bottom: var(--spacing-xs);
}

.today-condition__greeting {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-xs);
  line-height: 1.4;
}

.today-condition__date {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-lg);
}

.today-condition__scores {
  display: flex;
  gap: var(--spacing-lg);
  margin-bottom: var(--spacing-lg);
}

.score-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-xs);
}

.score-item__gauge {
  position: relative;
  width: 56px;
  height: 56px;
}

.score-item__svg {
  width: 56px;
  height: 56px;
  transform: rotate(-90deg);
}

.score-item__track {
  fill: none;
  stroke: var(--color-border);
  stroke-width: 5;
}

.score-item__fill {
  fill: none;
  stroke: var(--color-primary);
  stroke-width: 5;
  stroke-linecap: round;
  transition: stroke-dasharray 0.6s ease;
}

.score-item__value {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.score-item__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  text-align: center;
  white-space: nowrap;
}

.today-condition__ai-card {
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.today-condition__ai-icon {
  font-size: 20px;
}

.today-condition__ai-message {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-primary-dark);
  line-height: 1.5;
}

.today-condition__ai-cta {
  align-self: flex-start;
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 8px var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  transition: background-color 0.2s;
}

.today-condition__ai-cta:hover {
  background-color: var(--color-primary-dark);
}

.today-condition__trip-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  border: 1px solid var(--color-border-light);
}

.today-condition__trip-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-bottom: 2px;
}

.today-condition__trip-period {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.today-condition__trip-dday {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 4px 12px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}
</style>
