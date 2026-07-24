<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { userProfile, tripRecords, mySetlogs, myTrips } from './data.js'

const router = useRouter()
const activeTab = ref('trips')

const tabs = [
  { key: 'trips', label: '여행기록' },
  { key: 'setlogs', label: '내 셋로그' },
  { key: 'schedule', label: '내 일정' },
]

function tagClass(tagType) {
  return tagType === 'before' ? 'my-page__setlog-tag--before' : 'my-page__setlog-tag--after'
}

function goToReport(reportId) {
  if (reportId) router.push({ name: 'report', params: { reportId } })
}

function goToNewTrip() {
  router.push({ name: 'trip-plan' })
}
</script>

<template>
  <div class="my-page">
    <!-- 프로필 영역 -->
    <section class="my-page__profile">
      <div class="my-page__avatar">
        <span class="my-page__avatar-emoji">{{ userProfile.typeEmoji }}</span>
      </div>
      <div class="my-page__profile-info">
        <h1 class="my-page__name">{{ userProfile.name }}</h1>
        <p class="my-page__type-badge">
          <span class="my-page__type-icon">🌿</span>
          {{ userProfile.typeName }}
        </p>
        <p class="my-page__since">셋로그 {{ userProfile.since }}부터</p>
      </div>
    </section>

    <!-- 통계 3개 -->
    <div class="my-page__stats">
      <div class="my-page__stat-item">
        <span class="my-page__stat-value">{{ userProfile.stats.trips }}</span>
        <span class="my-page__stat-label">여행</span>
      </div>
      <div class="my-page__stat-divider"></div>
      <div class="my-page__stat-item">
        <span class="my-page__stat-value">{{ userProfile.stats.setlogs }}</span>
        <span class="my-page__stat-label">셋로그</span>
      </div>
      <div class="my-page__stat-divider"></div>
      <div class="my-page__stat-item">
        <span class="my-page__stat-value">{{ userProfile.stats.saved }}</span>
        <span class="my-page__stat-label">저장</span>
      </div>
    </div>

    <!-- 탭 -->
    <div class="my-page__tabs" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        class="my-page__tab"
        :class="{ 'my-page__tab--active': activeTab === tab.key }"
        role="tab"
        :aria-selected="activeTab === tab.key"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- 탭 콘텐츠 -->
    <main class="my-page__tab-content">
      <!-- 여행기록 -->
      <div v-if="activeTab === 'trips'" class="my-page__trips">
        <article
          v-for="trip in tripRecords"
          :key="trip.tripId"
          class="my-page__trip-card"
          @click="goToReport(trip.reportId)"
          :class="{ 'my-page__trip-card--clickable': trip.isCompleted }"
        >
          <div class="my-page__trip-thumb">
            <span class="my-page__trip-emoji">{{ trip.thumbnail }}</span>
          </div>
          <div class="my-page__trip-body">
            <div class="my-page__trip-top">
              <h2 class="my-page__trip-title">{{ trip.title }}</h2>
              <span v-if="trip.dDay !== null" class="my-page__dday-badge">D-{{ trip.dDay }}</span>
              <span v-else-if="trip.isCompleted" class="my-page__completed-badge">완료</span>
            </div>
            <p class="my-page__trip-location">📍 {{ trip.location }}</p>
            <p class="my-page__trip-period">{{ trip.period }} · {{ trip.duration }}</p>
            <div class="my-page__trip-tags">
              <span v-for="tag in trip.tags" :key="tag" class="tag">#{{ tag }}</span>
            </div>
            <div v-if="trip.isCompleted && trip.diff" class="my-page__trip-score">
              <span class="my-page__score-before">{{ trip.beforeScore }}</span>
              <span class="my-page__score-arrow">→</span>
              <span class="my-page__score-after">{{ trip.afterScore }}</span>
              <span class="my-page__score-diff">+{{ trip.diff }}</span>
            </div>
          </div>
        </article>
      </div>

      <!-- 내 셋로그 -->
      <div v-else-if="activeTab === 'setlogs'" class="my-page__setlogs">
        <article
          v-for="setlog in mySetlogs"
          :key="setlog.setlogId"
          class="my-page__setlog-card"
        >
          <div class="my-page__setlog-header">
            <span class="my-page__setlog-tag" :class="tagClass(setlog.tagType)">{{ setlog.tag }}</span>
            <span class="my-page__setlog-date">{{ setlog.date }}</span>
          </div>
          <h3 class="my-page__setlog-title">{{ setlog.title }}</h3>
          <p v-if="setlog.location" class="my-page__setlog-location">📍 {{ setlog.location }}</p>
          <div class="my-page__setlog-scores">
            <div v-for="(val, key) in setlog.scores" :key="key" class="my-page__setlog-score-item">
              <span class="my-page__setlog-score-label">{{ key === 'body' ? '몸' : key === 'mind' ? '마음' : '에너지' }}</span>
              <div class="my-page__setlog-score-bar">
                <div class="my-page__setlog-score-fill" :style="{ width: val + '%' }"></div>
              </div>
              <span class="my-page__setlog-score-val">{{ val }}</span>
            </div>
          </div>
          <p v-if="setlog.memo" class="my-page__setlog-memo">{{ setlog.memo }}</p>
        </article>
      </div>

      <!-- 내 일정 -->
      <div v-else class="my-page__schedule">
        <!-- 새 일정 만들기 CTA -->
        <button class="my-page__new-trip-btn" @click="goToNewTrip">
          <div class="my-page__new-trip-plus">+</div>
          <div class="my-page__new-trip-text">
            <span class="my-page__new-trip-title">새 일정 만들기</span>
            <span class="my-page__new-trip-desc">내가 직접 코스를 담아 여행을 계획해요</span>
          </div>
          <span class="my-page__new-trip-arrow">→</span>
        </button>

        <!-- 예정된 일정 헤더 -->
        <div class="my-page__schedule-header">
          <span class="my-page__schedule-header-title">예정된 일정</span>
          <span class="my-page__schedule-count-badge">{{ myTrips.length }}</span>
        </div>

        <!-- 일정 카드 목록 -->
        <div class="my-page__schedule-list">
          <article v-for="trip in myTrips" :key="trip.tripId" class="my-page__schedule-card">
            <!-- 이미지 영역 -->
            <div class="my-page__schedule-image" :style="{ backgroundColor: trip.thumbnailColor }">
              <span class="my-page__schedule-type-badge">
                {{ trip.typeEmoji }} {{ trip.typeLabel }}
              </span>
              <span v-if="trip.dDay !== null" class="my-page__schedule-dday">D-{{ trip.dDay }}</span>
              <span v-else class="my-page__schedule-dday my-page__schedule-dday--unset">날짜 미정</span>
            </div>

            <!-- 카드 바디 -->
            <div class="my-page__schedule-body">
              <h3 class="my-page__schedule-title">{{ trip.title }}</h3>
              <p class="my-page__schedule-location">📍 {{ trip.locationWithDate }}</p>

              <!-- 일정 칩 목록 -->
              <div class="my-page__schedule-chips">
                <span
                  v-for="item in trip.scheduleItems"
                  :key="item"
                  class="my-page__schedule-chip"
                >{{ item }}</span>
                <span v-if="trip.extraCount > 0" class="my-page__schedule-chip my-page__schedule-chip--more">
                  +{{ trip.extraCount }}개
                </span>
              </div>

              <!-- 버튼 영역 -->
              <div class="my-page__schedule-actions">
                <button class="my-page__schedule-btn-outline">일정 수정</button>
                <button v-if="trip.isDateSet" class="my-page__schedule-btn-primary">여행 시작하기</button>
                <button v-else class="my-page__schedule-btn-primary">날짜 정하기</button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.my-page {
  min-height: 100vh;
  padding-bottom: calc(var(--nav-height) + var(--spacing-lg));
}

