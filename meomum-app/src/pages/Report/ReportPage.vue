<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getReport, requestReportGeneration } from '@/api/reports.js'
import { getMyShare, shareTrip, unshare } from '@/api/feed.js'
import { ApiError } from '@/api/http.js'

const router = useRouter()
const route = useRoute()

// MyPage에서는 tripId를 reportId 라우트 파라미터로 넘겨준다 — 리포트는 여행 1건당 1개다.
const tripId = route.params.reportId

const AXIS_LABEL = {
  bodyRelaxation: { label: '몸의 이완', icon: '💪', color: '#4a9d6f' },
  mentalCalm: { label: '마음의 평온', icon: '🧘', color: '#5b8fd6' },
  vitality: { label: '활력', icon: '⚡', color: '#e0a13a' },
  recoverySense: { label: '회복감', icon: '✨', color: '#c76b9c' },
}

const report = ref(null)
const computed_ = ref(null)
const narrative = ref(null)
const status = ref('loading') // loading | generating | ready | error
const errorMessage = ref('')
const expandedCourse = ref(null)

// 익명 공유(피드) — 이 여행을 이미 공유했으면 shareId가 채워져 "공유 취소"로 토글된다.
const myShareId = ref(null)
const showShareForm = ref(false)
const reviewText = ref('')
const sharing = ref(false)
const shareError = ref('')

let pollTimer = null
const CIRCUMFERENCE = 2 * Math.PI * 40

function dashArray(score) {
  return `${(Math.max(0, Math.min(100, score)) / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`
}

function safeParse(json) {
  if (!json) return null
  try {
    return JSON.parse(json)
  } catch {
    return null
  }
}

const axisEntries = computed(() => {
  if (!computed_.value?.tripDelta) return []
  return Object.entries(AXIS_LABEL)
    .map(([key, meta]) => ({ key, ...meta, delta: computed_.value.tripDelta[key] }))
    .filter((entry) => entry.delta?.before != null && entry.delta?.after != null)
})

async function loadOnce() {
  try {
    report.value = await getReport(tripId)
    computed_.value = safeParse(report.value.computedJson)
    narrative.value = safeParse(report.value.reportJson)
    status.value = 'ready'
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      status.value = 'generating'
      return false
    }
    status.value = 'error'
    errorMessage.value = error instanceof ApiError ? error.message : '리포트를 불러오지 못했어요.'
    return false
  }
  return true
}

async function startGeneration() {
  status.value = 'generating'
  try {
    await requestReportGeneration(tripId)
  } catch (error) {
    // 이미 생성 중인 작업이 있으면 서버가 기존 작업을 반환하므로 무시하고 폴링만 계속한다.
  }
  let attempts = 0
  pollTimer = setInterval(async () => {
    attempts += 1
    const done = await loadOnce()
    if (done || attempts >= 20) {
      clearInterval(pollTimer)
      pollTimer = null
      if (!done && status.value === 'generating') {
        status.value = 'error'
        errorMessage.value = '리포트 생성이 지연되고 있어요. 잠시 후 다시 시도해주세요.'
      }
    }
  }, 3000)
}

onMounted(async () => {
  // tripId 없이 이 페이지에 들어오면(예: 네비게이션에서 파라미터 없이 진입) API에 'undefined' 문자열이
  // 그대로 실려나가 FK 위반 에러가 난다 — 호출 자체를 막고 여행을 고를 수 있는 곳으로 안내한다.
  if (!tripId) {
    status.value = 'no-trip'
    return
  }
  const found = await loadOnce()
  if (!found && status.value === 'generating') {
    await startGeneration()
  }
  getMyShare(tripId)
    .then((share) => { myShareId.value = share?.shareId || null })
    .catch(() => {}) // 조회 실패해도 공유 버튼 자체는 그대로 "공유하기"로 두면 된다
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})

function toggleCourse(id) {
  expandedCourse.value = expandedCourse.value === id ? null : id
}

async function submitShare() {
  sharing.value = true
  shareError.value = ''
  try {
    const share = await shareTrip(tripId, reviewText.value.trim() || undefined)
    myShareId.value = share.shareId
    showShareForm.value = false
    reviewText.value = ''
  } catch (error) {
    shareError.value = error instanceof ApiError ? error.message : '공유하지 못했어요.'
  } finally {
    sharing.value = false
  }
}

