import { http } from './http.js'

/** 202 Accepted — 워커가 비동기로 생성한다. jobId로 상태를 폴링하지 않고, 완료 후 getReport로 조회한다. */
export function requestReportGeneration(tripId) {
  return http.post(`/api/trips/${tripId}/reports`)
}

/** 아직 생성되지 않았으면 404(NOT_FOUND)를 던진다 — 호출부에서 잡아서 "생성 중" 화면을 보여준다. */
export function getReport(tripId) {
  return http.get(`/api/trips/${tripId}/reports`)
}
