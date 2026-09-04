<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getMyProfile } from '@/api/users.js'
import { getCurrentWellnessType } from '@/api/wellness.js'
import { getMyTrips, updateTripStatus, deleteTrip } from '@/api/trips.js'
import { getMySetlogs } from '@/api/records.js'
import { getMyBookmarks } from '@/api/bookmarks.js'
import { ApiError } from '@/api/http.js'
import { getPhotoLocal, getPhotoCutCount } from '@/utils/localPhotoStore.js'

const router = useRouter()
const route = useRoute()
const activeTab = ref(route.query.tab === 'setlogs' ? 'setlogs' : 'trips')

const tabs = [
  { key: 'trips', label: '여행기록' },
  { key: 'setlogs', label: '내 일정 후기' },
  { key: 'schedule', label: '내 일정' },
]

const WELLNESS_TYPE_LABEL = {
  FOREST: { emoji: '🌲', name: '숲에 머무는 사람' },
  WATER: { emoji: '💧', name: '물가에서 쉬는 사람' },
  INNER: { emoji: '🧘', name: '내면에 집중하는 사람' },
  ACTIVITY: { emoji: '⚡', name: '움직이며 회복하는 사람' },
}

const profile = ref(null)
const wellnessType = ref(null)
const completedTrips = ref([])
const upcomingTrips = ref([])
const setlogs = ref([])
const bookmarkCount = ref(0)
const loading = ref(true)
const errorMessage = ref('')
const deletingTripId = ref(null)

