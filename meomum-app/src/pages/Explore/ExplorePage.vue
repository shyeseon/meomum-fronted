<script setup>
import { ref, computed } from 'vue'
import ProgramCard from './components/ProgramCard.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { regions, themes, programs } from './data.js'

const selectedRegion = ref('ALL')
const selectedTheme = ref('ALL')

const filteredPrograms = computed(() => {
  return programs.filter(p => {
    const regionMatch = selectedRegion.value === 'ALL' || p.regionCode === selectedRegion.value
    const themeMatch = selectedTheme.value === 'ALL' || p.themeCode === selectedTheme.value
    return regionMatch && themeMatch
  })
})
</script>

<template>
  <main class="explore-page page-content">
    <!-- 헤더 -->
    <div class="explore-page__header">
      <p class="explore-page__label">EXPLORE</p>
      <h1 class="explore-page__title">어디서 쉬어볼까요?</h1>
      <p class="explore-page__desc">지역과 테마로 나에게 맞는 웰니스 공간을 찾아보세요.</p>
    </div>

    <!-- 지역 필터 -->
    <div class="explore-page__filter-section">
      <p class="explore-page__filter-label">◎ 지역</p>
      <div class="explore-page__filter-row scroll-hidden">
        <button
          v-for="region in regions"
          :key="region.code"
          class="explore-page__chip"
          :class="{ 'explore-page__chip--active': selectedRegion === region.code }"
          @click="selectedRegion = region.code"
        >
          {{ region.name }}
        </button>
      </div>
    </div>

    <!-- 테마 필터 -->
    <div class="explore-page__filter-row scroll-hidden explore-page__theme-row">
      <button
        v-for="theme in themes"
        :key="theme.code"
        class="explore-page__chip explore-page__chip--theme"
        :class="{ 'explore-page__chip--active': selectedTheme === theme.code }"
        @click="selectedTheme = theme.code"
      >
        {{ theme.emoji }} {{ theme.name }}
      </button>
    </div>

    <!-- 결과 수 + 정렬 -->
    <div class="explore-page__result-bar">
      <span class="explore-page__result-count">
        <strong>{{ filteredPrograms.length * 29 }}곳</strong>의 웰니스 공간
      </span>
      <button class="explore-page__sort-btn">추천순 ▼</button>
    </div>

    <!-- 프로그램 목록 -->
    <div v-if="filteredPrograms.length" class="explore-page__list">
      <ProgramCard
        v-for="program in filteredPrograms"
        :key="program.programId"
        :program="program"
      />
    </div>

    <EmptyState
      v-else
      icon="🔍"
      message="해당 조건의 웰니스 공간이 없어요."
      description="다른 지역이나 테마를 선택해 보세요."
    />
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
  margin-bottom: var(--spacing-sm);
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

.explore-page__theme-row {
  margin-bottom: var(--spacing-md);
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

.explore-page__sort-btn {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
}

.explore-page__sort-btn:hover {
  color: var(--color-primary);
}

/* 목록 */
.explore-page__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  padding-bottom: var(--spacing-xl);
}
</style>
