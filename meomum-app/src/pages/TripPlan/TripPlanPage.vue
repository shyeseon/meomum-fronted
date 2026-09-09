<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TripScheduleItem from './components/TripScheduleItem.vue'
import { getTrip, getTimeline, addItineraryItem, removeItineraryItem, updateTripStatus, createTrip } from '@/api/trips.js'
import { getNearbyPrograms } from '@/api/programs.js'
import { getNearbyPlaces } from '@/api/facilities.js'
import { ApiError } from '@/api/http.js'
import { NEARBY_PLACES_FIXTURE } from './testData/nearbyPlacesFixture.js'
import { watchGeofence } from '@/utils/geofence.js'

const route = useRoute()
const router = useRouter()

const tripId = ref(route.query.tripId || null)
const trip = ref(null)
const items = ref([])
const selectedDay = ref(1)
const loading = ref(true)
const errorMessage = ref('')
const submitting = ref(false)

// 지오펜스 알림 — 여행이 ONGOING일 때만, 앱을 열어둔 동안 프로그램 좌표 반경 진입/이탈을 감지해
// 화면 안 토스트로 설문 하러 가기를 안내한다. 아이템당 진입 1회·이탈 1회만 뜬다.
const geoToasts = ref([])
let stopGeofenceWatch = null

function dismissGeoToast(id) {
  geoToasts.value = geoToasts.value.filter((t) => t.id !== id)
}

function goToStatusCheck(toast) {
  dismissGeoToast(toast.id)
  router.push({
    name: 'status-check',
    query: { tripId: tripId.value, itineraryItemId: toast.itineraryItemId, tab: toast.tab },
  })
}

function startGeofenceWatch() {
  stopGeofenceWatch?.()
  const programItems = items.value.filter((item) => item.itemType === 'PROGRAM')
  stopGeofenceWatch = watchGeofence(programItems, {
    enterRadius: 50,
    exitRadius: 100,
    onEnter: (item) => {
      geoToasts.value.push({
        id: `enter-${item.itineraryItemId}`,
        itineraryItemId: item.itineraryItemId,
        tab: 'before',
        text: `📍 ${item.titleSnapshot} 근처예요. 시작 전 설문 하러 가볼까요?`,
      })
    },
    onExit: (item) => {
      geoToasts.value.push({
        id: `exit-${item.itineraryItemId}`,
        itineraryItemId: item.itineraryItemId,
        tab: 'after',
        text: `✅ ${item.titleSnapshot}을(를) 마치셨나요? 마무리 설문을 남겨보세요.`,
      })
    },
    // 위치 권한 거부 등은 조용히 무시한다 — 지오펜스는 부가 기능이라 일정 화면 자체를 막으면 안 된다.
    onError: () => {},
  })
}

onUnmounted(() => {
  stopGeofenceWatch?.()
})

// 새 일정 만들기 폼 (진입 시 tripId가 없을 때)
const newTripTitle = ref('')
const newTripRegion = ref('')

// 일정 기간이 정해져 있으면(startDate~endDate) 그 안에서만, 아니면 넉넉하게(최대 14일)까지 Day를 늘릴 수 있다.
const MAX_DAYS_WITHOUT_DATE = 14
const maxDays = computed(() => {
  if (!trip.value?.startDate || !trip.value?.endDate) return MAX_DAYS_WITHOUT_DATE
  const start = new Date(trip.value.startDate)
  const end = new Date(trip.value.endDate)
  return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1)
})

// 화면에 실제로 보여줄 Day 탭 개수. 처음엔 Day 1만 있다가 "+"를 눌러야 늘어난다
// (기존 일정을 불러왔을 때는 이미 등록된 항목의 마지막 Day까지 자동으로 맞춘다).
const plannedDayCount = ref(1)
const days = computed(() => Array.from({ length: plannedDayCount.value }, (_, i) => i + 1))
const canAddDay = computed(() => plannedDayCount.value < maxDays.value)

function addDay() {
  if (!canAddDay.value) return
  plannedDayCount.value += 1
  selectedDay.value = plannedDayCount.value
}

