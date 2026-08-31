import { http } from './http.js'

export function getProgram(programId) {
  return http.get(`/api/programs/${programId}`)
}

export function getProgramsByFacility(facilityId) {
  return http.get('/api/programs', { facilityId })
}

/** facilityId(이미 일정에 담은 프로그램의 시설) 기준 반경 내(3km, 부족하면 5km) 다른 프로그램을 거리순으로 준다. */
export function getNearbyPrograms(facilityId) {
  return http.get('/api/programs/nearby', { facilityId })
}
