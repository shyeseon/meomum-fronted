<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { reportData } from './data.js'

const router = useRouter()
const route = useRoute()

const expandedCourse = ref(null)
const CIRCUMFERENCE = 2 * Math.PI * 40

function dashArray(score) {
  return `${(score / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`
}

function toggleCourse(id) {
  expandedCourse.value = expandedCourse.value === id ? null : id
}

function goToNextProgram() {
  router.push({ name: 'program-detail', params: { programId: reportData.nextRecommendation.programId } })
}
</script>

<template>
  <div class="report-page">
    <!-- 헤더 -->
    <header class="report-page__header">
      <div>
        <p class="report-page__sub-title">웰니스 살롱 리포트</p>
        <h1 class="report-page__title">{{ reportData.tripTitle }}</h1>
        <p class="report-page__period">{{ reportData.tripPeriod }} · {{ reportData.location }}</p>
      </div>
      <button class="report-page__share" aria-label="공유">↑</button>
    </header>

    <!-- 요약 카드 (before/after) -->
    <section class="report-page__summary-card">
      <div class="report-page__summary-inner">
        <div class="report-page__summary-side">
          <p class="report-page__summary-label">여행 전</p>
          <p class="report-page__summary-value report-page__summary-value--before">{{ reportData.summary.before }}</p>
        </div>
        <div class="report-page__summary-arrow">
          <span class="report-page__diff-badge">+{{ reportData.summary.diff }}</span>
          <span class="report-page__arrow-icon">→</span>
        </div>
        <div class="report-page__summary-side">
          <p class="report-page__summary-label">여행 후</p>
          <p class="report-page__summary-value report-page__summary-value--after">{{ reportData.summary.after }}</p>
        </div>
      </div>
      <p class="report-page__summary-desc">{{ reportData.summary.label }} 변화</p>
    </section>

    <main class="report-page__content">
      <!-- 원형 게이지 4개 -->
      <section class="report-page__section">
        <h2 class="report-page__section-title">영역별 변화</h2>
        <div class="report-page__gauges">
          <div
            v-for="score in reportData.scores"
            :key="score.id"
            class="report-page__gauge-item"
          >
            <div class="report-page__gauge-wrapper">
              <!-- 배경 (before) -->
              <svg class="report-page__gauge-svg" viewBox="0 0 100 100">
                <circle
                  cx="50" cy="50" r="40"
                  fill="none"
                  stroke="#e8f0ea"
                  stroke-width="8"
                />
                <circle
                  cx="50" cy="50" r="40"
                  fill="none"
                  :stroke="score.color"
                  stroke-width="8"
                  stroke-linecap="round"
                  :stroke-dasharray="dashArray(score.before)"
                  stroke-dashoffset="62.8"
                  opacity="0.3"
                  transform="rotate(-90 50 50)"
                />
                <circle
                  cx="50" cy="50" r="40"
                  fill="none"
                  :stroke="score.color"
                  stroke-width="8"
                  stroke-linecap="round"
                  :stroke-dasharray="dashArray(score.after)"
                  stroke-dashoffset="62.8"
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <div class="report-page__gauge-center">
                <span class="report-page__gauge-icon">{{ score.icon }}</span>
                <span class="report-page__gauge-value">{{ score.after }}</span>
              </div>
            </div>
            <p class="report-page__gauge-label">{{ score.label }}</p>
            <p class="report-page__gauge-diff">
              +{{ score.after - score.before }}
            </p>
          </div>
        </div>
      </section>

      <!-- 코스 분석 아코디언 -->
      <section class="report-page__section">
        <h2 class="report-page__section-title">코스별 효과 분석</h2>
        <ul class="report-page__course-list">
          <li
            v-for="course in reportData.courseAnalysis"
            :key="course.id"
            class="report-page__course-item"
          >
            <button
              class="report-page__course-header"
              @click="toggleCourse(course.id)"
              :aria-expanded="expandedCourse === course.id"
            >
              <div class="report-page__course-info">
                <span class="report-page__course-name">{{ course.courseName }}</span>
                <span class="report-page__course-duration">{{ course.duration }}</span>
              </div>
              <div class="report-page__course-right">
                <span class="report-page__course-effect">{{ course.effect }}</span>
                <span class="report-page__course-toggle">{{ expandedCourse === course.id ? '−' : '+' }}</span>
              </div>
            </button>

            <div v-if="expandedCourse === course.id" class="report-page__course-detail">
              <div class="report-page__course-rating">
                <span class="report-page__star">★</span>
                <span class="report-page__rating-value">{{ course.rating }}</span>
              </div>
              <p class="report-page__course-highlight">{{ course.highlight }}</p>
              <div class="report-page__course-tags">
                <span
                  v-for="tag in course.tags"
                  :key="tag"
                  class="tag"
                >{{ tag }}</span>
              </div>
            </div>
          </li>
        </ul>
      </section>

      <!-- 리플렉션 요약 -->
      <section class="report-page__section">
        <h2 class="report-page__section-title">힐링 리플렉션 요약</h2>
        <div class="report-page__reflection-card">
          <div class="report-page__reflection-score">
            <span class="report-page__reflection-num">{{ reportData.reflectionSummary.averageScore }}</span>
            <span class="report-page__reflection-max">/ 7.0</span>
          </div>
          <p class="report-page__reflection-comment">{{ reportData.reflectionSummary.comment }}</p>
          <div class="report-page__reflection-keywords">
            <span
              v-for="kw in reportData.reflectionSummary.keywords"
              :key="kw"
              class="report-page__keyword"
            >#{{ kw }}</span>
          </div>
        </div>
      </section>

      <!-- 다음 여행 추천 -->
      <section class="report-page__section">
        <h2 class="report-page__section-title">다음 여행 추천</h2>
        <div class="report-page__next-card">
          <div class="report-page__next-emoji">{{ reportData.nextRecommendation.emoji }}</div>
          <div class="report-page__next-info">
            <div class="report-page__next-match">
              <span class="report-page__match-badge">{{ reportData.nextRecommendation.matchPercent }}% 매칭</span>
            </div>
            <p class="report-page__next-name">{{ reportData.nextRecommendation.programName }}</p>
            <p class="report-page__next-location">📍 {{ reportData.nextRecommendation.location }}</p>
          </div>
          <button class="report-page__next-btn" @click="goToNextProgram">
            보기
          </button>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.report-page {
  min-height: 100vh;
  padding-bottom: calc(var(--nav-height) + var(--spacing-lg));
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

.report-page__share {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1.5px solid var(--color-border);
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 4px;
}

/* 요약 카드 */
.report-page__summary-card {
  background-color: var(--color-primary);
  color: #fff;
  padding: var(--spacing-lg) var(--page-padding);
  text-align: center;
}

.report-page__summary-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-xl);
  margin-bottom: var(--spacing-sm);
}

