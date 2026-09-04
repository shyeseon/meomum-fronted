<script setup>
defineProps({
  setlog: { type: Object, required: true },
})
</script>

<template>
  <article class="setlog-card">
    <div class="setlog-card__image-wrap">
      <div class="setlog-card__image" aria-hidden="true">
        <span class="setlog-card__image-placeholder">🌲</span>
      </div>
      <span class="setlog-card__tag tag" :class="`tag--${setlog.tagType}`">{{ setlog.tag }}</span>
    </div>
    <div class="setlog-card__body">
      <h3 class="setlog-card__title">{{ setlog.title }}</h3>
      <p class="setlog-card__location">📍 {{ setlog.location }}</p>
      <div class="setlog-card__scores">
        <span v-for="score in setlog.scores" :key="score.label" class="setlog-card__score">
          {{ score.icon }} {{ score.label }}
        </span>
      </div>
      <p class="setlog-card__meta">{{ setlog.logNumber }} · {{ setlog.date }}</p>
    </div>
  </article>
</template>

<style scoped>
.setlog-card {
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--color-border-light);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
}

.setlog-card__image-wrap {
  position: relative;
}

.setlog-card__image {
  height: 140px;
  background-color: var(--color-primary-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
}

.setlog-card__image-placeholder {
  font-size: 48px;
  opacity: 0.4;
}

.setlog-card__tag {
  position: absolute;
  top: var(--spacing-sm);
  left: var(--spacing-sm);
}

.setlog-card__body {
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.setlog-card__title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.setlog-card__location {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.setlog-card__scores {
  display: flex;
  gap: var(--spacing-sm);
}

.setlog-card__score {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.setlog-card__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-top: var(--spacing-xs);
}
</style>
