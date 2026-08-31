import { http } from './http.js'

export function getMyProfile() {
  return http.get('/api/users/me')
}

export function updateMyProfile({ nickname, bio, homeRegionCd }) {
  return http.patch('/api/users/me', { nickname, bio, homeRegionCd })
}

export function withdraw() {
  return http.delete('/api/users/me')
}
