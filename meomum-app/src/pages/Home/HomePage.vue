<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import TodayConditionCard from './components/TodayConditionCard.vue'
import RecentSetlogCard from './components/RecentSetlogCard.vue'
import { useAuthStore } from '@/stores/authStore.js'
import { getRecentWellness } from '@/api/wellness.js'
import { getCurrentWellnessType } from '@/api/wellness.js'
import { getMyTrips } from '@/api/trips.js'
import { getMySetlogs } from '@/api/records.js'

const router = useRouter()
const authStore = useAuthStore()

const WELLNESS_TYPE = {
  FOREST: { icon: '🌲', label: 'FOREST WANDERER', name: '숲에 머무는 사람', description: '조용한 자연 속에서 가장 깊이 회복되는 유형이에요.', hashtags: ['#고요함', '#느린 호흡', '#초록빛'] },
  WATER: { icon: '💧', label: 'WATER DWELLER', name: '물가에서 쉬는 사람', description: '물과 흐름 곁에서 마음이 편안해지는 유형이에요.', hashtags: ['#잔잔함', '#흐름', '#푸른빛'] },
  INNER: { icon: '🧘', label: 'INNER SEEKER', name: '내면에 집중하는 사람', description: '고요히 나에게 집중할 때 회복되는 유형이에요.', hashtags: ['#명상', '#몰입', '#고요'] },
  ACTIVITY: { icon: '⚡', label: 'ACTIVE MOVER', name: '움직이며 회복하는 사람', description: '활동적인 경험을 통해 에너지를 얻는 유형이에요.', hashtags: ['#활력', '#움직임', '#에너지'] },
}

const condition = ref({
  userName: authStore.user?.nickname || '회원',
  date: new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }),
  dayOfWeek: '월화수목금토일'[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1] + '요일',
  scores: [],
  aiMessage: '오늘의 몸과 마음 상태를 기록해보세요.',
  upcomingTrip: null,
})

const wellnessType = ref(null)
const recentSetlogs = ref([])

function dDayLabel(startDate) {
  const diff = Math.ceil((new Date(startDate) - new Date(new Date().toDateString())) / (1000 * 60 * 60 * 24))
  return diff <= 0 ? 'D-DAY' : `D-${diff}`
}

async function load() {
  if (!authStore.isAuthenticated) return

  const [wellnessResult, recent, trips, setlogs] = await Promise.all([
    getCurrentWellnessType().catch(() => null),
    getRecentWellness().catch(() => []),
    getMyTrips().catch(() => []),
    getMySetlogs(3).catch(() => []),
  ])

  if (wellnessResult) {
    wellnessType.value = { ...WELLNESS_TYPE[wellnessResult.wellnessType], typeIcon: WELLNESS_TYPE[wellnessResult.wellnessType]?.icon }
  }

  const today = recent.find((entry) => entry.logDate === new Date().toISOString().slice(0, 10))
  if (today) {
    condition.value.scores = [
      { id: 'body', label: '몸 회복', score: today.scoreBodyRelaxation, icon: '💪' },
      { id: 'mind', label: '마음 안정', score: today.scoreMentalCalm, icon: '🧘' },
      { id: 'energy', label: '활력', score: today.scoreVitality, icon: '⚡' },
    ]
  }

  const upcoming = trips
    .filter((t) => (t.status === 'PLANNED' || t.status === 'ONGOING') && t.startDate)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0]
  if (upcoming) {
    condition.value.upcomingTrip = { dDay: dDayLabel(upcoming.startDate), period: `${upcoming.startDate} ~ ${upcoming.endDate}` }
  }

  recentSetlogs.value = setlogs.map((s) => ({
    setlogId: s.setlogId,
    tag: s.mainEmotion || '기록',
    tagType: 'calm',
    title: s.title,
    location: s.locationName,
    logNumber: '',
    date: s.logDate,
  }))
}

onMounted(load)
</script>