const typeInfo = computed(() => WELLNESS_TYPE_LABEL[wellnessType.value?.wellnessType] || { emoji: '🌿', name: '웰니스 유형 검사 전' })

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const [profileRes, allTrips, setlogsRes, bookmarksRes] = await Promise.all([
      getMyProfile(),
      getMyTrips(),
      getMySetlogs(),
      getMyBookmarks(),
    ])
    profile.value = profileRes
    completedTrips.value = allTrips.filter((t) => t.status === 'COMPLETED')
    upcomingTrips.value = allTrips.filter((t) => t.status === 'DRAFT' || t.status === 'PLANNED' || t.status === 'ONGOING')
    setlogs.value = setlogsRes
    bookmarkCount.value = bookmarksRes.length
    wellnessType.value = await getCurrentWellnessType().catch(() => null)
  } catch (error) {
    errorMessage.value = '내 정보를 불러오지 못했어요.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

function goToReport(tripId) {
  router.push({ name: 'report', params: { reportId: tripId } })
}

function goToPhotoBooth(tripId) {
  router.push({ name: 'photo-booth', params: { tripId } })
}

// S3에 올라간 사진(photoUrl)을 우선 쓰고, 과거 방식(photoLocalKey)으로 저장된 옛 기록만
// 이 기기의 로컬 저장소로 폴백한다 (SetlogDetailPage.vue와 동일한 규칙).
function setlogPhoto(setlog) {
  return setlog.photoUrl || getPhotoLocal(setlog.photoLocalKey)
}

function setlogCutCount(setlog) {
  return getPhotoCutCount(setlog.photoLocalKey)
}

// 여행 하나당 인생네컷(셋로그)은 1건으로 다룬다 — 이미 만들었으면 "만들기" 대신 "보러가기"로 바꾼다.
const setlogByTrip = computed(() => {
  const map = new Map()
  for (const setlog of setlogs.value) {
    if (setlog.tripId && !map.has(setlog.tripId)) map.set(setlog.tripId, setlog)
  }
  return map
})

function hasSetlog(tripId) {
  return setlogByTrip.value.has(tripId)
}

function goToTripPhoto(tripId) {
  const setlog = setlogByTrip.value.get(tripId)
  if (setlog) {
    router.push({ name: 'setlog-detail', params: { setlogId: setlog.setlogId } })
  } else {
    goToPhotoBooth(tripId)
  }
}

function goToNewTrip() {
  router.push({ name: 'trip-plan' })
}

function editTrip(tripId) {
  router.push({ name: 'trip-plan', query: { tripId } })
}

async function startTrip(tripId) {
  try {
    await updateTripStatus(tripId, 'ONGOING')
    await load()
  } catch (error) {
    errorMessage.value = '여행을 시작하지 못했어요.'
  }
}

async function removeTrip(tripId) {
  if (deletingTripId.value) return
  if (!window.confirm('이 일정을 삭제할까요? 삭제한 일정은 되돌릴 수 없어요.')) return

  deletingTripId.value = tripId
  errorMessage.value = ''
  try {
    await deleteTrip(tripId)
    upcomingTrips.value = upcomingTrips.value.filter((t) => t.tripId !== tripId)
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '일정을 삭제하지 못했어요.'
  } finally {
    deletingTripId.value = null
  }
}

function periodLabel(trip) {
  if (!trip.startDate || !trip.endDate) return '날짜 미정'
  return `${trip.startDate} ~ ${trip.endDate}`
}
</script>

<template>
  <div class="my-page">
    <div v-if="loading" class="my-page__state">불러오는 중...</div>

    <template v-else>
      <!-- 프로필 영역 -->
      <section class="my-page__profile">
        <div class="my-page__avatar">
          <span class="my-page__avatar-emoji">{{ typeInfo.emoji }}</span>
        </div>
        <div class="my-page__profile-info">
          <h1 class="my-page__name">{{ profile?.nickname }}</h1>
          <button
            class="my-page__type-badge"
            @click="router.push(wellnessType ? { name: 'ai-recommendation' } : { name: 'wellness-test-intro' })"
          >
            <span class="my-page__type-icon">🌿</span>
            {{ typeInfo.name }}
          </button>
        </div>
      </section>

      <!-- 통계 3개 -->
      <div class="my-page__stats">
        <div class="my-page__stat-item">
          <span class="my-page__stat-value">{{ completedTrips.length }}</span>
          <span class="my-page__stat-label">여행</span>
        </div>
        <div class="my-page__stat-divider"></div>
        <div class="my-page__stat-item">
          <span class="my-page__stat-value">{{ setlogs.length }}</span>
          <span class="my-page__stat-label">일정 후기</span>
        </div>
        <div class="my-page__stat-divider"></div>
        <div class="my-page__stat-item">
          <span class="my-page__stat-value">{{ bookmarkCount }}</span>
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

      <p v-if="errorMessage" class="my-page__error">{{ errorMessage }}</p>

      <!-- 탭 콘텐츠 -->
      <main class="my-page__tab-content">
        <!-- 여행기록 -->
        <div v-if="activeTab === 'trips'" class="my-page__trips">
          <article
            v-for="trip in completedTrips"
            :key="trip.tripId"
            class="my-page__trip-card my-page__trip-card--clickable"
            @click="goToReport(trip.tripId)"
          >
            <div class="my-page__trip-thumb">
              <span class="my-page__trip-emoji">🌿</span>
            </div>
            <div class="my-page__trip-body">
              <div class="my-page__trip-top">
                <h2 class="my-page__trip-title">{{ trip.tripTitle }}</h2>
                <span class="my-page__completed-badge">완료</span>
              </div>
              <p class="my-page__trip-location">📍 {{ trip.regionName || '지역 미정' }}</p>
              <p class="my-page__trip-period">{{ periodLabel(trip) }}</p>
              <button class="my-page__photo-booth-btn" @click.stop="goToTripPhoto(trip.tripId)">
                {{ hasSetlog(trip.tripId) ? '🎞 인생네컷 보러가기' : '📸 인생네컷 만들기' }}
              </button>
            </div>
          </article>
          <p v-if="!completedTrips.length" class="my-page__empty">아직 완료된 여행이 없어요.</p>
        </div>

        <!-- 내 일정 후기 -->
        <div v-else-if="activeTab === 'setlogs'" class="my-page__setlogs">
          <article
            v-for="setlog in setlogs"
            :key="setlog.setlogId"
            class="my-page__setlog-card my-page__setlog-card--clickable"
            @click="router.push({ name: 'setlog-detail', params: { setlogId: setlog.setlogId } })"
          >
            <div class="my-page__setlog-thumb">
              <img
                v-if="setlogPhoto(setlog)"
                :src="setlogPhoto(setlog)"
                alt="인생네컷"
                class="my-page__setlog-thumb-img"
              />
              <span v-else class="my-page__setlog-thumb-placeholder">🎞</span>
              <span v-if="setlogCutCount(setlog)" class="my-page__setlog-cut-badge">
                {{ setlogCutCount(setlog) }} CUT
              </span>
            </div>
            <div class="my-page__setlog-body">
              <div class="my-page__setlog-header">
                <span v-if="setlog.mainEmotion" class="my-page__setlog-tag">{{ setlog.mainEmotion }}</span>
                <span class="my-page__setlog-date">{{ setlog.logDate }}</span>
              </div>
              <h3 class="my-page__setlog-title">{{ setlog.title }}</h3>
              <p v-if="setlog.locationName" class="my-page__setlog-location">• {{ setlog.locationName }}</p>
            </div>
          </article>
          <p v-if="!setlogs.length" class="my-page__empty">아직 기록된 일정 후기가 없어요.</p>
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
            <span class="my-page__schedule-count-badge">{{ upcomingTrips.length }}</span>
          </div>

          <!-- 일정 카드 목록 -->
          <div class="my-page__schedule-list">
            <article v-for="trip in upcomingTrips" :key="trip.tripId" class="my-page__schedule-card">
              <div class="my-page__schedule-image">
                <span class="my-page__schedule-type-badge">{{ trip.status }}</span>
                <button
                  class="my-page__schedule-delete"
                  :disabled="deletingTripId === trip.tripId"
                  aria-label="일정 삭제"
                  @click="removeTrip(trip.tripId)"
                >
                  🗑
                </button>
              </div>

              <div class="my-page__schedule-body">
                <h3 class="my-page__schedule-title">{{ trip.tripTitle }}</h3>
                <p class="my-page__schedule-location">📍 {{ trip.regionName || '장소 미정' }} · {{ periodLabel(trip) }}</p>

                <div class="my-page__schedule-actions">
                  <button class="my-page__schedule-btn-outline" @click="editTrip(trip.tripId)">일정 수정</button>
                  <button
                    v-if="trip.status === 'PLANNED'"
                    class="my-page__schedule-btn-primary"
                    @click="startTrip(trip.tripId)"
                  >
                    여행 시작하기
                  </button>
                  <button v-else class="my-page__schedule-btn-primary" @click="editTrip(trip.tripId)">
                    일정 계속하기
                  </button>
                </div>
              </div>
            </article>
          </div>
          <p v-if="!upcomingTrips.length" class="my-page__empty">예정된 일정이 없어요.</p>
        </div>
      </main>
    </template>
  </div>
</template>

<style scoped>
.my-page {
  min-height: 100vh;
  padding-top: var(--header-height);
  padding-bottom: calc(var(--nav-height) + var(--spacing-lg));
}

.my-page__state {
  padding: var(--spacing-xl) var(--page-padding);
  text-align: center;
  color: var(--color-text-secondary);
}

.my-page__error {
  font-size: var(--font-size-sm);
  color: var(--color-error);
  padding: var(--spacing-sm) var(--page-padding) 0;
}

.my-page__empty {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-align: center;
  padding: var(--spacing-xl) 0;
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

.my-page__photo-booth-btn {
  margin-top: var(--spacing-xs);
  align-self: flex-start;
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 5px 12px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  transition: opacity 0.2s;
}

.my-page__photo-booth-btn:hover {
  opacity: 0.8;
}

/* 일정 후기 */
.my-page__setlogs {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.my-page__setlog-card {
  display: flex;
  gap: var(--spacing-md);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md);
  background-color: var(--color-surface);
}

.my-page__setlog-card--clickable {
  cursor: pointer;
  transition: box-shadow 0.2s;
}

.my-page__setlog-card--clickable:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.07);
}