// 항상 마지막 Day만 지울 수 있다(중간 Day를 지우면 번호가 밀려 기존 항목의 dayNo와 어긋나므로).
async function removeDay(day) {
  if (plannedDayCount.value <= 1 || day !== plannedDayCount.value) return
  const itemsInDay = items.value.filter((item) => item.dayNo === day)
  if (itemsInDay.length) {
    const ok = window.confirm(`Day ${day}에 담긴 일정 ${itemsInDay.length}개도 함께 삭제돼요. 삭제할까요?`)
    if (!ok) return
    try {
      await Promise.all(itemsInDay.map((item) => removeItineraryItem(tripId.value, item.itineraryItemId)))
      items.value = items.value.filter((item) => item.dayNo !== day)
    } catch (error) {
      errorMessage.value = 'Day를 삭제하지 못했어요.'
      return
    }
  }
  plannedDayCount.value -= 1
  if (selectedDay.value === day) selectedDay.value = plannedDayCount.value
}

const ITEM_TYPE_LABEL = {
  PROGRAM: '웰니스 코스',
  RESTAURANT: '맛집',
  TOUR_SPOT: '관광지',
  STAY: '숙소',
  TRANSPORT: '이동',
}

// 방금 시설 상세에서 "일정에 담기"로 넘어온 경우에만 채워짐 — 그 시설 주변 맛집/관광지를 이어서 추천한다.
const justAddedFacilityId = ref(typeof route.query.justAddedFacilityId === 'string' ? route.query.justAddedFacilityId : '')
const justAddedName = ref(typeof route.query.justAddedName === 'string' ? route.query.justAddedName : '')

const dayItems = computed(() => items.value.filter((item) => item.dayNo === selectedDay.value))

// 같은 시설을 다녀가는 항목(프로그램 선택 여부와 무관하게 facilityId가 있으면 전부)은 한 카드로 묶는다
// — "OO시설 N개 · 이 시간에 추가하기"처럼 그 시설 기준으로 주변을 이어서 채울 수 있게 하기 위해.
// facilityId가 없는(주변 맛집/숙소/관광지처럼 좌표 스냅샷만 있는) 항목만 낱개로 보여준다.
const dayEntries = computed(() => {
  const groups = new Map() // facilityId -> group entry
  const entries = []

  for (const item of dayItems.value) {
    const time = item.startTime ? item.startTime.slice(0, 5) : ''
    if (item.facilityId) {
      let group = groups.get(item.facilityId)
      if (!group) {
        group = {
          kind: 'facility',
          facilityId: item.facilityId,
          facilityName: item.facilityNameSnapshot || item.titleSnapshot,
          time,
          programs: [],
        }
        groups.set(item.facilityId, group)
        entries.push(group)
      }
      group.programs.push({
        id: item.itineraryItemId,
        time,
        title: item.titleSnapshot,
        justAdded: !!justAddedFacilityId.value && item.facilityId === justAddedFacilityId.value,
      })
    } else {
      entries.push({
        kind: 'single',
        id: item.itineraryItemId,
        time,
        title: item.titleSnapshot,
        type: ITEM_TYPE_LABEL[item.itemType] || '자유 일정',
      })
    }
  }

  // 시간이 없는 항목(예: 프로그램 목록에서 시간 지정 없이 담은 프로그램)은 빈 문자열이라
  // 문자열 비교로 정렬하면 항상 맨 앞으로 밀려나 버린다 — 이러면 이미 시간이 정해진 다른
  // 일정들 "사이"에 끼어드는 것처럼 보이는 버그가 생긴다. 시간 없는 항목은 항상 맨 뒤로
  // 보내고(안정 정렬이라 그 안에서는 담긴 순서가 유지된다), 시간이 있는 것끼리만 시간순 정렬한다.
  return entries.sort((a, b) => {
    if (!a.time && !b.time) return 0
    if (!a.time) return 1
    if (!b.time) return -1
    return a.time.localeCompare(b.time)
  })
})

