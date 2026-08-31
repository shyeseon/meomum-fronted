<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getTrip } from '@/api/trips.js'
import { createSetlog, getSetlog, updateSetlog, getSetlogPhotoUploadUrl, uploadToPresignedUrl } from '@/api/records.js'
import { ApiError } from '@/api/http.js'
import {
  readFileAsCompressedDataUrl,
  composeFrame,
  getLayouts,
  getDefaultLayout,
  downloadDataUrl,
  dataUrlToBlob,
} from '@/utils/photoBooth.js'
// 컷 수/배치 등 "다시 골라 수정"을 위한 원본 낱장 사진만 기기 로컬에 남겨둔다.
// 합성이 끝난 최종 인생네컷 이미지는 S3에 올라가므로 로컬 저장소를 거치지 않는다.
import { getPhotoCutCount, getPhotoLayoutId, getPhotoSources } from '@/utils/localPhotoStore.js'

const route = useRoute()
const router = useRouter()

const tripId = route.params.tripId
// 일정 후기 상세에서 "수정"으로 들어오면 setlogId가 쿼리에 실려온다 — 이때는 새로 만들지 않고 덮어쓴다.
const editingSetlogId = route.query.setlogId || null
const isEditing = computed(() => !!editingSetlogId)

const trip = ref(null)
const loading = ref(true)
const errorMessage = ref('')
const submitting = ref(false)

const CUT_COUNTS = [2, 3, 4, 5, 6]
const cutCount = ref(4)
const layoutId = ref(getDefaultLayout(cutCount.value).id)
const availableLayouts = computed(() => getLayouts(cutCount.value))
const currentLayout = computed(
  () => availableLayouts.value.find((l) => l.id === layoutId.value) || availableLayouts.value[0],
)

// 컷 수만큼의 칸 - 각 칸에 사용자가 고른 사진의 dataURL을 담는다. layout.cells와 같은 순서다.
const slots = ref(Array(cutCount.value).fill(null))
const previewUrl = ref('')
const composing = ref(false)

const title = ref('')
const memo = ref('')
const EMOTIONS = ['평온', '설렘', '힐링', '행복', '뿌듯']
const mainEmotion = ref('')

const filledCount = computed(() => slots.value.filter(Boolean).length)
const canSave = computed(() => filledCount.value > 0 && title.value.trim() && !submitting.value)

function selectCutCount(count) {
  if (cutCount.value === count) return
  cutCount.value = count
  // 기존에 고른 사진은 최대한 유지하고, 칸 개수만 늘리거나 줄인다.
  const next = Array(count).fill(null)
  for (let i = 0; i < Math.min(count, slots.value.length); i += 1) next[i] = slots.value[i]
  slots.value = next
  layoutId.value = getDefaultLayout(count).id
}

function selectLayout(id) {
  layoutId.value = id
}

async function loadTrip() {
  loading.value = true
  errorMessage.value = ''
  try {
    trip.value = await getTrip(tripId)
    title.value = `${trip.value?.tripTitle || '우리의 여행'} 인생네컷`

    if (isEditing.value) {
      const existing = await getSetlog(editingSetlogId)
      title.value = existing.title || title.value
      memo.value = existing.memo || ''
      mainEmotion.value = existing.mainEmotion || ''

      // 원본 낱장 사진은 기기 로컬에만 있었다(과거 방식) — 같은 기기에서 만든 기록만 다시 채워진다.
      // 새로 S3에 올라간 기록은 최종 합성 이미지만 남아있어 사진을 다시 골라야 한다.
      const sources = getPhotoSources(existing.photoLocalKey)
      const savedCutCount = getPhotoCutCount(existing.photoLocalKey)
      const savedLayoutId = getPhotoLayoutId(existing.photoLocalKey)
      if (sources && savedCutCount) {
        cutCount.value = savedCutCount
        const layouts = getLayouts(savedCutCount)
        layoutId.value = layouts.some((l) => l.id === savedLayoutId) ? savedLayoutId : layouts[0].id
        slots.value = Array.from({ length: savedCutCount }, (_, i) => sources[i] || null)
      } else {
        errorMessage.value = '이 기기에 저장된 원본 사진이 없어 사진은 새로 골라야 해요.'
      }
    }
  } catch (error) {
    errorMessage.value = isEditing.value ? '일정 후기 정보를 불러오지 못했어요.' : '여행 정보를 불러오지 못했어요.'
  } finally {
    loading.value = false
  }
}