async function cancelShare() {
  sharing.value = true
  shareError.value = ''
  try {
    await unshare(myShareId.value)
    myShareId.value = null
  } catch (error) {
    shareError.value = error instanceof ApiError ? error.message : '공유 취소하지 못했어요.'
  } finally {
    sharing.value = false
  }
}
</script>

<template>
  <div class="report-page">
    <div v-if="status === 'no-trip'" class="report-page__state">
      <p>어떤 여행의 리포트를 볼지 골라주세요.</p>
      <button class="report-page__retry-btn" @click="router.push({ name: 'my-page' })">여행 목록으로 가기</button>
    </div>

    <div v-else-if="status === 'loading'" class="report-page__state">불러오는 중...</div>

    <div v-else-if="status === 'generating'" class="report-page__state">
      <p>AI가 리포트를 작성하고 있어요...</p>
      <p class="report-page__state-sub">잠시 후 자동으로 표시돼요.</p>
    </div>

    <div v-else-if="status === 'error'" class="report-page__state">
      <p>{{ errorMessage }}</p>
      <button class="report-page__retry-btn" @click="loadOnce">다시 시도</button>
    </div>

    <template v-else-if="report">
      <!-- 헤더 -->
      <header class="report-page__header">
        <div>
          <p class="report-page__sub-title">웰니스 살롱 리포트</p>
          <h1 class="report-page__title">{{ report.summaryText || '나의 회복 리포트' }}</h1>
          <p v-if="computed_?.tripTitle" class="report-page__period">
            {{ computed_.tripTitle }}<span v-if="computed_.regionName"> · {{ computed_.regionName }}</span>
          </p>
        </div>
      </header>

      <main class="report-page__content">
        <!-- 원형 게이지: 서버가 계산한 코스/여행 4축 전후 변화 -->
        <section v-if="axisEntries.length" class="report-page__section">
          <h2 class="report-page__section-title">여행 전 대비 변화</h2>
          <div class="report-page__gauges">
            <div v-for="axis in axisEntries" :key="axis.key" class="report-page__gauge-item">
              <div class="report-page__gauge-wrapper">
                <svg class="report-page__gauge-svg" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#e8f0ea" stroke-width="8" />
                  <circle
                    cx="50" cy="50" r="40" fill="none" :stroke="axis.color" stroke-width="8"
                    stroke-linecap="round" :stroke-dasharray="dashArray(axis.delta.before)"
                    transform="rotate(-90 50 50)" opacity="0.3"
                  />
                  <circle
                    cx="50" cy="50" r="40" fill="none" :stroke="axis.color" stroke-width="8"
                    stroke-linecap="round" :stroke-dasharray="dashArray(axis.delta.after)"
                    transform="rotate(-90 50 50)"
                  />
                </svg>
                <div class="report-page__gauge-center">
                  <span class="report-page__gauge-icon">{{ axis.icon }}</span>
                  <span class="report-page__gauge-value">{{ axis.delta.after }}</span>
                </div>
              </div>
              <p class="report-page__gauge-label">{{ axis.label }}</p>
              <p class="report-page__gauge-diff">{{ axis.delta.delta >= 0 ? '+' : '' }}{{ axis.delta.delta }}</p>
            </div>
          </div>
        </section>

        <!-- 코스별 변화 -->
        <section v-if="computed_?.courses?.length" class="report-page__section">
          <h2 class="report-page__section-title">코스별 변화</h2>
          <ul class="report-page__course-list">
            <li v-for="course in computed_.courses" :key="course.itineraryItemId" class="report-page__course-item">
              <button
                class="report-page__course-header"
                @click="toggleCourse(course.itineraryItemId)"
                :aria-expanded="expandedCourse === course.itineraryItemId"
              >
                <div class="report-page__course-info">
                  <span class="report-page__course-name">{{ course.title }}</span>
                  <span class="report-page__course-duration">Day {{ course.dayNo }}</span>
                </div>
                <div class="report-page__course-right">
                  <span v-if="course.comparisonStatus !== 'COMPLETE'" class="report-page__course-effect">기록 부족</span>
                  <span class="report-page__course-toggle">{{ expandedCourse === course.itineraryItemId ? '−' : '+' }}</span>
                </div>
              </button>

              <div v-if="expandedCourse === course.itineraryItemId" class="report-page__course-detail">
                <div v-for="[key, meta] in Object.entries(AXIS_LABEL)" :key="key" class="report-page__course-axis-row">
                  <span class="report-page__course-axis-label">{{ meta.icon }} {{ meta.label }}</span>
                  <span v-if="course.delta[key]?.before != null" class="report-page__course-axis-value">
                    {{ course.delta[key].before }} → {{ course.delta[key].after }}
                    ({{ course.delta[key].delta >= 0 ? '+' : '' }}{{ course.delta[key].delta }})
                  </span>
                  <span v-else class="report-page__course-axis-value report-page__course-axis-value--empty">기록 없음</span>
                </div>
              </div>
            </li>
          </ul>
        </section>

        <!-- AI 리포트 서사 -->
        <section v-if="narrative" class="report-page__section">
          <h2 class="report-page__section-title">힐링 리플렉션</h2>
          <div class="report-page__reflection-card">
            <p v-if="narrative.bestMoment" class="report-page__reflection-comment">
              <strong>가장 좋았던 순간</strong><br />{{ narrative.bestMoment }}
            </p>
            <p v-if="narrative.typeInsight" class="report-page__reflection-comment">
              <strong>나의 회복 스타일</strong><br />{{ narrative.typeInsight }}
            </p>
            <p v-if="report.storyText" class="report-page__reflection-comment">
              <strong>이번 여행 이야기</strong><br />{{ report.storyText }}
            </p>
          </div>
        </section>

        <!-- 다음 제안 -->
        <section v-if="report.recommendedActivity" class="report-page__section">
          <h2 class="report-page__section-title">다음을 위한 제안</h2>
          <div class="report-page__next-card">
            <p class="report-page__next-name">{{ report.recommendedActivity }}</p>
            <button class="report-page__next-btn" @click="router.push({ name: 'explore' })">둘러보기</button>
          </div>
        </section>

        <!-- 익명 공유 -->
        <section class="report-page__section">
          <h2 class="report-page__section-title">회복 기록 공유</h2>

          <div v-if="myShareId" class="report-page__share-card">
            <p class="report-page__share-desc">이 여행의 회복 기록이 익명으로 피드에 공유되고 있어요.</p>
            <button class="report-page__share-cancel-btn" :disabled="sharing" @click="cancelShare">
              {{ sharing ? '취소하는 중...' : '공유 취소' }}
            </button>
          </div>

          <div v-else-if="showShareForm" class="report-page__share-card">
            <p class="report-page__share-desc">
              실명·사진·정확한 날짜는 절대 공개되지 않아요. 유형·4축 변화량·후기만 익명으로 공유됩니다.
            </p>
            <textarea
              v-model="reviewText"
              class="report-page__share-textarea"
              rows="3"
              maxlength="500"
              placeholder="다른 사람에게 남기고 싶은 짧은 후기(선택)"
            ></textarea>
            <div class="report-page__share-actions">
              <button class="report-page__share-cancel-btn" :disabled="sharing" @click="showShareForm = false">
                그만두기
              </button>
              <button class="report-page__share-confirm-btn" :disabled="sharing" @click="submitShare">
                {{ sharing ? '공유하는 중...' : '이대로 공유하기' }}
              </button>
            </div>
          </div>

          <button v-else class="report-page__share-btn" @click="showShareForm = true">
            🌿 이 회복 기록 공유하기
          </button>

          <p v-if="shareError" class="report-page__share-error">{{ shareError }}</p>
        </section>
      </main>
    </template>
  </div>
