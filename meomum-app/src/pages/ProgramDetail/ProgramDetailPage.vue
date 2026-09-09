<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getFacility } from '@/api/facilities.js'
import { getProgramsByFacility } from '@/api/programs.js'
import { createTrip, getMyTrips, addItineraryItem, getTimeline } from '@/api/trips.js'
import { getMyBookmarks, addBookmark, removeBookmark } from '@/api/bookmarks.js'
import { useAuthStore } from '@/stores/authStore.js'
import { ApiError } from '@/api/http.js'

const props = defineProps({ facilityId: { type: String, required: true } })
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// 기존 여행 상세("더보기")에서 넘어온 경우에만 채워짐 — 있으면 피커 없이 바로 이 여행에 담는다.
const contextTripId = typeof route.query.tripId === 'string' ? route.query.tripId : ''

const WELLNESS_TYPE_LABEL = {
  FOREST: '🌲 숲 치유',
  WATER: '💧 물 치유',
  INNER: '🧘 내면 치유',
  ACTIVITY: '⚡ 활동 치유',
}

const facility = ref(null)
const programs = ref([])
const loading = ref(true)
const errorMessage = ref('')

const isSaved = ref(false)
const submitting = ref(false)

// 여러 프로그램을 한 번에 골라 담을 수 있다 — programId Set.
const selectedProgramIds = ref(new Set())
const selectedCount = computed(() => selectedProgramIds.value.size)

