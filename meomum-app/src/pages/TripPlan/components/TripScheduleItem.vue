<script setup>
defineProps({
  item: { type: Object, required: true },
})

defineEmits(['remove'])
</script>

<template>
  <li class="schedule-item">
    <div class="schedule-item__time-col">
      <span class="schedule-item__time">{{ item.time }}</span>
      <div class="schedule-item__line"></div>
    </div>
    <div class="schedule-item__body">
      <p class="schedule-item__title">
        {{ item.title }}
        <span v-if="item.justAdded" class="schedule-item__badge">방금 추가</span>
      </p>
      <p class="schedule-item__type">
        {{ item.type }}<span v-if="item.durationMinutes"> · {{ item.durationMinutes }}분</span>
      </p>
    </div>
    <div class="schedule-item__actions">
      <button class="schedule-item__drag" aria-label="순서 변경">⠿</button>
      <button class="schedule-item__remove" @click="$emit('remove', item.id)" aria-label="삭제">×</button>
    </div>
  </li>
</template>

<style scoped>
.schedule-item {
  display: flex;
  gap: var(--spacing-md);
  min-height: 64px;
}

.schedule-item__time-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 44px;
  flex-shrink: 0;
}

.schedule-item__time {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  white-space: nowrap;
}

.schedule-item__line {
  flex: 1;
  width: 2px;
  background-color: var(--color-border-light);
  margin-top: 4px;
  min-height: 24px;
}

.schedule-item__body {
  flex: 1;
  padding: var(--spacing-sm) 0;
}

.schedule-item__title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.schedule-item__type {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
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

.schedule-item__actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  flex-shrink: 0;
  padding-top: var(--spacing-sm);
}

.schedule-item__drag {
  font-size: 18px;
  color: var(--color-text-muted);
  cursor: grab;
}

.schedule-item__remove {
  font-size: 18px;
  color: var(--color-text-muted);
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.schedule-item__remove:hover {
  background-color: #fee2e2;
  color: var(--color-error);
}
</style>
