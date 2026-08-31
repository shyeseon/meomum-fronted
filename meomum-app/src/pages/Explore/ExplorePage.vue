<script setup>
import { ref, watch, onMounted } from 'vue'
import FacilityCard from './components/FacilityCard.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { searchFacilities, REGION_CODES } from '@/api/facilities.js'

const PAGE_SIZE = 20

const selectedRegion = ref('')
const facilities = ref([])
const page = ref(0)
const hasMore = ref(true)
const loading = ref(false)
const errorMessage = ref('')

async function load({ reset = false } = {}) {
  if (loading.value) return
  loading.value = true
  errorMessage.value = ''
  try {
    const targetPage = reset ? 0 : page.value
    const results = await searchFacilities({
      regionCode: selectedRegion.value,
      page: targetPage,
      size: PAGE_SIZE,
    })
    facilities.value = reset ? results : [...facilities.value, ...results]
    hasMore.value = results.length === PAGE_SIZE
    page.value = targetPage + 1
  } catch (error) {
    errorMessage.value = '시설 목록을 불러오지 못했어요. 잠시 후 다시 시도해주세요.'
  } finally {
    loading.value = false
  }
}

watch(selectedRegion, () => {
  page.value = 0
  load({ reset: true })
})

onMounted(() => load({ reset: true }))
</script>

<template>
  <main class="explore-page page-content">
    <!-- 헤더 -->
    <div class="explore-page__header">
      <p class="explore-page__label">EXPLORE</p>
      <h1 class="explore-page__title">어디서 쉬어볼까요?</h1>
      <p class="explore-page__desc">지역으로 나에게 맞는 웰니스 공간을 찾아보세요.</p>
    </div>

    <!-- 지역 필터 -->
    <div class="explore-page__filter-section">
      <p class="explore-page__filter-label">◎ 지역</p>
      <div class="explore-page__filter-row scroll-hidden">
        <button
          v-for="region in REGION_CODES"
          :key="region.code"
          class="explore-page__chip"
          :class="{ 'explore-page__chip--active': selectedRegion === region.code }"
          @click="selectedRegion = region.code"
        >
          {{ region.name }}
        </button>
      </div>
    </div>

    <!-- 결과 수 -->
    <div class="explore-page__result-bar">
      <span class="explore-page__result-count">
        <strong>{{ facilities.length }}곳</strong>의 웰니스 공간
      </span>
    </div>

    <p v-if="errorMessage" class="explore-page__error">{{ errorMessage }}</p>

    <!-- 시설 목록 -->
    <div v-if="facilities.length" class="explore-page__list">
      <FacilityCard v-for="facility in facilities" :key="facility.facilityId" :facility="facility" />
    </div>

    <EmptyState
      v-else-if="!loading"
      icon="🔍"
      message="해당 조건의 웰니스 공간이 없어요."
      description="다른 지역을 선택해 보세요."
    />

    <button v-if="hasMore && facilities.length" class="explore-page__more-btn" :disabled="loading" @click="load()">
      {{ loading ? '불러오는 중...' : '더 보기' }}
    </button>
  </main>
</template>

<style scoped>
.explore-page__header {
  padding-bottom: var(--spacing-lg);
}

.explore-page__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
  letter-spacing: 0.1em;
  margin-bottom: var(--spacing-xs);
}

.explore-page__title {
  font-size: 26px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  margin-bottom: 6px;
  line-height: 1.2;
}

.explore-page__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* 필터 */
.explore-page__filter-section {
  margin-bottom: var(--spacing-md);
}

.explore-page__filter-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-bottom: var(--spacing-sm);
}

.explore-page__filter-row {
  display: flex;
  gap: var(--spacing-xs);
  overflow-x: auto;
  padding-bottom: 4px;
}

.explore-page__chip {
  flex-shrink: 0;
  padding: 8px 18px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  border: 1.5px solid var(--color-border);
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  transition: all 0.2s;
  white-space: nowrap;
}

.explore-page__chip:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.explore-page__chip--active {
  background-color: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

/* 결과 바 */
.explore-page__result-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-md);
}

.explore-page__result-count {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.explore-page__result-count strong {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-bold);
}

.explore-page__error {
  font-size: var(--font-size-sm);
  color: var(--color-error);
  margin-bottom: var(--spacing-md);
}

/* 목록 */
.explore-page__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  padding-bottom: var(--spacing-lg);
}

.explore-page__more-btn {
  width: 100%;
  padding: var(--spacing-md);
  border-radius: var(--radius-md);
  border: 1.5px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  margin-bottom: var(--spacing-xl);
}

.explore-page__more-btn:disabled {
  opacity: 0.6;
}
</style>