</template>

<style scoped>
.report-page {
  min-height: 100vh;
  padding-top: var(--header-height);
  padding-bottom: calc(var(--nav-height) + var(--spacing-lg));
}

.report-page__state {
  padding: var(--spacing-2xl) var(--page-padding);
  text-align: center;
  color: var(--color-text-secondary);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  align-items: center;
}

.report-page__state-sub {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.report-page__retry-btn {
  margin-top: var(--spacing-sm);
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 10px 20px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

/* 헤더 */
.report-page__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: var(--spacing-lg) var(--page-padding) var(--spacing-md);
  background: linear-gradient(135deg, var(--color-primary-subtle) 0%, #f0f9f2 100%);
  border-bottom: 1px solid var(--color-border-light);
}

.report-page__sub-title {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 6px;
}

.report-page__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.report-page__period {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* 콘텐츠 */
.report-page__content {
  padding: 0 var(--page-padding);
}

.report-page__section {
  padding: var(--spacing-lg) 0;
  border-bottom: 1px solid var(--color-border-light);
}

.report-page__section:last-child {
  border-bottom: none;
}

.report-page__section-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-lg);
}

/* 원형 게이지 */
.report-page__gauges {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--spacing-sm);
}

.report-page__gauge-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.report-page__gauge-wrapper {
  position: relative;
  width: 72px;
  height: 72px;
}