// "어떤 일정에 담을까요?" 바텀시트
const showTripPicker = ref(false)
const trips = ref([])
const tripsLoading = ref(false)

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const [facilityRes, programsRes] = await Promise.all([
      getFacility(props.facilityId),
      getProgramsByFacility(props.facilityId),
    ])
    facility.value = facilityRes
    programs.value = programsRes

    if (authStore.isAuthenticated) {
      const bookmarks = await getMyBookmarks().catch(() => [])
      isSaved.value = bookmarks.some((b) => b.targetType === 'FACILITY' && b.targetId === props.facilityId)
    }
  } catch (error) {
    errorMessage.value = '시설 정보를 불러오지 못했어요.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

function toggleProgramSelect(programId) {
  const next = new Set(selectedProgramIds.value)
  if (next.has(programId)) next.delete(programId)
  else next.add(programId)
  selectedProgramIds.value = next
}

async function toggleSave() {
  if (!authStore.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
    return
  }
  const next = !isSaved.value
  isSaved.value = next
  try {
    if (next) {
      await addBookmark('FACILITY', props.facilityId)
    } else {
      await removeBookmark('FACILITY', props.facilityId)
    }
  } catch (error) {
    isSaved.value = !next
  }
}

// 프로그램이 없는 시설은 선택 없이 시설 자체를 바로 담는다(기존 동작 유지).
// 프로그램이 있는 시설은 선택된 게 있어야 열리고(버튼이 disabled로 막아줌),
// 프로그램이 없는 시설은 선택 없이도 "시설 자체 담기"로 바로 피커가 열린다.
async function openTripPicker() {
  if (!authStore.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
    return
  }
  if (programs.value.length && selectedCount.value === 0) return

  // 특정 여행 상세("더보기")에서 넘어온 경우 — 어떤 일정에 담을지 다시 고를 필요 없이
  // 바로 그 여행에 담고, 담은 뒤에는 그 여행 상세로 돌아간다.
  if (contextTripId) {
    await addToExistingTrip(contextTripId)
    return
  }

  showTripPicker.value = true
  tripsLoading.value = true
  try {
    const all = await getMyTrips()
    trips.value = all.filter((t) => t.status === 'DRAFT' || t.status === 'PLANNED')
  } catch (error) {
    trips.value = []
  } finally {
    tripsLoading.value = false
  }
}

function closeTripPicker() {
  showTripPicker.value = false
}

function tripSubtitle(trip) {
  if (trip.startDate) {
    const start = trip.startDate.slice(5).replace('-', '.')
    const end = trip.endDate ? trip.endDate.slice(5).replace('-', '.') : start
    return start === end ? start : `${start} – ${end}`
  }
  return '아직 비어 있어요'
}

// 선택한 프로그램이 있으면 그것들을, 없으면(프로그램 없는 시설) 시설 자체를 관광지로 담는다.
// 같은 프로그램이 그 여행에 이미 담겨 있으면 중복으로 다시 담기지 않도록 건너뛴다.
async function addSelectionToTrip(tripId) {
  const selected = programs.value.filter((p) => selectedProgramIds.value.has(p.programId))
  if (selected.length) {
    const existingTimeline = await getTimeline(tripId).catch(() => [])
    const existingProgramIds = new Set(
      existingTimeline.filter((item) => item.itemType === 'PROGRAM' && item.programId).map((item) => item.programId),
    )
    const toAdd = selected.filter((program) => !existingProgramIds.has(program.programId))
    if (!toAdd.length) {
      throw new ApiError('이미 이 일정에 담긴 프로그램이에요.')
    }
    for (const program of toAdd) {
      await addItineraryItem(tripId, {
        itemType: 'PROGRAM',
        dayNo: 1,
        titleSnapshot: program.programName,
        programId: program.programId,
        facilityId: props.facilityId,
      })
    }
  } else {
    await addItineraryItem(tripId, {
      itemType: 'TOUR_SPOT',
      dayNo: 1,
      titleSnapshot: facility.value.facilityName,
      facilityId: props.facilityId,
    })
  }
}

async function addToExistingTrip(tripId) {
  if (submitting.value) return
  submitting.value = true
  try {
    await addSelectionToTrip(tripId)
    closeTripPicker()
    goToTripAfterAdd(tripId)
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '일정에 담지 못했어요.'
  } finally {
    submitting.value = false
  }
}

async function addToNewTrip() {
  if (submitting.value) return
  submitting.value = true
  try {
    const trip = await createTrip({ tripTitle: facility.value.facilityName })
    await addSelectionToTrip(trip.tripId)
    closeTripPicker()
    goToTripAfterAdd(trip.tripId)
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '일정을 만들지 못했어요.'
  } finally {
    submitting.value = false
  }
}

// 방금 담은 시설 주변 맛집·관광지·숙소, 다른 프로그램을 이어서 추천하기 위해 facilityId를 같이 넘긴다.
function goToTripAfterAdd(tripId) {
  router.push({
    name: 'trip-plan',
    query: { tripId, justAddedFacilityId: props.facilityId, justAddedName: facility.value.facilityName },
  })
}
</script>

<template>
  <div class="detail-page">
    <!-- 뒤로가기 헤더 -->
    <header class="detail-page__back-header">
      <button class="detail-page__back-btn" @click="router.back()" aria-label="뒤로가기">←</button>
      <button class="detail-page__share-btn" aria-label="공유">공유</button>
    </header>

    <div v-if="loading" class="detail-page__state">불러오는 중...</div>
    <div v-else-if="errorMessage && !facility" class="detail-page__state">{{ errorMessage }}</div>

    <template v-else-if="facility">
      <!-- 썸네일 -->
      <div
        class="detail-page__thumbnail"
        :style="facility.firstImage ? { backgroundImage: `url(${facility.firstImage})` } : {}"
      >
        <span v-if="!facility.firstImage" class="detail-page__thumbnail-emoji">🌿</span>
      </div>

      <main class="detail-page__content">
        <!-- 뱃지 태그 -->
        <div class="detail-page__badge-tags">
          <span v-if="facility.wellnessType" class="tag">{{ WELLNESS_TYPE_LABEL[facility.wellnessType] || facility.wellnessType }}</span>
          <span v-if="facility.govCertified" class="tag">✓ 정부인증</span>
        </div>

        <h1 class="detail-page__title">{{ facility.facilityName }}</h1>
        <p class="detail-page__location">📍 {{ facility.baseAddr }}</p>

        <div class="divider"></div>

        <!-- 치유 프로그램 목록 -->
        <section class="detail-page__section">
          <div class="detail-page__section-header">
            <h2 class="detail-page__section-title">치유 프로그램</h2>
            <span v-if="programs.length" class="detail-page__section-hint">담을 프로그램을 골라주세요</span>
          </div>
          <ul v-if="programs.length" class="detail-page__program-list">
            <li
              v-for="prog in programs"
              :key="prog.programId"
              class="detail-page__program-item"
              :class="{ 'detail-page__program-item--selected': selectedProgramIds.has(prog.programId) }"
              @click="toggleProgramSelect(prog.programId)"
            >
              <div class="detail-page__program-info">
                <span class="detail-page__program-name">{{ prog.programName }}</span>
                <p class="detail-page__program-meta">
                  <span v-if="prog.durationMin">{{ prog.durationMin }}분</span>
                  <span v-if="prog.durationMin && prog.difficulty"> · </span>
                  <span v-if="prog.difficulty">{{ prog.difficulty }}</span>
                </p>
              </div>
              <span class="detail-page__program-check">
                {{ selectedProgramIds.has(prog.programId) ? '✓' : '+' }}
              </span>
            </li>
          </ul>
          <p v-else class="detail-page__desc">등록된 프로그램이 아직 없어요.</p>
        </section>
      </main>

      <!-- 하단 고정 CTA -->
      <footer class="detail-page__footer">
        <button
          class="detail-page__save-btn"
          :class="{ 'detail-page__save-btn--saved': isSaved }"
          @click="toggleSave"
          aria-label="저장"
        >
          🔖
        </button>
        <button
          class="detail-page__add-trip-btn"
          :disabled="programs.length > 0 && selectedCount === 0"
          @click="openTripPicker"
        >
          {{ selectedCount > 0 ? `일정에 담기 (${selectedCount})` : '일정에 담기' }}
        </button>
      </footer>

      <!-- "어떤 일정에 담을까요?" 바텀 시트 -->
      <Teleport to="body">
        <div v-if="showTripPicker" class="bottom-sheet-overlay" @click.self="closeTripPicker">
          <div class="bottom-sheet">
            <div class="bottom-sheet__handle"></div>
            <h3 class="bottom-sheet__title">어떤 일정에 담을까요?</h3>
            <p class="bottom-sheet__subtitle">
              {{ facility.facilityName }}<span v-if="selectedCount"> · 프로그램 {{ selectedCount }}개 선택</span>
            </p>

            <p v-if="errorMessage" class="bottom-sheet__error">{{ errorMessage }}</p>

            <div v-if="tripsLoading" class="bottom-sheet__loading">불러오는 중...</div>
            <div v-else class="bottom-sheet__trip-list">
              <button
                v-for="trip in trips"
                :key="trip.tripId"
                class="bottom-sheet__trip-item"
                :disabled="submitting"
                @click="addToExistingTrip(trip.tripId)"
              >
                <span class="bottom-sheet__trip-icon">📋</span>
                <span class="bottom-sheet__trip-info">
                  <span class="bottom-sheet__trip-title">{{ trip.tripTitle }}</span>
                  <span class="bottom-sheet__trip-sub">{{ tripSubtitle(trip) }}</span>
                </span>
                <span class="bottom-sheet__trip-arrow">›</span>
              </button>

              <button class="bottom-sheet__new-trip" :disabled="submitting" @click="addToNewTrip">
                <span class="bottom-sheet__trip-icon bottom-sheet__trip-icon--new">+</span>
                <span class="bottom-sheet__trip-info">
                  <span class="bottom-sheet__trip-title">새 일정 만들기</span>
                  <span class="bottom-sheet__trip-sub">이 프로그램으로 새 여행을 시작해요</span>
                </span>
              </button>
            </div>

            <button class="bottom-sheet__cancel" @click="closeTripPicker">취소</button>
          </div>
        </div>
      </Teleport>
    </template>
  </div>
</template>

<style scoped>
.detail-page {
  min-height: 100vh;
  padding-bottom: 80px;
}

.detail-page__state {
  padding: var(--spacing-xl) var(--page-padding);
  text-align: center;
  color: var(--color-text-secondary);
}

.detail-page__back-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md) var(--page-padding);
  position: sticky;
  top: 0;
  background-color: rgba(255,255,255,0.9);
  backdrop-filter: blur(8px);
  z-index: 10;
  border-bottom: 1px solid var(--color-border-light);
}