/* 프로필 */
.my-page__profile {
  display: flex;
  align-items: center;
  gap: var(--spacing-lg);
  padding: var(--spacing-lg) var(--page-padding) var(--spacing-md);
  background: linear-gradient(135deg, var(--color-primary-subtle) 0%, #f0f9f2 100%);
}

.my-page__avatar {
  width: 72px;
  height: 72px;
  background-color: var(--color-primary-subtle);
  border: 3px solid var(--color-primary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.my-page__avatar-emoji {
  font-size: 32px;
}

.my-page__profile-info {
  flex: 1;
}

.my-page__name {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  margin-bottom: 6px;
}

.my-page__type-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 3px 10px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  margin-bottom: 6px;
}

.my-page__since {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

/* 통계 */
.my-page__stats {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: var(--spacing-md) var(--page-padding);
  background-color: var(--color-surface);
  border-bottom: 1px solid var(--color-border-light);
}

.my-page__stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.my-page__stat-value {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
}

.my-page__stat-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.my-page__stat-divider {
  width: 1px;
  height: 32px;
  background-color: var(--color-border-light);
}

/* 탭 */
.my-page__tabs {
  display: flex;
  border-bottom: 2px solid var(--color-border-light);
  position: sticky;
  top: var(--header-height);
  background-color: var(--color-surface);
  z-index: 5;
}

.my-page__tab {
  flex: 1;
  padding: var(--spacing-md) 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  transition: all 0.2s;
}

.my-page__tab--active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
}

/* 탭 콘텐츠 */
.my-page__tab-content {
  padding: var(--spacing-md) var(--page-padding);
}

/* 여행기록 */
.my-page__trips {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.my-page__trip-card {
  display: flex;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
}

.my-page__trip-card--clickable {
  cursor: pointer;
  transition: box-shadow 0.2s;
}

.my-page__trip-card--clickable:hover {
  box-shadow: 0 4px 16px rgba(0,0,0,0.07);
}

.my-page__trip-thumb {
  width: 56px;
  height: 56px;
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.my-page__trip-emoji {
  font-size: 26px;
}

.my-page__trip-body {
  flex: 1;
  min-width: 0;
}

.my-page__trip-top {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin-bottom: 4px;
}

.my-page__trip-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.my-page__dday-badge {
  background-color: var(--color-accent);
  color: #6b4c00;
  border-radius: var(--radius-full);
  padding: 2px 8px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  flex-shrink: 0;
}

.my-page__completed-badge {
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 2px 8px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
}

.my-page__trip-location,
.my-page__trip-period {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-bottom: 4px;
}

.my-page__trip-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-sm);
}

.my-page__trip-score {
  display: flex;
  align-items: center;
  gap: 6px;
}

.my-page__score-before {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.my-page__score-arrow {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.my-page__score-after {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
}

.my-page__score-diff {
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 2px 7px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

/* 셋로그 */
.my-page__setlogs {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.my-page__setlog-card {
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md);
  background-color: var(--color-surface);
}

.my-page__setlog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-xs);
}

.my-page__setlog-tag {
  border-radius: var(--radius-full);
  padding: 3px 10px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.my-page__setlog-tag--before {
  background-color: #e8f4fd;
  color: #1a6ba5;
}

.my-page__setlog-tag--after {
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
}

.my-page__setlog-date {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.my-page__setlog-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  margin-bottom: 4px;
}

.my-page__setlog-location {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-bottom: var(--spacing-sm);
}

.my-page__setlog-scores {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: var(--spacing-sm);
}

.my-page__setlog-score-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.my-page__setlog-score-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  width: 30px;
  flex-shrink: 0;
}

.my-page__setlog-score-bar {
  flex: 1;
  height: 6px;
  background-color: var(--color-border-light);
  border-radius: 3px;
  overflow: hidden;
}

.my-page__setlog-score-fill {
  height: 100%;
  background-color: var(--color-primary);
  border-radius: 3px;
  transition: width 0.5s ease;
}

.my-page__setlog-score-val {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  width: 24px;
  text-align: right;
  flex-shrink: 0;
}

.my-page__setlog-memo {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
  font-style: italic;
  padding-top: var(--spacing-xs);
  border-top: 1px solid var(--color-border-light);
}

/* ─── 내 일정 탭 ─── */
.my-page__schedule {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

/* 새 일정 만들기 CTA */
.my-page__new-trip-btn {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  width: 100%;
  padding: var(--spacing-lg);
  background-color: var(--color-primary);
  border-radius: var(--radius-lg);
  cursor: pointer;
  text-align: left;
  transition: opacity 0.2s;
}

.my-page__new-trip-btn:hover {
  opacity: 0.92;
}

.my-page__new-trip-plus {
  width: 40px;
  height: 40px;
  border: 2px solid rgba(255, 255, 255, 0.6);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: #fff;
  flex-shrink: 0;
}

.my-page__new-trip-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.my-page__new-trip-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: #fff;
}

.my-page__new-trip-desc {
  font-size: var(--font-size-xs);
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.4;
}

.my-page__new-trip-arrow {
  font-size: 20px;
  color: rgba(255, 255, 255, 0.8);
  flex-shrink: 0;
}

/* 예정된 일정 헤더 */
.my-page__schedule-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.my-page__schedule-header-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.my-page__schedule-count-badge {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 2px 9px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

/* 일정 카드 목록 */
.my-page__schedule-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.my-page__schedule-card {
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: var(--color-surface);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.07);
}

/* 이미지 영역 */
.my-page__schedule-image {
  position: relative;
  height: 155px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: var(--spacing-md);
}

.my-page__schedule-type-badge {
  background-color: rgba(255, 255, 255, 0.92);
  border-radius: var(--radius-full);
  padding: 5px 12px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  backdrop-filter: blur(4px);
}

.my-page__schedule-dday {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 5px 12px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

.my-page__schedule-dday--unset {
  background-color: rgba(0, 0, 0, 0.35);
}

/* 카드 바디 */
.my-page__schedule-body {
  padding: var(--spacing-md) var(--spacing-lg) var(--spacing-lg);
}

.my-page__schedule-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  margin-bottom: 5px;
  line-height: 1.3;
}

.my-page__schedule-location {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-bottom: var(--spacing-md);
}

/* 일정 칩 */
.my-page__schedule-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-md);
}

.my-page__schedule-chip {
  background-color: var(--color-bg);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-full);
  padding: 4px 12px;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.my-page__schedule-chip--more {
  background-color: var(--color-primary-subtle);
  border-color: transparent;
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
}

/* 버튼 영역 */
.my-page__schedule-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.my-page__schedule-btn-outline {
  flex: 1;
  padding: 11px 0;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  transition: border-color 0.2s, color 0.2s;
}

.my-page__schedule-btn-outline:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.my-page__schedule-btn-primary {
  flex: 1.4;
  padding: 11px 0;
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: #fff;
  background-color: var(--color-primary);
  transition: opacity 0.2s;
}

.my-page__schedule-btn-primary:hover {
  opacity: 0.88;
}
</style>
