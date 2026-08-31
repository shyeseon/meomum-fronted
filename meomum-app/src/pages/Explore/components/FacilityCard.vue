<script setup>
import { useRouter } from 'vue-router'

defineProps({
  facility: { type: Object, required: true },
})

const router = useRouter()

const WELLNESS_TYPE_LABEL = {
  FOREST: '🌲 숲',
  WATER: '💧 물',
  INNER: '🧘 내면',
  ACTIVITY: '⚡ 활동',
}
</script>

<template>
  <article
    class="facility-card"
    @click="router.push({ name: 'program-detail', params: { facilityId: facility.facilityId } })"
  >
    <div
      class="facility-card__image"
      :style="facility.firstImage ? { backgroundImage: `url(${facility.firstImage})` } : {}"
    >
      <div class="facility-card__badges">
        <span v-if="facility.wellnessType" class="facility-card__theme-badge">
          {{ WELLNESS_TYPE_LABEL[facility.wellnessType] || facility.wellnessType }}
        </span>
        <span v-if="facility.govCertified" class="facility-card__top-badge">✓ 정부인증</span>
      </div>
    </div>

    <div class="facility-card__body">
      <h3 class="facility-card__name">{{ facility.facilityName }}</h3>
      <p class="facility-card__location">📍 {{ facility.baseAddr }}</p>
    </div>
  </article>
</template>

<style scoped>
.facility-card {
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: var(--color-surface);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: box-shadow 0.2s, transform 0.2s;
}

.facility-card:hover {
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.facility-card__image {
  position: relative;
  height: 190px;
  background-color: var(--color-surface-alt);
  background-size: cover;
  background-position: center;
}

.facility-card__badges {
  position: absolute;
  top: var(--spacing-md);
  left: var(--spacing-md);
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.facility-card__theme-badge {
  background-color: rgba(255, 255, 255, 0.92);
  border-radius: var(--radius-full);
  padding: 5px 12px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  backdrop-filter: blur(4px);
}

.facility-card__top-badge {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 5px 12px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.facility-card__body {
  padding: var(--spacing-md) var(--spacing-lg) var(--spacing-lg);
}

.facility-card__name {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  margin-bottom: 6px;
}

.facility-card__location {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
</style>