.detail-page__back-btn {
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
  padding: 4px 8px;
}

.detail-page__share-btn {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.detail-page__thumbnail {
  height: 220px;
  background-color: var(--color-primary-subtle);
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-page__thumbnail-emoji {
  font-size: 72px;
  opacity: 0.4;
}

.detail-page__content {
  padding: var(--spacing-lg) var(--page-padding);
}

.detail-page__badge-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-sm);
}

.detail-page__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-xs);
}

.detail-page__location {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-lg);
}

.detail-page__section {
  margin-bottom: var(--spacing-lg);
}

.detail-page__section-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: var(--spacing-sm);
}

.detail-page__section-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.detail-page__section-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.detail-page__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.7;
}

/* 프로그램 목록 */
.detail-page__program-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.detail-page__program-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
  border: 1.5px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  text-align: left;
  cursor: pointer;
  transition: all 0.2s;
}

.detail-page__program-item:hover {
  border-color: var(--color-primary);
}

.detail-page__program-item--selected {
  border-color: var(--color-primary);
  background-color: var(--color-primary-subtle);
}

.detail-page__program-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-page__program-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
}

.detail-page__program-meta {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.detail-page__program-check {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background-color: var(--color-surface-alt);
  color: var(--color-text-muted);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  transition: all 0.2s;
}

.detail-page__program-item--selected .detail-page__program-check {
  background-color: var(--color-primary);
  color: #fff;
}

/* 하단 CTA */
.detail-page__footer {
  position: fixed;
  bottom: var(--nav-height);
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--page-max-width);
  display: flex;
  gap: var(--spacing-sm);
  padding: var(--spacing-md) var(--page-padding);
  background-color: var(--color-surface);
  border-top: 1px solid var(--color-border-light);
  z-index: 50;
}

