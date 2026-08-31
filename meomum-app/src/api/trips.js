import { http } from './http.js'

export function createTrip({ tripTitle, regionName }) {
  return http.post('/api/trips', { tripTitle, regionName })
}

export function createTripFromProgram(programId) {
  return http.post(`/api/trips/from-program/${programId}`)
}

/** 등록된 프로그램이 없는 시설도 시설 자체를 방문 일정으로 담는다. */
export function createTripFromFacility(facilityId) {
  return http.post(`/api/trips/from-facility/${facilityId}`)
}

export function getMyTrips(status) {
  return http.get('/api/trips', { status: status || undefined })
}

export function getTrip(tripId) {
  return http.get(`/api/trips/${tripId}`)
}

export function getTimeline(tripId) {
  return http.get(`/api/trips/${tripId}/items`)
}

export function addItineraryItem(tripId, item) {
  return http.post(`/api/trips/${tripId}/items`, item)
}

export function removeItineraryItem(tripId, itineraryItemId) {
  return http.delete(`/api/trips/${tripId}/items/${itineraryItemId}`)
}

export function updateTripStatus(tripId, status) {
  return http.patch(`/api/trips/${tripId}/status`, { status })
}

export function deleteTrip(tripId) {
  return http.delete(`/api/trips/${tripId}`)
}