// "프로그램 추가"(주변 3km→5km 추천), "이 시간에 추가하기"(주변 1km 맛집·숙소·관광지) 둘 다
// 이 Day에서 가장 최근에 담긴 프로그램의 시설을 기준점으로 삼는다.
const lastProgramFacilityId = computed(() => {
  const facilityItems = dayItems.value.filter((item) => item.facilityId)
  if (justAddedFacilityId.value) return justAddedFacilityId.value
  return facilityItems.length ? facilityItems[facilityItems.length - 1].facilityId : null
})

// "이 시간에 추가하기" — 특정 시설 기준 1km 이내 맛집·숙소·관광지를 바텀시트로 보여준다.
const NEARBY_PLACE_CATEGORIES = ['RESTAURANT', 'STAY', 'TOUR_SPOT']
const NEARBY_PLACE_LABEL = { RESTAURANT: '맛집', STAY: '숙소', TOUR_SPOT: '관광지' }
const showNearbyPlaces = ref(false)
const nearbyPlacesFacilityId = ref('')
const nearbyPlacesFacilityName = ref('')
const nearbyPlacesCategory = ref('RESTAURANT')
const nearbyPlaces = ref([])
const nearbyPlacesLoading = ref(false)
const addedPlaceIds = ref(new Set())
const addingPlaceId = ref('')

function openNearbyPlaces(facilityId, facilityName, category = 'RESTAURANT') {
  if (!facilityId) return
  nearbyPlacesFacilityId.value = facilityId
  nearbyPlacesFacilityName.value = facilityName || ''
  nearbyPlacesCategory.value = category
  addedPlaceIds.value = new Set()
  showNearbyPlaces.value = true
  loadNearbyPlaces()
}

async function loadNearbyPlaces() {
  nearbyPlacesLoading.value = true
  try {
    nearbyPlaces.value = await getNearbyPlaces(nearbyPlacesFacilityId.value, nearbyPlacesCategory.value, 1000)
  } catch (error) {
    nearbyPlaces.value = []
  } finally {
    // 실제 API가 반경 내 결과를 못 찾은 경우(빈 배열), TourAPI에서 미리 가져온 테스트 데이터로
    // 화면을 채워 UI를 확인할 수 있게 한다. 실서비스 데이터가 아니므로 서버에는 저장되지 않는다.
    if (!nearbyPlaces.value.length) {
      nearbyPlaces.value = NEARBY_PLACES_FIXTURE[nearbyPlacesCategory.value] || []
    }
    nearbyPlacesLoading.value = false
  }
}

watch(nearbyPlacesCategory, () => {
  if (showNearbyPlaces.value) loadNearbyPlaces()
})

function closeNearbyPlaces() {
  showNearbyPlaces.value = false
}

async function addNearbyPlace(place) {
  if (addingPlaceId.value) return
  addingPlaceId.value = place.contentId
  try {
    await addItineraryItem(tripId.value, {
      itemType: nearbyPlacesCategory.value,
      dayNo: selectedDay.value,
      titleSnapshot: place.title,
      addressSnapshot: place.addr,
      mapX: place.mapX,
      mapY: place.mapY,
      afterFacilityId: nearbyPlacesFacilityId.value,
    })
    addedPlaceIds.value = new Set([...addedPlaceIds.value, place.contentId])
    await loadTrip()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '일정에 담지 못했어요.'
  } finally {
    addingPlaceId.value = ''
  }
}

// tripId를 같이 넘겨서, 프로그램 상세에서 "일정에 담기" 하면 다시 고르지 않고
// 바로 이 여행에 담긴 뒤 이 여행 상세로 돌아오게 한다.
function goProgramDetail(facilityId) {
  router.push({ name: 'program-detail', params: { facilityId }, query: { tripId: tripId.value } })
}

// "프로그램 추가" — 마지막으로 담은 프로그램 시설 기준 3km(부족하면 5km) 이내 다른 프로그램 추천
const showNearbyPrograms = ref(false)
const nearbyPrograms = ref([])
const nearbyProgramsLoading = ref(false)
const addedProgramIds = ref(new Set())
const addingProgramId = ref('')