onMounted(loadTrip)

function pickSlot(index) {
  const input = document.getElementById(`photo-booth-input-${index}`)
  input?.click()
}

async function onFileChange(index, event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    errorMessage.value = '이미지 파일만 선택할 수 있어요.'
    return
  }
  errorMessage.value = ''
  slots.value[index] = await readFileAsCompressedDataUrl(file)
}

function clearSlot(index) {
  slots.value[index] = null
}

function downloadPreview() {
  if (!previewUrl.value) return
  const safeTitle = (title.value || 'meomum').replace(/[\\/:*?"<>|]/g, '').trim() || 'meomum'
  downloadDataUrl(previewUrl.value, `${safeTitle}-인생네컷.jpg`)
}

async function updatePreview() {
  if (!filledCount.value) {
    previewUrl.value = ''
    return
  }
  composing.value = true
  try {
    const dateLabel = trip.value?.startDate
      ? `${trip.value.startDate} ~ ${trip.value.endDate || trip.value.startDate}`
      : new Date().toLocaleDateString('ko-KR')
    previewUrl.value = await composeFrame(slots.value, currentLayout.value, { label: 'meomum', dateLabel })
  } finally {
    composing.value = false
  }
}

watch([slots, layoutId], updatePreview, { deep: true })

async function saveAsSetlog() {
  if (!canSave.value) return
  submitting.value = true
  errorMessage.value = ''
  try {
    if (!previewUrl.value) await updatePreview()

    // 완성된 인생네컷 한 장만 S3에 올린다 — presigned URL을 받아 우리 서버를 거치지 않고 바로 PUT.
    const contentType = 'image/jpeg'
    const { uploadUrl, objectKey } = await getSetlogPhotoUploadUrl(contentType)
    const blob = await dataUrlToBlob(previewUrl.value)
    await uploadToPresignedUrl(uploadUrl, blob, contentType)

    const payload = {
      tripId,
      title: title.value.trim(),
      memo: memo.value.trim() || undefined,
      mainEmotion: mainEmotion.value || undefined,
      locationName: trip.value?.regionName || undefined,
      logDate: new Date().toISOString().slice(0, 10),
      photoObjectKey: objectKey,
    }

    if (isEditing.value) {
      await updateSetlog(editingSetlogId, payload)
      router.push({ name: 'setlog-detail', params: { setlogId: editingSetlogId } })
    } else {
      await createSetlog(payload)
      router.push({ name: 'my-page', query: { tab: 'setlogs' } })
    }
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '일정 후기로 저장하지 못했어요.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="photo-booth-page">
    <header class="photo-booth-page__header">
      <button class="photo-booth-page__back" @click="router.back()" aria-label="뒤로가기">←</button>
      <h1 class="photo-booth-page__title">{{ isEditing ? '인생네컷 수정하기' : '인생네컷 만들기' }}</h1>
      <span style="width: 40px"></span>
    </header>

    <div v-if="loading" class="photo-booth-page__state">불러오는 중...</div>

    <template v-else>
      <p class="photo-booth-page__desc">
        여행에서 남긴 사진 2~6장으로 인생네컷을 만들어 일정 후기에 담아보세요.
      </p>

      <!-- 컷 수 선택 -->
      <div class="photo-booth-page__cut-tabs">
        <button
          v-for="count in CUT_COUNTS"
          :key="count"
          type="button"
          class="photo-booth-page__cut-tab"
          :class="{ 'photo-booth-page__cut-tab--active': cutCount === count }"
          @click="selectCutCount(count)"
        >
          {{ count }}컷
        </button>
      </div>

      <!-- 같은 컷 수에서 고를 수 있는 배치 -->
      <div class="photo-booth-page__layout-picker">
        <button
          v-for="layout in availableLayouts"
          :key="layout.id"
          type="button"
          class="photo-booth-page__layout-option"
          :class="{ 'photo-booth-page__layout-option--active': layoutId === layout.id }"
          @click="selectLayout(layout.id)"
        >
          <span
            class="photo-booth-page__layout-thumb"
            :style="{ aspectRatio: `1 / ${layout.aspect}` }"
          >
            <span
              v-for="(cell, i) in layout.cells"
              :key="i"
              class="photo-booth-page__layout-cell"
              :style="{
                left: `${cell[0] * 100}%`,
                top: `${cell[1] * 100}%`,
                width: `${cell[2] * 100}%`,
                height: `${cell[3] * 100}%`,
              }"
            ></span>
          </span>
          <span class="photo-booth-page__layout-label">{{ layout.label }}</span>
        </button>
      </div>

      <div class="photo-booth-page__layout">
        <!-- 선택한 배치대로 배열된 사진 선택 칸 -->
        <div
          class="photo-booth-page__slots"
          :style="{ aspectRatio: `1 / ${currentLayout.aspect}` }"
        >
          <button
            v-for="(cell, index) in currentLayout.cells"
            :key="index"
            type="button"
            class="photo-booth-page__slot"
            :class="{ 'photo-booth-page__slot--filled': slots[index] }"
            :style="{
              left: `${cell[0] * 100}%`,
              top: `${cell[1] * 100}%`,
              width: `${cell[2] * 100}%`,
              height: `${cell[3] * 100}%`,
              backgroundImage: slots[index] ? `url(${slots[index]})` : 'none',
            }"
            @click="pickSlot(index)"
          >
            <span v-if="!slots[index]" class="photo-booth-page__slot-plus">+</span>
            <button
              v-else
              type="button"
              class="photo-booth-page__slot-remove"
              aria-label="사진 지우기"
              @click.stop="clearSlot(index)"
            >
              ×
            </button>
            <input
              :id="`photo-booth-input-${index}`"
              type="file"
              accept="image/*"
              class="photo-booth-page__file-input"
              @change="onFileChange(index, $event)"
              @click.stop
            />
          </button>
        </div>

        <!-- 합성 미리보기 -->
        <div class="photo-booth-page__preview">
          <p class="photo-booth-page__preview-label">미리보기</p>
          <div class="photo-booth-page__preview-frame">
            <img v-if="previewUrl" :src="previewUrl" alt="인생네컷 미리보기" class="photo-booth-page__preview-img" />
            <p v-else class="photo-booth-page__preview-empty">사진을 선택하면<br />미리보기가 표시돼요</p>
          </div>
          <button v-if="previewUrl" type="button" class="photo-booth-page__download-btn" @click="downloadPreview">
            ⬇️ 다운로드
          </button>
        </div>
      </div>

      <!-- 일정 후기 정보 -->
      <div class="photo-booth-page__form">
        <label class="photo-booth-page__field">
          <span class="photo-booth-page__field-label">제목</span>
          <input v-model="title" class="photo-booth-page__input" placeholder="일정 후기 제목" />
        </label>

        <div class="photo-booth-page__field">
          <span class="photo-booth-page__field-label">오늘의 감정</span>
          <div class="photo-booth-page__emotions">
            <button
              v-for="emotion in EMOTIONS"
              :key="emotion"
              type="button"
              class="photo-booth-page__emotion-chip"
              :class="{ 'photo-booth-page__emotion-chip--active': mainEmotion === emotion }"
              @click="mainEmotion = mainEmotion === emotion ? '' : emotion"
            >
              {{ emotion }}
            </button>
          </div>
        </div>

        <label class="photo-booth-page__field">
          <span class="photo-booth-page__field-label">메모</span>
          <textarea v-model="memo" class="photo-booth-page__textarea" rows="3" placeholder="이번 여행에서 남기고 싶은 한마디"></textarea>
        </label>
      </div>

      <p v-if="errorMessage" class="photo-booth-page__error">{{ errorMessage }}</p>
    </template>

    <footer class="photo-booth-page__footer">
      <button class="photo-booth-page__save-btn" :disabled="!canSave || composing" @click="saveAsSetlog">
        {{ submitting ? '저장하는 중...' : isEditing ? '수정 저장하기' : '일정 후기로 저장하기' }}
      </button>
    </footer>
  </div>
</template>

<style scoped>
.photo-booth-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-bottom: 100px;
}

.photo-booth-page__state {
  padding: var(--spacing-xl) var(--page-padding);
  text-align: center;
  color: var(--color-text-secondary);
}

.photo-booth-page__header {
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

.photo-booth-page__back {
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
  padding: 4px 8px;
}

.photo-booth-page__title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
}

.photo-booth-page__desc {
  padding: var(--spacing-md) var(--page-padding) 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.photo-booth-page__cut-tabs {
  display: flex;
  gap: var(--spacing-xs);
  padding: var(--spacing-md) var(--page-padding) 0;
}

.photo-booth-page__cut-tab {
  flex: 1;
  padding: 9px 0;
  border-radius: var(--radius-full);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  border: 1.5px solid var(--color-border);
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.photo-booth-page__cut-tab--active {
  background-color: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
}

.photo-booth-page__layout-picker {
  display: flex;
  gap: var(--spacing-sm);
  overflow-x: auto;
  padding: var(--spacing-md) var(--page-padding) 0;
}

.photo-booth-page__layout-option {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 64px;
}

.photo-booth-page__layout-thumb {
  position: relative;
  display: block;
  width: 52px;
  border: 1.5px solid var(--color-border);
  border-radius: 6px;
  background-color: var(--color-surface-alt);
  overflow: hidden;
  transition: border-color 0.2s;
}

.photo-booth-page__layout-option--active .photo-booth-page__layout-thumb {
  border-color: var(--color-primary);
  border-width: 2px;
}

.photo-booth-page__layout-cell {
  position: absolute;
  background-color: var(--color-primary-subtle);
  outline: 1px solid var(--color-surface);
}

.photo-booth-page__layout-label {
  font-size: 10px;
  line-height: 1.3;
  color: var(--color-text-muted);
  text-align: center;
}

.photo-booth-page__layout-option--active .photo-booth-page__layout-label {
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
}

.photo-booth-page__layout {
  display: flex;
  gap: var(--spacing-md);
  padding: var(--spacing-lg) var(--page-padding);
}

.photo-booth-page__slots {
  position: relative;
  flex: 1;
  border-radius: var(--radius-md);
  background-color: var(--color-surface-alt);
}

.photo-booth-page__slot {
  position: absolute;
  border: 1.5px dashed var(--color-border);
  border-radius: 4px;
  background-color: var(--color-surface-alt);
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  transition: border-color 0.2s;
}

.photo-booth-page__slot:hover {
  border-color: var(--color-primary);
}

.photo-booth-page__slot--filled {
  border-style: solid;
  border-color: var(--color-border-light);
}

.photo-booth-page__slot-plus {
  font-size: 28px;
  color: var(--color-text-muted);
}

.photo-booth-page__slot-remove {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.photo-booth-page__file-input {
  display: none;
}

.photo-booth-page__preview {
  flex: 0 0 110px;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.photo-booth-page__preview-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-align: center;
}

.photo-booth-page__preview-frame {
  flex: 1;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
  background-color: var(--color-surface);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 220px;
  box-shadow: var(--shadow-sm);
}

.photo-booth-page__preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-booth-page__preview-empty {
  font-size: 11px;
  line-height: 1.5;
  color: var(--color-text-muted);
  text-align: center;
  padding: var(--spacing-sm);
}

.photo-booth-page__download-btn {
  width: 100%;
  margin-top: var(--spacing-xs);
  padding: 6px 0;
  border-radius: var(--radius-full);
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  transition: opacity 0.2s;
}

.photo-booth-page__download-btn:hover {
  opacity: 0.8;
}

.photo-booth-page__form {
  padding: 0 var(--page-padding);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.photo-booth-page__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.photo-booth-page__field-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.photo-booth-page__input,
.photo-booth-page__textarea {
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  font-size: var(--font-size-base);
  font-family: inherit;
}

.photo-booth-page__textarea {
  resize: vertical;
}

.photo-booth-page__emotions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
}

.photo-booth-page__emotion-chip {
  padding: 8px 14px;
  border-radius: var(--radius-full);
  border: 1.5px solid var(--color-border);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  transition: all 0.2s;
}

.photo-booth-page__emotion-chip--active {
  background-color: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.photo-booth-page__error {
  font-size: var(--font-size-sm);
  color: var(--color-error);
  padding: var(--spacing-sm) var(--page-padding) 0;
}

.photo-booth-page__footer {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: var(--page-max-width);
  padding: var(--spacing-md) var(--page-padding);
  background-color: var(--color-surface);
  border-top: 1px solid var(--color-border-light);
  z-index: 50;
}

.photo-booth-page__save-btn {
  width: 100%;
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 14px;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  transition: background-color 0.2s;
}

.photo-booth-page__save-btn:disabled {
  opacity: 0.6;
}

.photo-booth-page__save-btn:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}
</style>