.detail-page__save-btn {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-full);
  border: 1.5px solid var(--color-border);
  font-size: 20px;
  flex-shrink: 0;
  transition: all 0.2s;
}

.detail-page__save-btn:hover,
.detail-page__save-btn--saved {
  border-color: var(--color-primary);
  background-color: var(--color-primary-subtle);
}

.detail-page__add-trip-btn {
  flex: 1;
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  height: 48px;
  transition: background-color 0.2s;
}

.detail-page__add-trip-btn:hover {
  background-color: var(--color-primary-dark);
}

.detail-page__add-trip-btn:disabled {
  opacity: 0.5;
}

/* 바텀 시트 */
.bottom-sheet-overlay {
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 200;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.bottom-sheet {
  width: 100%;
  max-width: var(--page-max-width);
  background-color: var(--color-surface);
  border-radius: 20px 20px 0 0;
  padding: 12px var(--page-padding) calc(var(--nav-height) + var(--spacing-md));
  animation: slide-up 0.25s ease;
}

@keyframes slide-up {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.bottom-sheet__handle {
  width: 40px;
  height: 4px;
  background-color: var(--color-border);
  border-radius: 2px;
  margin: 0 auto var(--spacing-lg);
}

.bottom-sheet__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  margin-bottom: 6px;
}

.bottom-sheet__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-bottom: var(--spacing-lg);
}

.bottom-sheet__error {
  font-size: var(--font-size-sm);
  color: var(--color-error);
  margin-bottom: var(--spacing-md);
}

.bottom-sheet__confirm {
  width: 100%;
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  height: 48px;
  margin-bottom: var(--spacing-sm);
  transition: background-color 0.2s;
}

.bottom-sheet__confirm:disabled {
  opacity: 0.6;
}

.bottom-sheet__cancel {
  width: 100%;
  padding: 14px;
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
  text-align: center;
}

.bottom-sheet__loading {
  text-align: center;
  padding: var(--spacing-lg) 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.bottom-sheet__trip-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  max-height: 40vh;
  overflow-y: auto;
  margin-bottom: var(--spacing-md);
}

.bottom-sheet__trip-item,
.bottom-sheet__new-trip {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  border: 1.5px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  text-align: left;
  transition: border-color 0.2s;
}

.bottom-sheet__trip-item:hover,
.bottom-sheet__new-trip:hover {
  border-color: var(--color-primary);
}

.bottom-sheet__new-trip {
  border-style: dashed;
}

.bottom-sheet__trip-icon {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  background-color: var(--color-primary-subtle);
  font-size: 16px;
}

.bottom-sheet__trip-icon--new {
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
  font-size: var(--font-size-lg);
}

.bottom-sheet__trip-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bottom-sheet__trip-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.bottom-sheet__trip-sub {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.bottom-sheet__trip-arrow {
  color: var(--color-text-muted);
  font-size: var(--font-size-lg);
}
</style>
