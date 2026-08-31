import { http } from './http.js'

export function getWellnessTypeCheckQuestions() {
  return http.get('/api/wellness/type-check/questions')
}

/** 8문항 선택형 응답. 서버 scoring_config로만 채점하므로 optionCode만 보낸다 — 점수는 계산해서 보내지 않는다. */
export function submitWellnessTypeCheck(answers) {
  return http.post('/api/wellness/type-check', { answers })
}

export function getCurrentWellnessType() {
  return http.get('/api/wellness/type-check/current')
}

export function upsertTodayWellness(payload) {
  return http.put('/api/wellness/daily/today', payload)
}

export function getRecentWellness() {
  return http.get('/api/wellness/daily')
}