// 이 여행에 이미 담긴 프로그램 id들 — Day/시점과 무관하게 같은 프로그램이 두 번 담기는 걸 막는다.
const existingProgramIds = computed(
  () => new Set(items.value.filter((item) => item.itemType === 'PROGRAM' && item.programId).map((item) => item.programId)),
)

async function openNearbyPrograms() {
  const facilityId = lastProgramFacilityId.value
  if (!facilityId) return
  showNearbyPrograms.value = true
  nearbyProgramsLoading.value = true
  try {
    nearbyPrograms.value = await getNearbyPrograms(facilityId)
  } catch (error) {
    nearbyPrograms.value = []
  } finally {
    nearbyProgramsLoading.value = false
  }
}

function closeNearbyPrograms() {
  showNearbyPrograms.value = false
}

async function addNearbyProgram(program) {
  if (addingProgramId.value || existingProgramIds.value.has(program.programId)) return
  addingProgramId.value = program.programId
  try {
    await addItineraryItem(tripId.value, {
      itemType: 'PROGRAM',
      dayNo: selectedDay.value,
      titleSnapshot: program.programName,
      programId: program.programId,
      facilityId: program.facilityId,
      afterFacilityId: lastProgramFacilityId.value,
    })
    addedProgramIds.value = new Set([...addedProgramIds.value, program.programId])
    await loadTrip()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '일정에 담지 못했어요.'
  } finally {
    addingProgramId.value = ''
  }
}

