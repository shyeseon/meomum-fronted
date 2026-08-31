import { http } from './http.js'

/** 규칙 기반 추천. 웰니스 유형 검사 결과가 없으면 404를 던진다 — 호출부에서 검사 화면으로 안내한다. */
export function getRecommendations(size = 10) {
  return http.get('/api/recommendations', { size })
}
