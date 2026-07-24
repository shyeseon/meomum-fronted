<script setup>
defineProps({
  icon: { type: String, default: '🌿' },
  message: { type: String, required: true },
  description: { type: String, default: '' },
})
</script>

<template>
  <div class="empty-state">
    <span class="empty-state__icon">{{ icon }}</span>
    <p class="empty-state__message">{{ message }}</p>
    <p v-if="description" class="empty-state__description">{{ description }}</p>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-3xl) var(--spacing-xl);
  text-align: center;
  gap: var(--spacing-sm);
}

.empty-state__icon {
  font-size: 40px;
  margin-bottom: var(--spacing-sm);
}

.empty-state__message {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.empty-state__description {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}
</style>
