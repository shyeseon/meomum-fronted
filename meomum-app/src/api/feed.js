import { http } from './http.js'

export function getFeed({ wellnessType, page = 0, size = 20 } = {}) {
  return http.get('/api/feed', { wellnessType: wellnessType || undefined, page, size })
}

/** 최근 7일 내 가장 큰 회복 변화 1건. 없으면 null. */
export function getWeeklyBest() {
  return http.get('/api/feed/weekly-best')
}

/** 내가 이 여행을 이미 공유했는지. 없으면 data가 null. */
export function getMyShare(tripId) {
  return http.get(`/api/feed/trips/${tripId}/share`)
}

/** { shareId }를 반환한다 — 이어서 공유 취소하려면 이 shareId를 unshare()에 넘긴다. */
export function shareTrip(tripId, reviewText) {
  return http.post(`/api/feed/trips/${tripId}/share`, { reviewText })
}

export function unshare(shareId) {
  return http.delete(`/api/feed/${shareId}`)
}

export function reportShare(shareId, reasonCode, reasonText) {
  return http.post(`/api/feed/${shareId}/report`, { reasonCode, reasonText })
}
