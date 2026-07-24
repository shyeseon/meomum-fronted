<script setup>
import { useRouter } from 'vue-router'

defineProps({
  program: { type: Object, required: true },
})

const router = useRouter()
</script>

<template>
  <article
    class="program-card"
    @click="router.push({ name: 'program-detail', params: { programId: program.programId } })"
  >
    <!-- 이미지 영역 -->
    <div class="program-card__image" :style="{ backgroundColor: program.thumbnailColor }">
      <div class="program-card__badges">
        <span class="program-card__theme-badge">
          {{ program.themeEmoji }} {{ program.themeName }}
        </span>
        <span v-if="program.isTop" class="program-card__top-badge">✓ 우수</span>
      </div>
    </div>

    <!-- 콘텐츠 -->
    <div class="program-card__body">
      <h3 class="program-card__name">{{ program.programName }}</h3>
      <p class="program-card__location">📍 {{ program.location }}</p>
      <div class="program-card__tags">
        <span v-for="tag in program.tags" :key="tag" class="program-card__tag">{{ tag }}</span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.program-card {
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: var(--color-surface);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: box-shadow 0.2s, transform 0.2s;
}

.program-card:hover {
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.program-card__image {
  position: relative;
  height: 190px;
}

.program-card__badges {
  position: absolute;
  top: var(--spacing-md);
  left: var(--spacing-md);
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.program-card__theme-badge {
  background-color: rgba(255, 255, 255, 0.92);
  border-radius: var(--radius-full);
  padding: 5px 12px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  backdrop-filter: blur(4px);
}

.program-card__top-badge {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 5px 12px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.program-card__body {
  padding: var(--spacing-md) var(--spacing-lg) var(--spacing-lg);
}

.program-card__name {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  margin-bottom: 6px;
}

.program-card__location {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-bottom: var(--spacing-sm);
}

.program-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
}

.program-card__tag {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}
</style>
