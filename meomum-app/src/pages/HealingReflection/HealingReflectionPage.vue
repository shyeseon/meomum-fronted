<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { reflectionQuestions, scaleOptions } from './data.js'

const router = useRouter()

const currentIndex = ref(0)
const answers = ref({})

const currentQuestion = computed(() => reflectionQuestions[currentIndex.value])
const totalQuestions = computed(() => reflectionQuestions.length)
const progress = computed(() => ((currentIndex.value + 1) / totalQuestions.value) * 100)
const isAnswered = computed(() => answers.value[currentQuestion.value.questionId] !== undefined)
const isFirst = computed(() => currentIndex.value === 0)
const isLast = computed(() => currentIndex.value === totalQuestions.value - 1)

function selectAnswer(value) {
  answers.value[currentQuestion.value.questionId] = value
}

function prev() {
  if (!isFirst.value) currentIndex.value--
}

function next() {
  if (!isAnswered.value) return
  if (isLast.value) {
    router.push({ name: 'report' })
  } else {
    currentIndex.value++
  }
}
</script>

<template>
  <div class="reflection-page">
    <!-- 상단 헤더 -->
    <header class="reflection-page__header">
      <button class="reflection-page__close" @click="router.back()" aria-label="닫기">×</button>
      <div class="reflection-page__progress-info">
        <span class="reflection-page__progress-text">{{ currentIndex + 1 }} / {{ totalQuestions }}</span>
      </div>
      <div style="width: 32px;"></div>
    </header>

    <!-- 프로그레스 바 -->
    <div class="reflection-page__progress-bar" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100">
      <div class="reflection-page__progress-fill" :style="{ width: progress + '%' }"></div>
    </div>

    <!-- 질문 영역 -->
    <main class="reflection-page__main">
      <!-- 카테고리 라벨 -->
      <p class="reflection-page__category">{{ currentQuestion.category }}</p>

      <!-- 질문 텍스트 -->
      <h2 class="reflection-page__question">{{ currentQuestion.text }}</h2>

      <!-- 7점 척도 -->
      <fieldset class="reflection-page__scale-group">
        <legend class="sr-only">{{ currentQuestion.text }}</legend>
        <div class="reflection-page__scale-labels">
          <span class="reflection-page__scale-label-text">전혀<br>그렇지<br>않다</span>
          <div class="reflection-page__scale-options">
            <label
              v-for="option in scaleOptions"
              :key="option.value"
              class="reflection-page__scale-option"
              :class="{ 'reflection-page__scale-option--selected': answers[currentQuestion.questionId] === option.value }"
            >
              <input
                type="radio"
                class="sr-only"
                :name="`q-${currentQuestion.questionId}`"
                :value="option.value"
                :checked="answers[currentQuestion.questionId] === option.value"
                @change="selectAnswer(option.value)"
              />
              <span class="reflection-page__scale-dot"></span>
              <span class="reflection-page__scale-num">{{ option.value }}</span>
            </label>
          </div>
          <span class="reflection-page__scale-label-text">매우<br>그렇다</span>
        </div>
      </fieldset>

      <!-- 선택 상태 표시 -->
      <div v-if="answers[currentQuestion.questionId]" class="reflection-page__selected-label">
        "{{ scaleOptions.find(o => o.value === answers[currentQuestion.questionId])?.label }}"을 선택했어요
      </div>
    </main>

    <!-- 하단 네비게이션 -->
    <footer class="reflection-page__footer">
      <button
        class="reflection-page__nav-btn reflection-page__nav-btn--prev"
        :disabled="isFirst"
        @click="prev"
      >
        이전
      </button>
      <button
        class="reflection-page__nav-btn reflection-page__nav-btn--next"
        :disabled="!isAnswered"
        @click="next"
      >
        {{ isLast ? '완료하기' : '다음' }}
      </button>
    </footer>
  </div>
</template>

<style scoped>
.reflection-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--color-surface);
  padding-bottom: var(--nav-height);
}

/* 헤더 */
.reflection-page__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md) var(--page-padding);
}

.reflection-page__close {
  width: 32px;
  height: 32px;
  font-size: 22px;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background-color 0.2s;
}

.reflection-page__close:hover {
  background-color: var(--color-surface-alt);
}

.reflection-page__progress-info {
  text-align: center;
}

.reflection-page__progress-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
}

/* 프로그레스 바 */
.reflection-page__progress-bar {
  height: 4px;
  background-color: var(--color-border-light);
  overflow: hidden;
}

.reflection-page__progress-fill {
  height: 100%;
  background-color: var(--color-primary);
  transition: width 0.4s ease;
  border-radius: 0 2px 2px 0;
}

/* 메인 콘텐츠 */
.reflection-page__main {
  flex: 1;
  padding: var(--spacing-2xl) var(--page-padding) var(--spacing-lg);
  display: flex;
  flex-direction: column;
}

.reflection-page__category {
  font-size: var(--font-size-sm);
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--spacing-md);
}

.reflection-page__question {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  line-height: 1.5;
  margin-bottom: var(--spacing-2xl);
}

/* 7점 척도 */
.reflection-page__scale-group {
  border: none;
  padding: 0;
  margin: 0;
}

.reflection-page__scale-labels {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.reflection-page__scale-label-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-align: center;
  line-height: 1.4;
  flex-shrink: 0;
  width: 36px;
}

.reflection-page__scale-options {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0;
  position: relative;
}

.reflection-page__scale-options::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 8px;
  right: 8px;
  height: 2px;
  background-color: var(--color-border-light);
  transform: translateY(-50%);
  z-index: 0;
}

.reflection-page__scale-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  position: relative;
  z-index: 1;
}

.reflection-page__scale-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid var(--color-border);
  background-color: var(--color-surface);
  transition: all 0.2s;
  display: block;
}

.reflection-page__scale-option--selected .reflection-page__scale-dot {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  box-shadow: 0 0 0 4px var(--color-primary-subtle);
}

.reflection-page__scale-num {
  font-size: 11px;
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
  transition: color 0.2s;
}

.reflection-page__scale-option--selected .reflection-page__scale-num {
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
}

/* 선택 표시 */
.reflection-page__selected-label {
  margin-top: var(--spacing-xl);
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-primary);
  font-weight: var(--font-weight-medium);
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-md);
  padding: var(--spacing-sm) var(--spacing-md);
}

/* 하단 네비게이션 */
.reflection-page__footer {
  display: flex;
  gap: var(--spacing-sm);
  padding: var(--spacing-md) var(--page-padding);
  border-top: 1px solid var(--color-border-light);
}

.reflection-page__nav-btn {
  flex: 1;
  padding: 14px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  transition: all 0.2s;
}

.reflection-page__nav-btn--prev {
  border: 1.5px solid var(--color-border);
  color: var(--color-text-secondary);
}

.reflection-page__nav-btn--prev:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.reflection-page__nav-btn--prev:disabled {
  opacity: 0.35;
  cursor: default;
}

.reflection-page__nav-btn--next {
  background-color: var(--color-primary);
  color: #fff;
}

.reflection-page__nav-btn--next:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}

.reflection-page__nav-btn--next:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
