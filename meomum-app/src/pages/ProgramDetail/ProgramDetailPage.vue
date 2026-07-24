<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useTripStore } from '@/stores/tripStore.js'
import { getProgramDetail } from './data.js'

const props = defineProps({ programId: { type: [String, Number], required: true } })
const router = useRouter()
const tripStore = useTripStore()

const program = computed(() => getProgramDetail(Number(props.programId)))
const expandedProgram = ref(null)
const isSaved = ref(false)
const showBottomSheet = ref(false)
const selectedProgramName = ref('')

function toggleProgram(id) {
  expandedProgram.value = expandedProgram.value === id ? null : id
}

function openBottomSheet(programName) {
  selectedProgramName.value = programName || program.value.name
  showBottomSheet.value = true
}

function closeBottomSheet() {
  showBottomSheet.value = false
}

function goAiPlan() {
  tripStore.addProgramToTrip({
    programId: program.value.programId,
    programName: selectedProgramName.value,
    cityName: program.value.location,
  })
  closeBottomSheet()
  router.push({ name: 'ai-recommendation' })
}

function goMyTrip() {
  tripStore.addProgramToTrip({
    programId: program.value.programId,
    programName: selectedProgramName.value,
    cityName: program.value.location,
  })
  closeBottomSheet()
  router.push({ name: 'trip-plan' })
}
</script>

<template>
  <div class="detail-page">
    <!-- 뒤로가기 헤더 -->
    <header class="detail-page__back-header">
      <button class="detail-page__back-btn" @click="router.back()" aria-label="뒤로가기">←</button>
      <button class="detail-page__share-btn" aria-label="공유">공유</button>
    </header>

    <!-- 썸네일 -->
    <div class="detail-page__thumbnail">
      <span class="detail-page__thumbnail-emoji">{{ program.thumbnailEmoji }}</span>
    </div>

    <main class="detail-page__content">
      <!-- 뱃지 태그 -->
      <div class="detail-page__badge-tags">
        <span v-for="tag in program.badgeTags" :key="tag" class="tag">{{ tag }}</span>
      </div>

      <h1 class="detail-page__title">{{ program.name }}</h1>
      <p class="detail-page__location">📍 {{ program.location }}</p>

      <!-- 정보 아이콘 행 -->
      <div class="detail-page__info-row">
        <div class="detail-page__info-item">
          <span class="detail-page__info-icon">🕐</span>
          <span>{{ program.operatingHours }}</span>
        </div>
        <div class="detail-page__info-item">
          <span class="detail-page__info-icon">🅿️</span>
          <span>주차 {{ program.parking }}</span>
        </div>
        <div class="detail-page__info-item">
          <span class="detail-page__info-icon">📋</span>
          <span>{{ program.reservationRequired ? '사전예약' : '현장 가능' }}</span>
        </div>
      </div>

      <div class="divider"></div>

      <!-- 소개 -->
      <section class="detail-page__section">
        <div class="detail-page__section-header">
          <span>🌿</span>
          <h2 class="detail-page__section-title">이곳은요</h2>
        </div>
        <p class="detail-page__desc">{{ program.description }}</p>
      </section>

      <div class="divider"></div>

      <!-- 치유 프로그램 목록 -->
      <section class="detail-page__section">
        <h2 class="detail-page__section-title">치유 프로그램</h2>
        <ul class="detail-page__program-list">
          <li
            v-for="prog in program.programs"
            :key="prog.id"
            class="detail-page__program-item"
          >
            <button
              class="detail-page__program-header"
              @click="toggleProgram(prog.id)"
              :aria-expanded="expandedProgram === prog.id"
            >
              <div class="detail-page__program-info">
                <span class="detail-page__program-name">{{ prog.name }}</span>
                <span v-if="prog.badge" class="detail-page__program-badge">{{ prog.badge }}</span>
                <span v-if="prog.soldOut" class="detail-page__program-sold">매진</span>
              </div>
              <div class="detail-page__program-right">
                <span class="detail-page__program-duration">{{ prog.duration }}분</span>
                <span class="detail-page__program-toggle">{{ expandedProgram === prog.id ? '−' : '+' }}</span>
              </div>
            </button>
            <div v-if="expandedProgram === prog.id" class="detail-page__program-detail">
              <p class="detail-page__program-price">
                {{ prog.price === 0 ? '무료' : prog.price.toLocaleString() + '원' }}
              </p>
              <button
                v-if="!prog.soldOut"
                class="detail-page__program-reserve"
                @click="openBottomSheet(prog.name)"
              >
                일정에 담기
              </button>
            </div>
          </li>
        </ul>
      </section>

      <div class="divider"></div>

      <!-- 주변 둘러보기 -->
      <section class="detail-page__section">
        <h2 class="detail-page__section-title">주변 둘러보기</h2>
        <div class="detail-page__nearby-scroll scroll-hidden">
          <article
            v-for="place in program.nearby"
            :key="place.id"
            class="detail-page__nearby-card"
          >
            <span class="detail-page__nearby-emoji">{{ place.emoji }}</span>
            <p class="detail-page__nearby-type">{{ place.type }}</p>
            <p class="detail-page__nearby-name">{{ place.name }}</p>
            <p class="detail-page__nearby-distance">{{ place.distance }}</p>
          </article>
        </div>
      </section>
    </main>

    <!-- 하단 고정 CTA -->
    <footer class="detail-page__footer">
      <button
        class="detail-page__save-btn"
        :class="{ 'detail-page__save-btn--saved': isSaved }"
        @click="isSaved = !isSaved"
        aria-label="저장"
      >
        {{ isSaved ? '🔖' : '🔖' }}
      </button>
      <button class="detail-page__add-trip-btn" @click="openBottomSheet('')">
        일정에 담기
      </button>
    </footer>

    <!-- 바텀 시트 오버레이 -->
    <Teleport to="body">
      <div v-if="showBottomSheet" class="bottom-sheet-overlay" @click.self="closeBottomSheet">
        <div class="bottom-sheet">
          <div class="bottom-sheet__handle"></div>
          <h3 class="bottom-sheet__title">이 프로그램을 어떻게 담을까요?</h3>
          <p class="bottom-sheet__subtitle">{{ selectedProgramName }} · {{ program.location }}</p>

          <div class="bottom-sheet__options">
            <!-- 옵션 1: AI 일정 -->
            <button class="bottom-sheet__option bottom-sheet__option--highlight" @click="goAiPlan">
              <span class="bottom-sheet__option-icon">✨</span>
              <div class="bottom-sheet__option-text">
                <p class="bottom-sheet__option-name">이 프로그램으로 일정 짜주기</p>
                <p class="bottom-sheet__option-desc">주변 코스·식당까지 앱이 추천해드려요</p>
              </div>
              <span class="bottom-sheet__option-arrow">›</span>
            </button>

            <!-- 옵션 2: 내 일정 -->
            <button class="bottom-sheet__option" @click="goMyTrip">
              <span class="bottom-sheet__option-icon">📋</span>
              <div class="bottom-sheet__option-text">
                <p class="bottom-sheet__option-name">내 일정에 담기</p>
                <p class="bottom-sheet__option-desc">만들던 일정이나 새 일정에 코스로 추가</p>
              </div>
              <span class="bottom-sheet__option-arrow">›</span>
            </button>
          </div>

          <button class="bottom-sheet__cancel" @click="closeBottomSheet">취소</button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.detail-page {
  min-height: 100vh;
  padding-bottom: 80px;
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

.detail-page__info-row {
  display: flex;
  gap: var(--spacing-lg);
}

.detail-page__info-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.detail-page__info-icon {
  font-size: 16px;
}

.detail-page__section {
  margin-bottom: var(--spacing-lg);
}

.detail-page__section-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-sm);
}