function formatDistance(meters) {
  if (meters == null) return ''
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)}km` : `${meters}m`
}

async function loadTrip() {
  loading.value = true
  errorMessage.value = ''
  try {
    const [tripRes, itemsRes] = await Promise.all([getTrip(tripId.value), getTimeline(tripId.value)])
    trip.value = tripRes
    items.value = itemsRes
    // 이미 담긴 항목이 있는 Day까지는 탭이 보이도록 맞춘다.
    const lastDayWithItems = items.value.reduce((max, item) => Math.max(max, item.dayNo || 1), 1)
    plannedDayCount.value = Math.min(Math.max(plannedDayCount.value, lastDayWithItems), maxDays.value)

    if (trip.value?.status === 'ONGOING') {
      startGeofenceWatch()
    }
  } catch (error) {
    errorMessage.value = '일정을 불러오지 못했어요.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (tripId.value) {
    loadTrip()
  } else {
    loading.value = false
  }
})

async function createNewTrip() {
  if (!newTripTitle.value.trim() || submitting.value) return
  submitting.value = true
  errorMessage.value = ''
  try {
    const created = await createTrip({ tripTitle: newTripTitle.value.trim(), regionName: newTripRegion.value.trim() || undefined })
    tripId.value = created.tripId
    router.replace({ name: 'trip-plan', query: { tripId: created.tripId } })
    await loadTrip()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '일정을 만들지 못했어요.'
  } finally {
    submitting.value = false
  }
}

async function removeScheduleItem(itineraryItemId) {
  try {
    await removeItineraryItem(tripId.value, itineraryItemId)
    items.value = items.value.filter((item) => item.itineraryItemId !== itineraryItemId)
  } catch (error) {
    errorMessage.value = '삭제하지 못했어요.'
  }
}

async function finishTrip() {
  if (submitting.value) return
  submitting.value = true
  try {
    await updateTripStatus(tripId.value, 'PLANNED')
    router.push({ name: 'my-page' })
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '일정을 완성하지 못했어요.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="trip-plan-page">
    <!-- 상단 헤더 -->
    <header class="trip-plan-page__header">
      <button class="trip-plan-page__back" @click="router.back()" aria-label="뒤로가기">←</button>
      <h1 class="trip-plan-page__title">일정 만들기</h1>
      <span style="width: 40px"></span>
    </header>

    <!-- 지오펜스 진입/이탈 토스트 -->
    <div v-if="geoToasts.length" class="trip-plan-page__geo-toasts">
      <div v-for="toast in geoToasts" :key="toast.id" class="trip-plan-page__geo-toast">
        <button class="trip-plan-page__geo-toast-text" @click="goToStatusCheck(toast)">{{ toast.text }}</button>
        <button class="trip-plan-page__geo-toast-close" aria-label="닫기" @click="dismissGeoToast(toast.id)">×</button>
      </div>
    </div>

    <div v-if="loading" class="trip-plan-page__state">불러오는 중...</div>

    <!-- tripId가 없을 때: 새 일정 만들기 -->
    <div v-else-if="!tripId" class="trip-plan-page__create-form">
      <p class="trip-plan-page__create-desc">새 여행 일정을 만들어보세요.</p>
      <input v-model="newTripTitle" class="trip-plan-page__input" placeholder="일정 제목 (예: 강원도 힐링 여행)" />
      <input v-model="newTripRegion" class="trip-plan-page__input" placeholder="지역 (선택)" />
      <p v-if="errorMessage" class="trip-plan-page__error">{{ errorMessage }}</p>
      <button class="trip-plan-page__finish-btn" :disabled="submitting || !newTripTitle.trim()" @click="createNewTrip">
        {{ submitting ? '만드는 중...' : '일정 만들기' }}
      </button>
    </div>

    <template v-else>
      <!-- 여행 정보 -->
      <div class="trip-plan-page__info">
        <h2 class="trip-plan-page__trip-title">{{ trip?.tripTitle }}</h2>
        <div class="trip-plan-page__chips">
          <span class="trip-plan-page__chip">📍 {{ trip?.regionName || '장소 미정' }}</span>
          <span v-if="trip?.startDate" class="trip-plan-page__chip">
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
          <span
            v-if="day === plannedDayCount && plannedDayCount > 1"
            class="trip-plan-page__day-tab-remove"
            role="button"
            aria-label="Day 삭제"
            @click.stop="removeDay(day)"
          >×</span>
        </button>
        <button
          v-if="canAddDay"
          class="trip-plan-page__day-tab trip-plan-page__day-tab--add"
          aria-label="Day 추가"
          @click="addDay"
        >
          + Day
        </button>
      </div>

      <p v-if="errorMessage" class="trip-plan-page__error">{{ errorMessage }}</p>

      <!-- 타임라인 -->
      <main class="trip-plan-page__timeline">
        <div v-if="dayEntries.length" class="trip-plan-page__entry-list">
          <template v-for="entry in dayEntries" :key="entry.kind === 'facility' ? 'f-' + entry.facilityId : entry.id">
            <!-- 같은 시설의 프로그램들을 한 카드로 묶어서 보여준다 -->
            <div v-if="entry.kind === 'facility'" class="trip-plan-page__facility-card">
              <div class="trip-plan-page__facility-header">
                <span class="trip-plan-page__facility-time">{{ entry.time }}</span>
                <span class="trip-plan-page__facility-name">{{ entry.facilityName }}</span>
                <span class="trip-plan-page__facility-count">{{ entry.programs.length }}개</span>
              </div>
              <ul class="trip-plan-page__facility-programs">
                <li v-for="prog in entry.programs" :key="prog.id" class="trip-plan-page__facility-program">
                  <span class="trip-plan-page__facility-program-time">{{ prog.time }}</span>
                  <span class="trip-plan-page__facility-program-title">
                    {{ prog.title }}
                    <span v-if="prog.justAdded" class="schedule-item__badge">방금 추가</span>
                  </span>
                  <button class="trip-plan-page__facility-program-remove" @click="removeScheduleItem(prog.id)" aria-label="삭제">×</button>
                </li>
              </ul>
              <button class="trip-plan-page__facility-more" @click="goProgramDetail(entry.facilityId)">
                + 이 시설의 다른 프로그램 추가
              </button>
            </div>

            <ul v-else class="trip-plan-page__schedule-list">
              <TripScheduleItem :item="entry" @remove="removeScheduleItem" />
            </ul>

            <!-- 시설 카드 사이사이 — 그 시설 기준 1km 이내 맛집·숙소·관광지를 바로 담을 수 있게 -->
            <button
              v-if="entry.kind === 'facility'"
              class="trip-plan-page__add-course"
              @click="openNearbyPlaces(entry.facilityId, entry.facilityName)"
            >
              + 이 시간에 추가하기
            </button>
          </template>
        </div>

        <div v-else class="trip-plan-page__empty">
          <span>🌿</span>
          <p>Day {{ selectedDay }} 일정을 추가해주세요.</p>
        </div>

        <!-- 프로그램 하나만 담았을 때, 그 시설 기준 3km(부족하면 5km) 이내 다른 프로그램을 이어서 추천 -->
        <button v-if="lastProgramFacilityId" class="trip-plan-page__recommend-card" @click="openNearbyPrograms">
          <span class="trip-plan-page__recommend-icon">+</span>
          <span class="trip-plan-page__recommend-text">
            <span class="trip-plan-page__recommend-title">프로그램 추가</span>
            <span class="trip-plan-page__recommend-sub">하나만 하기 아쉽다면 이어서 추천받기</span>
          </span>
        </button>
      </main>

      <!-- "프로그램 추가" 바텀 시트: 주변 3km(부족하면 5km) 프로그램 추천 -->
      <Teleport to="body">
        <div v-if="showNearbyPrograms" class="bottom-sheet-overlay" @click.self="closeNearbyPrograms">
          <div class="bottom-sheet">
            <div class="bottom-sheet__handle"></div>
            <h3 class="bottom-sheet__title">이 시간에 무엇을 넣을까요?</h3>
            <p class="bottom-sheet__subtitle">주변 프로그램 · 가까운 순</p>

            <div v-if="nearbyProgramsLoading" class="bottom-sheet__loading">불러오는 중...</div>
            <div v-else-if="!nearbyPrograms.length" class="bottom-sheet__loading">주변에서 찾은 프로그램이 없어요.</div>
            <ul v-else class="trip-plan-page__nearby-program-list">
              <li v-for="prog in nearbyPrograms" :key="prog.programId" class="trip-plan-page__nearby-program-item">
                <div class="trip-plan-page__nearby-program-info">
                  <p class="trip-plan-page__nearby-program-title">
                    {{ prog.programName }}<span class="trip-plan-page__nearby-program-dist"> · {{ formatDistance(prog.distanceMeters) }}</span>
                  </p>
                  <p class="trip-plan-page__nearby-program-facility">{{ prog.facilityName }}</p>
                </div>
                <button
                  class="nearby-page__add-btn"
                  :class="{ 'nearby-page__add-btn--done': addedProgramIds.has(prog.programId) || existingProgramIds.has(prog.programId) }"
                  :disabled="!!addingProgramId || addedProgramIds.has(prog.programId) || existingProgramIds.has(prog.programId)"
                  @click="addNearbyProgram(prog)"
                >
                  {{ addedProgramIds.has(prog.programId) || existingProgramIds.has(prog.programId) ? '담김 ✓' : addingProgramId === prog.programId ? '담는 중...' : '담기' }}
                </button>
              </li>
            </ul>

            <button class="bottom-sheet__cancel" @click="closeNearbyPrograms">일정으로 돌아가기</button>
          </div>
        </div>
      </Teleport>

      <!-- "이 시간에 추가하기" 바텀 시트: 시설 기준 1km 이내 맛집·숙소·관광지 -->
      <Teleport to="body">
        <div v-if="showNearbyPlaces" class="bottom-sheet-overlay" @click.self="closeNearbyPlaces">
          <div class="bottom-sheet">
            <div class="bottom-sheet__handle"></div>
            <p class="bottom-sheet__eyebrow">{{ nearbyPlacesFacilityName || '마지막 프로그램' }} 이후</p>
            <h3 class="bottom-sheet__title">이 시간에 무엇을 넣을까요?</h3>

            <div class="trip-plan-page__place-tabs">
              <button
                v-for="c in NEARBY_PLACE_CATEGORIES"
                :key="c"
                class="trip-plan-page__place-tab"
                :class="{ 'trip-plan-page__place-tab--active': nearbyPlacesCategory === c }"
                @click="nearbyPlacesCategory = c"
              >
                {{ NEARBY_PLACE_LABEL[c] }}
              </button>
            </div>

            <p class="bottom-sheet__subtitle">
              {{ NEARBY_PLACE_LABEL[nearbyPlacesCategory] }} · 프로그램 위치 기준 가까운 순{{ nearbyPlaces.length ? ` ${nearbyPlaces.length}곳` : '' }}
            </p>

            <div v-if="nearbyPlacesLoading" class="bottom-sheet__loading">불러오는 중...</div>
            <div v-else-if="!nearbyPlaces.length" class="bottom-sheet__loading">
              주변에서 찾은 {{ NEARBY_PLACE_LABEL[nearbyPlacesCategory] }}이 없어요.
            </div>
            <ul v-else class="trip-plan-page__nearby-program-list">
              <li v-for="place in nearbyPlaces" :key="place.contentId" class="trip-plan-page__nearby-program-item">
                <div class="trip-plan-page__nearby-program-info">
                  <p class="trip-plan-page__nearby-program-title">
                    {{ place.title }}<span class="trip-plan-page__nearby-program-dist"> · {{ formatDistance(place.distanceMeters) }}</span>
                  </p>
                  <p v-if="place.addr" class="trip-plan-page__nearby-program-facility">{{ place.addr }}</p>
                </div>
                <button
                  class="nearby-page__add-btn"
                  :class="{ 'nearby-page__add-btn--done': addedPlaceIds.has(place.contentId) }"
                  :disabled="!!addingPlaceId || addedPlaceIds.has(place.contentId)"
                  @click="addNearbyPlace(place)"
                >
                  {{ addedPlaceIds.has(place.contentId) ? '담김 ✓' : addingPlaceId === place.contentId ? '담는 중...' : '담기' }}
                </button>
              </li>
            </ul>

            <button class="bottom-sheet__cancel" @click="closeNearbyPlaces">일정으로 돌아가기</button>
          </div>
        </div>
      </Teleport>

      <!-- 하단 고정 버튼 -->
      <footer class="trip-plan-page__footer">
        <button class="trip-plan-page__finish-btn" :disabled="submitting" @click="finishTrip">
          일정 완성하기
        </button>
      </footer>
    </template>
  </div>
</template>

<style scoped>
.trip-plan-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  /* 하단 고정 footer(완성하기 버튼) + 하단 네비게이션 높이만큼 여백을 둬서
     마지막 콘텐츠(프로그램 추가 카드 등)가 가려지지 않도록 함 */
  padding-bottom: calc(var(--nav-height) + 100px);
}

.trip-plan-page__state {
  padding: var(--spacing-xl) var(--page-padding);
  text-align: center;
  color: var(--color-text-secondary);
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

/* 지오펜스 토스트 */
.trip-plan-page__geo-toasts {
  position: fixed;
  top: calc(var(--header-height, 56px) + var(--spacing-sm));
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--page-max-width);
  padding: 0 var(--page-padding);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  z-index: 60;
}

.trip-plan-page__geo-toast {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-md);
  padding: var(--spacing-sm) var(--spacing-md);
  box-shadow: var(--shadow-md, 0 4px 12px rgba(0, 0, 0, 0.15));
}

.trip-plan-page__geo-toast-text {
  flex: 1;
  text-align: left;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: #fff;
  line-height: 1.4;
}

.trip-plan-page__geo-toast-close {
  font-size: var(--font-size-lg);
  line-height: 1;
  color: rgba(255, 255, 255, 0.8);
  padding: 2px 4px;
  flex-shrink: 0;
}

.trip-plan-page__create-form {
  padding: var(--spacing-lg) var(--page-padding);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.trip-plan-page__create-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-xs);
}

.trip-plan-page__input {
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  font-size: var(--font-size-base);
}

.trip-plan-page__error {
  font-size: var(--font-size-sm);
  color: var(--color-error);
  padding: 0 var(--page-padding);
  margin-bottom: var(--spacing-sm);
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

.trip-plan-page__day-tab--add {
  border-style: dashed;
  color: var(--color-primary);
}

.trip-plan-page__day-tab-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  margin-left: 4px;
  font-size: 12px;
  line-height: 1;
  opacity: 0.7;
}

.trip-plan-page__day-tab-remove:hover {
  opacity: 1;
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

.trip-plan-page__add-course {
  width: 100%;
  padding: 12px;
  border: 1.5px dashed var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  transition: all 0.2s;
  margin-bottom: var(--spacing-sm);
}

.trip-plan-page__add-course:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background-color: var(--color-primary-subtle);
}

.trip-plan-page__footer {
  position: fixed;
  bottom: var(--nav-height);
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

.trip-plan-page__finish-btn:disabled {
  opacity: 0.6;
}

.trip-plan-page__finish-btn:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}

/* 시설별 프로그램 묶음 카드 */
.trip-plan-page__entry-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.trip-plan-page__facility-card {
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
}

.trip-plan-page__facility-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-sm);
}

.trip-plan-page__facility-time {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  flex-shrink: 0;
}

.trip-plan-page__facility-name {
  flex: 1;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
}

.trip-plan-page__facility-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.trip-plan-page__facility-programs {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: var(--spacing-sm);
}

.trip-plan-page__facility-program {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
}

.trip-plan-page__facility-program-time {
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.trip-plan-page__facility-program-title {
  flex: 1;
}

.trip-plan-page__facility-program-remove {
  flex-shrink: 0;
  color: var(--color-text-muted);
  font-size: 16px;
  width: 20px;
  height: 20px;
}

.trip-plan-page__facility-more {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  font-weight: var(--font-weight-medium);
}

.schedule-item__badge {
  display: inline-block;
  margin-left: 6px;
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 2px 8px;
  font-size: 10px;
  font-weight: var(--font-weight-semibold);
  vertical-align: middle;
}

/* "프로그램 추가" CTA 카드 */
.trip-plan-page__recommend-card {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  border: 1.5px dashed var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-sm);
  text-align: left;
  transition: border-color 0.2s;
}

.trip-plan-page__recommend-card:hover {
  border-color: var(--color-primary);
}

.trip-plan-page__recommend-icon {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: var(--color-primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

.trip-plan-page__recommend-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.trip-plan-page__recommend-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.trip-plan-page__recommend-sub {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

/* 바텀 시트(공용) */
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
  min-height: 70vh;
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  background-color: var(--color-surface);
  border-radius: 20px 20px 0 0;
  padding: 12px var(--page-padding) var(--spacing-lg);
  animation: slide-up 0.25s ease;
  overflow-y: auto;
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

.bottom-sheet__eyebrow {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-bottom: 2px;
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

.trip-plan-page__place-tabs {
  display: flex;
  gap: var(--spacing-xs);
  margin: var(--spacing-md) 0;
}

.trip-plan-page__place-tab {
  padding: 8px 18px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  border: 1.5px solid var(--color-border);
  color: var(--color-text-secondary);
}

.trip-plan-page__place-tab--active {
  background-color: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.bottom-sheet__loading {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 30vh;
  text-align: center;
  padding: var(--spacing-lg) 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.bottom-sheet__cancel {
  width: 100%;
  padding: 14px;
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
  text-align: center;
  margin-top: auto;
}

.trip-plan-page__nearby-program-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  flex: 1;
  max-height: 60vh;
  overflow-y: auto;
  margin-bottom: var(--spacing-md);
}

.trip-plan-page__nearby-program-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--spacing-sm) var(--spacing-md);
}

.trip-plan-page__nearby-program-info {
  flex: 1;
  min-width: 0;
}

.trip-plan-page__nearby-program-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.trip-plan-page__nearby-program-dist {
  font-weight: var(--font-weight-regular);
  color: var(--color-text-muted);
}

.trip-plan-page__nearby-program-facility {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.nearby-page__add-btn {
  flex-shrink: 0;
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 8px 14px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  transition: all 0.2s;
}

.nearby-page__add-btn:disabled {
  opacity: 0.6;
}

.nearby-page__add-btn--done {
  background-color: var(--color-surface-alt);
  color: var(--color-text-secondary);
}
</style>
