<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import AppHeader from '@/components/common/AppHeader.vue'
import { questions } from './data.js'

const router = useRouter()

const answers = ref({})
const currentIndex = ref(0)

const currentQuestion = computed(() => questions[currentIndex.value])
const progress = computed(() => ((currentIndex.value) / questions.length) * 100)
const isLast = computed(() => currentIndex.value === questions.length - 1)
const hasAnswer = computed(() => answers.value[currentQuestion.value.questionId] !== undefined)

function selectOption(optionId) {
  answers.value[currentQuestion.value.questionId] = optionId
}

function goNext() {
  if (!hasAnswer.value) return
  if (isLast.value) {
    finishTest()
  } else {
    currentIndex.value++
  }
}

function goPrev() {
  if (currentIndex.value > 0) currentIndex.value--
}

function finishTest() {
  const typeCounts = { FOREST: 0, WATER: 0, INNER: 0, ACTIVE: 0 }
  for (const [qId, optionId] of Object.entries(answers.value)) {
    const question = questions.find(q => q.questionId === Number(qId))
    const option = question?.options.find(o => o.optionId === optionId)
    if (option?.typeCode) typeCounts[option.typeCode]++
  }
  const winnerType = Object.entries(typeCounts).reduce((a, b) => a[1] >= b[1] ? a : b)[0]
  router.push({ name: 'wellness-test-result', query: { type: winnerType } })
}
</script>

<template>
  <div class="questions-page">
    <AppHeader />

    <div class="questions-page__progress-bar" role="progressbar" :aria-valuenow="currentIndex + 1" :aria-valuemax="questions.length">
      <div class="questions-page__progress-fill" :style="{ width: progress + '%' }"></div>
    </div>

    <div class="questions-page__meta">
      <span class="questions-page__count">{{ currentIndex + 1 }} / {{ questions.length }}</span>
    </div>

    <main class="questions-page__content">
      <p class="questions-page__category section-label">HEALING REFLECTION</p>

      <h2 class="questions-page__question">{{ currentQuestion.text }}</h2>

      <div class="questions-page__options" role="radiogroup" :aria-labelledby="`question-${currentQuestion.questionId}`">
        <label
          v-for="option in currentQuestion.options"
          :key="option.optionId"
          class="questions-page__option"
          :class="{ 'questions-page__option--selected': answers[currentQuestion.questionId] === option.optionId }"
        >
          <input
            type="radio"
            :name="`question-${currentQuestion.questionId}`"
            :value="option.optionId"
            class="sr-only"
            :checked="answers[currentQuestion.questionId] === option.optionId"
            @change="selectOption(option.optionId)"
          />
          <span class="questions-page__option-dot"></span>
          <span class="questions-page__option-text">{{ option.text }}</span>
        </label>
      </div>
    </main>

    <div class="questions-page__nav">
      <button
        class="questions-page__prev-btn"
        :disabled="currentIndex === 0"
        @click="goPrev"
        aria-label="이전 질문"
      >
        ←
      </button>
      <button
        class="questions-page__next-btn"
        :disabled="!hasAnswer"
        @click="goNext"
      >
        {{ isLast ? '결과 보기' : '다음' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.questions-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-top: var(--header-height);
}

.questions-page__progress-bar {
  height: 4px;
  background-color: var(--color-border);
}

.questions-page__progress-fill {
  height: 100%;
  background-color: var(--color-primary);
  transition: width 0.4s ease;
}

.questions-page__meta {
  padding: var(--spacing-md) var(--page-padding) 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.questions-page__count {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.questions-page__content {
  flex: 1;
  padding: var(--spacing-lg) var(--page-padding);
  overflow-y: auto;
}

.questions-page__category {
  margin-bottom: var(--spacing-sm);
  color: var(--color-primary);
}

.questions-page__question {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  line-height: 1.5;
  margin-bottom: var(--spacing-xl);
}

.questions-page__options {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.questions-page__option {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  border-radius: var(--radius-md);
  border: 1.5px solid var(--color-border);
  background-color: var(--color-surface);
  cursor: pointer;
  transition: all 0.2s;
}

.questions-page__option:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-subtle);
}

.questions-page__option--selected {
  border-color: var(--color-primary);
  background-color: var(--color-primary-subtle);
}

.questions-page__option-dot {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid var(--color-border);
  flex-shrink: 0;
  margin-top: 2px;
  transition: all 0.2s;
}

.questions-page__option--selected .questions-page__option-dot {
  border-color: var(--color-primary);
  background-color: var(--color-primary);
  box-shadow: inset 0 0 0 3px #fff;
}

.questions-page__option-text {
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: 1.5;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.questions-page__nav {
  position: sticky;
  bottom: var(--nav-height);
  display: flex;
  gap: var(--spacing-sm);
  padding: var(--spacing-md) var(--page-padding);
  background-color: var(--color-surface);
  border-top: 1px solid var(--color-border-light);
}

.questions-page__prev-btn {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-full);
  border: 1.5px solid var(--color-border);
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
  flex-shrink: 0;
  transition: all 0.2s;
}

.questions-page__prev-btn:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.questions-page__prev-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.questions-page__next-btn {
  flex: 1;
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  height: 48px;
  transition: background-color 0.2s;
}

.questions-page__next-btn:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}

.questions-page__next-btn:disabled {
  background-color: var(--color-border);
  color: var(--color-text-muted);
  cursor: not-allowed;
}
</style>
