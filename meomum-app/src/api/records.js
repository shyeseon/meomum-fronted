import { http } from './http.js'

/** 코스(일정 항목) 단위 전/후 4축 기록. photoLocalKey는 기기 발급 키 문자열만 보낸다 — 사진 자체는 절대 전송하지 않는다. */
export function recordCourse(tripId, itineraryItemId, scores) {
  return http.post(`/api/trips/${tripId}/items/${itineraryItemId}/records`, scores)
}

export function getCourseRecords(tripId, itineraryItemId) {
  return http.get(`/api/trips/${tripId}/items/${itineraryItemId}/records`)
}

/** 여행 전체 단위 전/후 4축 기록. */
export function recordTrip(tripId, scores) {
  return http.post(`/api/trips/${tripId}/records`, scores)
}

/**
 * 일정 후기(셋로그) 사진을 올릴 presigned S3 URL을 발급받는다.
 * { uploadUrl, objectKey, photoUrl } — uploadUrl에 PUT하고 나면 objectKey를 createSetlog/updateSetlog의
 * photoObjectKey로 실어 보낸다. 사진 바이너리는 이 API(백엔드)를 거치지 않고 S3로 바로 올라간다.
 */
export function getSetlogPhotoUploadUrl(contentType = 'image/jpeg') {
  return http.post('/api/setlogs/photo-upload-url', undefined, { contentType })
}

/** presigned URL로 사진 Blob을 S3에 직접 PUT한다 — 우리 백엔드 API를 거치지 않는다. */
export async function uploadToPresignedUrl(uploadUrl, blob, contentType) {
  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: blob,
  })
  if (!res.ok) {
    throw new Error(`사진 업로드에 실패했어요. (${res.status})`)
  }
}

export function createSetlog(payload) {
  return http.post('/api/setlogs', payload)
}

export function getMySetlogs(limit = 50) {
  return http.get('/api/setlogs', { limit })
}

export function getSetlog(setlogId) {
  return http.get(`/api/setlogs/${setlogId}`)
}

export function updateSetlog(setlogId, payload) {
  return http.put(`/api/setlogs/${setlogId}`, payload)
}