.report-page__gauge-svg {
  width: 100%;
  height: 100%;
}

.report-page__gauge-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.report-page__gauge-icon {
  font-size: 14px;
  line-height: 1;
}

.report-page__gauge-value {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  line-height: 1;
}

.report-page__gauge-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
}

.report-page__gauge-diff {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
}

/* 코스 목록 */
.report-page__course-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.report-page__course-item {
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.report-page__course-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md);
  text-align: left;
  gap: var(--spacing-sm);
  transition: background-color 0.2s;
}

.report-page__course-header:hover {
  background-color: var(--color-surface-alt);
}

.report-page__course-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.report-page__course-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.report-page__course-duration {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.report-page__course-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  flex-shrink: 0;
}

.report-page__course-effect {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-full);
  padding: 3px 8px;
}

.report-page__course-toggle {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: var(--color-surface-alt);
  color: var(--color-text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-base);
  flex-shrink: 0;
}

.report-page__course-detail {
  padding: var(--spacing-md);
  background-color: var(--color-surface-alt);
  border-top: 1px solid var(--color-border-light);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.report-page__course-axis-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--font-size-sm);
}

.report-page__course-axis-label {
  color: var(--color-text-secondary);
}

.report-page__course-axis-value {
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
}

.report-page__course-axis-value--empty {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
}

/* 리플렉션 */
.report-page__reflection-card {
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  border: 1px solid var(--color-border-light);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.report-page__reflection-comment {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.report-page__reflection-comment strong {
  color: var(--color-text-primary);
}

/* 다음 제안 */
.report-page__next-card {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  justify-content: space-between;
  border: 1.5px solid var(--color-primary-subtle);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md) var(--spacing-lg);
  background-color: #f7fbf8;
}

.report-page__next-name {
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  line-height: 1.6;
  flex: 1;
}

.report-page__next-btn {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 8px 16px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
  transition: background-color 0.2s;
}

.report-page__next-btn:hover {
  background-color: var(--color-primary-dark);
}

/* 익명 공유 */
.report-page__share-btn {
  width: 100%;
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  transition: opacity 0.2s;
}

.report-page__share-btn:hover {
  opacity: 0.85;
}

.report-page__share-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  background-color: var(--color-surface-alt);
}

.report-page__share-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.report-page__share-textarea {
  resize: vertical;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--spacing-sm);
  font-size: var(--font-size-sm);
  background-color: var(--color-surface);
}

.report-page__share-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.report-page__share-confirm-btn,
.report-page__share-cancel-btn {
  flex: 1;
  border-radius: var(--radius-full);
  padding: 10px 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  transition: opacity 0.2s;
}

.report-page__share-confirm-btn {
  background-color: var(--color-primary);
  color: #fff;
}

.report-page__share-cancel-btn {
  background-color: var(--color-surface);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
}

.report-page__share-confirm-btn:disabled,
.report-page__share-cancel-btn:disabled {
  opacity: 0.6;
}

.report-page__share-error {
  font-size: var(--font-size-xs);
  color: var(--color-error);
}
</style>
