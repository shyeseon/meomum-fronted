<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AppHeader from '@/components/common/AppHeader.vue'
import { getWellnessTypeCheckQuestions, submitWellnessTypeCheck } from '@/api/wellness.js'

const router = useRouter()

const questions = ref([])
const loading = ref(false)
const errorMessage = ref('')
const submitting = ref(false)

const answers = ref({})
const currentIndex = ref(0)

const currentQuestion = computed(() => questions.value[currentIndex.value])
const progress = computed(() => ((currentIndex.value) / questions.value.length) * 100)
const isLast = computed(() => currentIndex.value === questions.value.length - 1)
const hasAnswer = computed(() => currentQuestion.value && answers.value[currentQuestion.value.questionCode] !== undefined)

async function loadQuestions() {
  loading.value = true
  errorMessage.value = ''
  try {
    questions.value = await getWellnessTypeCheckQuestions()
  } catch (error) {
    errorMessage.value = '질문을 불러오지 못했어요. 잠시 후 다시 시도해주세요.'
  } finally {
    loading.value = false
  }
}

onMounted(loadQuestions)

function selectOption(optionCode) {
  answers.value[currentQuestion.value.questionCode] = optionCode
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

/** 이중 유형(주+부) 선택지를 감안한 근사치. 실제 채점은 서버(scoring_config)가 정답이며, 이건 제출 실패 시의 대체용이다. */
function estimateWinnerType() {
  const typeScores = { FOREST: 0, WATER: 0, INNER: 0, ACTIVITY: 0 }
  for (const [questionCode, optionCode] of Object.entries(answers.value)) {
    const question = questions.value.find(q => q.questionCode === questionCode)
    const option = question?.options.find(o => o.optionCode === optionCode)
    if (!option) continue
    if (option.typeCode) typeScores[option.typeCode] += 1
    if (option.subTypeCode) typeScores[option.subTypeCode] += 0.5
  }
  return Object.entries(typeScores).reduce((a, b) => a[1] >= b[1] ? a : b)[0]
}

async function finishTest() {
  submitting.value = true
  try {
    // 채점(4유형 정규화 점수 산출)은 서버 전용 — scoring_config를 클라이언트에 노출하지 않는다.
    const result = await submitWellnessTypeCheck(
      Object.entries(answers.value).map(([questionCode, selectedOptionCode]) => ({ questionCode, selectedOptionCode }))
    )
    router.push({ name: 'wellness-test-result', query: { type: result.wellnessType } })
  } catch (error) {
    // 제출이 실패하면 서버에 결과가 남지 않아 다른 화면에서는 "결과 없음"으로 보일 수 있다.
    // 그래도 사용자가 답변은 다 했으니 근사치로나마 결과 화면은 보여준다.
    router.push({ name: 'wellness-test-result', query: { type: estimateWinnerType() } })
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="questions-page">
    <AppHeader />

    <p v-if="loading" class="questions-page__status">불러오는 중...</p>
    <div v-else-if="errorMessage" class="questions-page__status questions-page__status--error">
      {{ errorMessage }}
      <button class="questions-page__retry-btn" @click="loadQuestions">다시 시도</button>
    </div>

    <template v-else-if="currentQuestion">
      <div class="questions-page__progress-bar" role="progressbar" :aria-valuenow="currentIndex + 1" :aria-valuemax="questions.length">
        <div class="questions-page__progress-fill" :style="{ width: progress + '%' }"></div>
      </div>

      <div class="questions-page__meta">
        <span class="questions-page__count">{{ currentIndex + 1 }} / {{ questions.length }}</span>
      </div>

      <main class="questions-page__content">
        <p class="questions-page__category section-label">HEALING REFLECTION</p>

        <h2 class="questions-page__question">{{ currentQuestion.text }}</h2>

        <div class="questions-page__options" role="radiogroup" :aria-labelledby="`question-${currentQuestion.questionCode}`">
          <label
            v-for="option in currentQuestion.options"
            :key="option.optionCode"
            class="questions-page__option"
            :class="{ 'questions-page__option--selected': answers[currentQuestion.questionCode] === option.optionCode }"
          >
            <input
              type="radio"
              :name="`question-${currentQuestion.questionCode}`"
              :value="option.optionCode"
              class="sr-only"
              :checked="answers[currentQuestion.questionCode] === option.optionCode"
              @change="selectOption(option.optionCode)"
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
          :disabled="!hasAnswer || submitting"
          @click="goNext"
        >
          {{ isLast ? (submitting ? '제출 중...' : '결과 보기') : '다음' }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.questions-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-top: var(--header-height);
}

.questions-page__status {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-md);
  padding: var(--spacing-xl) var(--page-padding);
  text-align: center;
  color: var(--color-text-muted);
}

.questions-page__status--error {
  color: var(--color-text-primary);
}

.questions-page__retry-btn {
  border-radius: var(--radius-full);
  padding: 8px 16px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  border: 1.5px solid var(--color-primary);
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
