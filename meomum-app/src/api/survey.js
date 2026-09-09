import { http } from './http.js'

/** 여행 전(기대 4문항)/여행 후(몰입·교류·회상 9문항). 두 시점 문항이 달라 프론트에서 차이값을 계산하지 않는다. */
export function submitTripSurvey(tripId, surveyPhase, answers) {
  return http.post(`/api/trips/${tripId}/surveys`, { surveyPhase, answers })
}

export function getTripSurveys(tripId) {
  return http.get(`/api/trips/${tripId}/surveys`)
}