<template>
  <main class="home-page page-content">
    <!-- 히어로 배너 -->
    <section class="home-page__hero">
      <div class="home-page__hero-banner">
        <p class="home-page__hero-sub section-label">WELLNESS JOURNALING</p>
        <h1 class="home-page__hero-title">잠시, 숲의 호흡에<br>머무르는 여행.</h1>
        <p class="home-page__hero-desc">
          여행 전후의 몸과 마음을 기록하면,<br>
          AI가 당신만의 회복 이야기를 만들어 드려요.
        </p>
      </div>
    </section>

    <!-- 오늘의 컨디션 -->
    <TodayConditionCard v-if="authStore.isAuthenticated" :condition="condition" />

    <!-- 내 웰니스 유형 -->
    <section v-if="wellnessType" class="home-page__type-section">
      <h2 class="home-page__section-title">당신은 어떤 사람일까요?</h2>
      <div class="home-page__type-card">
        <div class="home-page__type-header">
          <span class="home-page__type-icon">{{ wellnessType.typeIcon }}</span>
          <p class="home-page__type-label section-label" style="color: #a8c5b0;">{{ wellnessType.label }}</p>
        </div>
        <h3 class="home-page__type-name">{{ wellnessType.name }}</h3>
        <p class="home-page__type-desc">{{ wellnessType.description }}</p>
        <div class="home-page__type-tags">
          <span v-for="tag in wellnessType.hashtags" :key="tag" class="home-page__type-tag">{{ tag }}</span>
        </div>
        <div class="home-page__type-actions">
          <button
            class="home-page__type-recommend"
            @click="router.push({ name: 'ai-recommendation' })"
          >
            맞춤 추천 보기 →
          </button>
          <button
            class="home-page__type-retry"
            @click="router.push({ name: 'wellness-test-intro' })"
          >
            ↺ 다시 분석하기
          </button>
        </div>
      </div>
    </section>

    <section v-else-if="authStore.isAuthenticated" class="home-page__type-section">
      <div class="home-page__type-card">
        <h3 class="home-page__type-name">당신은 어떤 사람일까요?</h3>
        <p class="home-page__type-desc">웰니스 유형 검사를 하고 나에게 맞는 회복 스타일을 알아보세요.</p>
        <button class="home-page__type-retry" @click="router.push({ name: 'wellness-test-intro' })">
          검사하러 가기 →
        </button>
      </div>
    </section>

    <!-- 최근 일정 후기 -->
    <section v-if="recentSetlogs.length" class="home-page__setlog-section">
      <div class="home-page__setlog-header">
        <p class="section-label">RECENT REVIEWS</p>
        <p class="home-page__setlog-subtitle">최근에 기록한 순간들</p>
      </div>
      <div class="home-page__setlog-list">
        <RecentSetlogCard
          v-for="setlog in recentSetlogs"
          :key="setlog.setlogId"
          :setlog="setlog"
          @click="router.push({ name: 'setlog-detail', params: { setlogId: setlog.setlogId } })"
        />
      </div>
    </section>
  </main>
</template>

<style scoped>
.home-page {
  padding-bottom: calc(var(--nav-height) + var(--spacing-xl));
}

/* 히어로 */
.home-page__hero {
  padding: var(--spacing-lg) 0;
  border-bottom: 1px solid var(--color-border-light);
}

.home-page__hero-banner {
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-lg);
  padding: var(--spacing-xl) var(--spacing-lg);
}

.home-page__hero-sub {
  margin-bottom: var(--spacing-sm);
  color: var(--color-primary);
}

.home-page__hero-title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  margin-bottom: var(--spacing-sm);
  color: var(--color-primary-dark);
}

.home-page__hero-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

/* 웰니스 유형 */
.home-page__type-section {
  padding: var(--spacing-lg) 0;
  border-bottom: 1px solid var(--color-border-light);
}

.home-page__section-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-md);
}

.home-page__type-card {
  background-color: var(--color-primary-dark);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  color: #fff;
}

.home-page__type-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-sm);
}

.home-page__type-icon {
  font-size: 24px;
}

.home-page__type-name {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  margin-bottom: var(--spacing-sm);
}

.home-page__type-desc {
  font-size: var(--font-size-sm);
  color: rgba(255,255,255,0.8);
  line-height: 1.6;
  margin-bottom: var(--spacing-md);
}

.home-page__type-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-md);
}

.home-page__type-tag {
  background-color: rgba(255,255,255,0.15);
  color: rgba(255,255,255,0.9);
  border-radius: var(--radius-full);
  padding: 4px 10px;
  font-size: var(--font-size-xs);
}

.home-page__type-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.home-page__type-recommend {
  background-color: #fff;
  color: var(--color-primary-dark);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  border-radius: var(--radius-full);
  padding: 6px 14px;
  transition: opacity 0.2s;
}

.home-page__type-recommend:hover {
  opacity: 0.9;
}

.home-page__type-retry {
  color: rgba(255,255,255,0.7);
  font-size: var(--font-size-sm);
  border: 1px solid rgba(255,255,255,0.3);
  border-radius: var(--radius-full);
  padding: 6px 14px;
  transition: all 0.2s;
}

.home-page__type-retry:hover {
  background-color: rgba(255,255,255,0.1);
}

/* 최근 일정 후기 */
.home-page__setlog-section {
  padding: var(--spacing-lg) 0;
}

.home-page__setlog-header {
  margin-bottom: var(--spacing-md);
}

.home-page__setlog-subtitle {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  margin-top: 4px;
}

.home-page__setlog-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}
</style>