.detail-page__section-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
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
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.detail-page__program-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md);
  text-align: left;
  transition: background-color 0.2s;
}

.detail-page__program-header:hover {
  background-color: var(--color-surface-alt);
}

.detail-page__program-info {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.detail-page__program-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
}

.detail-page__program-badge {
  background-color: var(--color-accent);
  color: #6b4c00;
  border-radius: var(--radius-full);
  padding: 2px 8px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.detail-page__program-sold {
  background-color: var(--color-border);
  color: var(--color-text-muted);
  border-radius: var(--radius-full);
  padding: 2px 8px;
  font-size: var(--font-size-xs);
}

.detail-page__program-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.detail-page__program-duration {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.detail-page__program-toggle {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: 50%;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
}

.detail-page__program-detail {
  padding: var(--spacing-md);
  background-color: var(--color-surface-alt);
  border-top: 1px solid var(--color-border-light);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.detail-page__program-price {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
}

.detail-page__program-reserve {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 7px 14px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  transition: background-color 0.2s;
}

.detail-page__program-reserve:hover {
  background-color: var(--color-primary-dark);
}

/* 주변 */
.detail-page__nearby-scroll {
  display: flex;
  gap: var(--spacing-md);
  overflow-x: auto;
  padding-bottom: var(--spacing-sm);
}

.detail-page__nearby-card {
  flex-shrink: 0;
  width: 130px;
  background-color: var(--color-surface-alt);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  border: 1px solid var(--color-border-light);
}

.detail-page__nearby-emoji {
  font-size: 24px;
  display: block;
  margin-bottom: var(--spacing-xs);
}

.detail-page__nearby-type {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-bottom: 2px;
}

.detail-page__nearby-name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  margin-bottom: 2px;
}

.detail-page__nearby-distance {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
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

.bottom-sheet__options {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.bottom-sheet__option {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  border: 1.5px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  text-align: left;
  transition: all 0.2s;
}

.bottom-sheet__option:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-subtle);
}

.bottom-sheet__option--highlight {
  border-color: var(--color-primary);
  background-color: var(--color-primary-subtle);
}

.bottom-sheet__option-icon {
  font-size: 24px;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-surface);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
}

.bottom-sheet__option-text {
  flex: 1;
}

.bottom-sheet__option-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.bottom-sheet__option-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.bottom-sheet__option-arrow {
  font-size: 22px;
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.bottom-sheet__cancel {
  width: 100%;
  padding: 14px;
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
  text-align: center;
}
</style>
