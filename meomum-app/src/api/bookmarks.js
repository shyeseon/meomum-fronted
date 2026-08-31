import { http } from './http.js'

export function getMyBookmarks() {
  return http.get('/api/bookmarks')
}

export function addBookmark(targetType, targetId) {
  return http.post('/api/bookmarks', { targetType, targetId })
}

export function removeBookmark(targetType, targetId) {
  return http.delete('/api/bookmarks', { targetType, targetId })
}