.report-page__summary-side {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.report-page__summary-label {
  font-size: var(--font-size-xs);
  opacity: 0.75;
}

.report-page__summary-value {
  font-size: 40px;
  font-weight: var(--font-weight-bold);
  line-height: 1;
}

.report-page__summary-value--before {
  opacity: 0.55;
}

.report-page__summary-value--after {
  opacity: 1;
}

.report-page__summary-arrow {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.report-page__diff-badge {
  background-color: rgba(255,255,255,0.25);
  border-radius: var(--radius-full);
  padding: 3px 10px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.report-page__arrow-icon {
  font-size: 20px;
  opacity: 0.7;
}

.report-page__summary-desc {
  font-size: var(--font-size-xs);
  opacity: 0.7;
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

/* 코스 분석 아코디언 */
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
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
  background-color: var(--color-primary-subtle);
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
}

.report-page__course-rating {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: var(--spacing-sm);
}

.report-page__star {
  color: #f59e0b;
  font-size: var(--font-size-base);
}

.report-page__rating-value {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.report-page__course-highlight {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin-bottom: var(--spacing-sm);
}

.report-page__course-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
}

/* 리플렉션 요약 */
.report-page__reflection-card {
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  border: 1px solid var(--color-border-light);
}

.report-page__reflection-score {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-bottom: var(--spacing-sm);
}

.report-page__reflection-num {
  font-size: 32px;
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
}

.report-page__reflection-max {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.report-page__reflection-comment {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin-bottom: var(--spacing-md);
}

.report-page__reflection-keywords {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
}

.report-page__keyword {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-full);
  padding: 4px 10px;
  font-weight: var(--font-weight-medium);
}

/* 다음 여행 추천 */
.report-page__next-card {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  border: 1.5px solid var(--color-primary-subtle);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md);
  background-color: #f7fbf8;
}

.report-page__next-emoji {
  width: 56px;
  height: 56px;
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  flex-shrink: 0;
}

.report-page__next-info {
  flex: 1;
  min-width: 0;
}

.report-page__next-match {
  margin-bottom: 4px;
}

.report-page__match-badge {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 2px 8px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.report-page__next-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.report-page__next-location {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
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
</style>
