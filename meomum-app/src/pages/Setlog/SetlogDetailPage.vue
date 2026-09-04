<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getSetlog } from '@/api/records.js'
import { getTrip } from '@/api/trips.js'
import { getPhotoLocal } from '@/utils/localPhotoStore.js'
import { downloadImage } from '@/utils/photoBooth.js'

const route = useRoute()
const router = useRouter()

const setlogId = route.params.setlogId
const setlog = ref(null)
const trip = ref(null)
const loading = ref(true)
const errorMessage = ref('')

// S3에 올라간 사진(photoUrl)을 우선 쓰고, 과거 방식(photoLocalKey)으로 저장된 옛 기록만
// 이 기기의 로컬 저장소로 폴백한다.
const photo = computed(() => setlog.value?.photoUrl || (setlog.value ? getPhotoLocal(setlog.value.photoLocalKey) : null))

onMounted(async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    setlog.value = await getSetlog(setlogId)
    if (setlog.value.tripId) {
      trip.value = await getTrip(setlog.value.tripId).catch(() => null)
    }
  } catch (error) {
    errorMessage.value = '일정 후기를 찾을 수 없어요.'
  } finally {
    loading.value = false
  }
})

function goToEdit() {
  if (!setlog.value?.tripId) return
  router.push({
    name: 'photo-booth',
    params: { tripId: setlog.value.tripId },
    query: { setlogId: setlog.value.setlogId },
  })
}

async function downloadPhoto() {
  if (!photo.value) return
  const safeTitle = (setlog.value.title || 'meomum').replace(/[\\/:*?"<>|]/g, '').trim() || 'meomum'
  try {
    await downloadImage(photo.value, `${safeTitle}-인생네컷.jpg`)
  } catch {
    errorMessage.value = '사진을 다운로드하지 못했어요.'
  }
}
</script>

<template>
  <div class="setlog-detail-page">
    <header class="setlog-detail-page__header">
      <button class="setlog-detail-page__back" @click="router.back()" aria-label="뒤로가기">←</button>
      <h1 class="setlog-detail-page__title">인생네컷</h1>
      <span style="width: 40px"></span>
    </header>

    <div v-if="loading" class="setlog-detail-page__state">불러오는 중...</div>
    <div v-else-if="errorMessage" class="setlog-detail-page__state">{{ errorMessage }}</div>

    <template v-else-if="setlog">
      <p v-if="trip?.tripTitle" class="setlog-detail-page__trip-title">{{ trip.tripTitle }}</p>

      <div class="setlog-detail-page__photo-frame">
        <img v-if="photo" :src="photo" alt="인생네컷" class="setlog-detail-page__photo" />
        <p v-else class="setlog-detail-page__photo-empty">
          이 기기에 저장된 사진을 찾을 수 없어요.<br />다른 기기에서 만든 경우 사진이 보이지 않을 수 있어요.
        </p>
      </div>

      <div class="setlog-detail-page__info">
        <div class="setlog-detail-page__info-header">
          <span v-if="setlog.mainEmotion" class="setlog-detail-page__emotion-tag">{{ setlog.mainEmotion }}</span>
          <span class="setlog-detail-page__date">{{ setlog.logDate }}</span>
        </div>
        <h2 class="setlog-detail-page__setlog-title">{{ setlog.title }}</h2>
        <p v-if="setlog.locationName" class="setlog-detail-page__location">📍 {{ setlog.locationName }}</p>
        <p v-if="setlog.memo" class="setlog-detail-page__memo">{{ setlog.memo }}</p>
      </div>

      <div class="setlog-detail-page__actions">
        <button v-if="photo" class="setlog-detail-page__action-btn" @click="downloadPhoto">⬇️ 다운로드</button>
        <button class="setlog-detail-page__action-btn" @click="goToEdit">✏️ 수정</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.setlog-detail-page {
  min-height: 100vh;
  padding-bottom: calc(var(--nav-height) + var(--spacing-2xl));
}

.setlog-detail-page__header {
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

.setlog-detail-page__back {
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
  padding: 4px 8px;
}

.setlog-detail-page__title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
}

.setlog-detail-page__state {
  padding: var(--spacing-2xl) var(--page-padding);
  text-align: center;
  color: var(--color-text-secondary);
}

.setlog-detail-page__trip-title {
  padding: var(--spacing-md) var(--page-padding) 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.setlog-detail-page__photo-frame {
  display: flex;
  justify-content: center;
  padding: var(--spacing-lg) var(--page-padding);
}

.setlog-detail-page__photo {
  max-width: 280px;
  width: 100%;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
}

.setlog-detail-page__photo-empty {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-align: center;
  line-height: 1.6;
  padding: var(--spacing-xl) var(--spacing-lg);
}

.setlog-detail-page__info {
  padding: 0 var(--page-padding);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.setlog-detail-page__info-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.setlog-detail-page__emotion-tag {
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 3px 10px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.setlog-detail-page__date {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.setlog-detail-page__setlog-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.setlog-detail-page__location {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.setlog-detail-page__memo {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
  font-style: italic;
  padding-top: var(--spacing-sm);
  margin-top: var(--spacing-xs);
  border-top: 1px solid var(--color-border-light);
}

.setlog-detail-page__actions {
  display: flex;
  justify-content: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-lg);
  padding: 0 var(--page-padding);
}

.setlog-detail-page__action-btn {
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  border-radius: var(--radius-full);
  padding: 10px 20px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  transition: opacity 0.2s;
}

.setlog-detail-page__action-btn:hover {
  opacity: 0.85;
}
</style>