.my-page__setlog-thumb {
  position: relative;
  flex-shrink: 0;
  width: 64px;
  height: 88px;
  border-radius: var(--radius-md);
  background-color: #1c1c1c;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.my-page__setlog-thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.my-page__setlog-thumb-placeholder {
  font-size: 22px;
  opacity: 0.6;
}

.my-page__setlog-cut-badge {
  position: absolute;
  left: 4px;
  bottom: 4px;
  background-color: rgba(0, 0, 0, 0.65);
  color: #fff;
  border-radius: 3px;
  padding: 1px 5px;
  font-size: 9px;
  font-weight: var(--font-weight-bold);
  letter-spacing: 0.02em;
}

.my-page__setlog-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.my-page__setlog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.my-page__setlog-tag {
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 3px 10px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.my-page__setlog-date {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.my-page__setlog-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.my-page__setlog-location {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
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
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md);
  background-color: var(--color-primary-subtle);
}

.my-page__schedule-type-badge {
  background-color: rgba(255, 255, 255, 0.92);
  border-radius: var(--radius-full);
  padding: 5px 12px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.my-page__schedule-delete {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  background-color: rgba(255, 255, 255, 0.92);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.my-page__schedule-delete:hover:not(:disabled) {
  background-color: #fee2e2;
  color: var(--color-error);
}

.my-page__schedule-delete:disabled {
  opacity: 0.5;
  cursor: default;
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

/* 버튼 영역 */
.my-page__schedule-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.my-page__schedule-btn-outline {
  flex: 1;
  padding: 11px 0;
  border: 1.5px solid var(--color-primary);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  background-color: var(--color-primary-subtle);
  transition: border-color 0.2s, color 0.2s, background-color 0.2s;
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
