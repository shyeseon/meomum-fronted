import { http } from './http.js'

/**
 * 법정동 시도코드. TourAPI/facilities.ldong_regn_cd와 일치해야 한다.
 * '강원특별자치도' 개편 이후 코드(51)로 확인됨 (2026-08 실데이터 기준).
 */
export const REGION_CODES = [
  { code: '', name: '전체' },
  { code: '11', name: '서울' },
  { code: '26', name: '부산' },
  { code: '27', name: '대구' },
  { code: '28', name: '인천' },
  { code: '29', name: '광주' },
  { code: '30', name: '대전' },
  { code: '31', name: '울산' },
  { code: '36', name: '세종' },
  { code: '41', name: '경기' },
  { code: '51', name: '강원' },
  { code: '43', name: '충북' },
  { code: '44', name: '충남' },
  { code: '52', name: '전북' },
  { code: '46', name: '전남' },
  { code: '47', name: '경북' },
  { code: '48', name: '경남' },
  { code: '50', name: '제주' },
]

export function searchFacilities({ regionCode, page = 0, size = 20 } = {}) {
  return http.get('/api/facilities', { regionCode: regionCode || undefined, page, size })
}

export function getFacility(facilityId) {
  return http.get(`/api/facilities/${facilityId}`)
}

/** category: 'RESTAURANT'(맛집) | 'TOUR_SPOT'(관광지). radius 단위: m. */
export function getNearbyPlaces(facilityId, category, radius = 10000) {
  return http.get(`/api/facilities/${facilityId}/nearby`, { category, radius })
}
