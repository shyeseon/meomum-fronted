// 공통 fetch 래퍼. 백엔드 ApiResponse({ success, data, error }) 포맷을 언랩하고,
// 401 응답 시 refresh token으로 한 번 재시도한다. AGENTS.md: 사진 바이너리는 절대 보내지 않는다
// (여기 클라이언트는 그런 요청 자체를 만들지 않는다 — photoLocalKey만 문자열로 실어 보낸다).

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

const ACCESS_TOKEN_KEY = 'mumeom_access_token'
const REFRESH_TOKEN_KEY = 'mumeom_refresh_token'

export class ApiError extends Error {
  constructor(message, { code, status } = {}) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

async function safeJson(res) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function buildUrl(path, params) {
  const url = new URL(path, BASE_URL)
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value)
      }
    }
  }
  return url
}

let refreshPromise = null

/** 리프레시 토큰으로 새 토큰 쌍을 받는다. 동시에 여러 요청이 401을 맞아도 refresh는 한 번만 나간다. */
function refreshTokens() {
  if (refreshPromise) return refreshPromise

  const refreshToken = getRefreshToken()
  if (!refreshToken) return Promise.resolve(false)

  refreshPromise = fetch(new URL('/api/auth/refresh', BASE_URL), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })
    .then(async (res) => {
      const payload = await safeJson(res)
      if (!res.ok || !payload?.success) return false
      setTokens(payload.data)
      return true
    })
    .catch(() => false)
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

/**
 * @param {string} path - '/api/...' 형태의 경로
 * @param {object} options
 * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} [options.method]
 * @param {object} [options.body]
 * @param {object} [options.params] - 쿼리 파라미터
 * @param {boolean} [options.auth] - Authorization 헤더 첨부 여부 (기본 true)
 */
export async function request(path, { method = 'GET', body, params, auth = true } = {}) {
  const url = buildUrl(path, params)
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    const token = getAccessToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const doFetch = () => fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined })

  let res = await doFetch()

  if (res.status === 401 && auth && getRefreshToken()) {
    const refreshed = await refreshTokens()
    if (refreshed) {
      headers.Authorization = `Bearer ${getAccessToken()}`
      res = await doFetch()
    }
  }

  const payload = await safeJson(res)

  if (!res.ok || payload?.success === false) {
    if (res.status === 401) {
      clearTokens()
      window.dispatchEvent(new CustomEvent('mumeom:unauthorized'))
    }
    const message = payload?.error?.message || `요청을 처리하지 못했어요. (${res.status})`
    throw new ApiError(message, { code: payload?.error?.code, status: res.status })
  }

  return payload?.data
}

export const http = {
  get: (path, params) => request(path, { method: 'GET', params }),
  post: (path, body, params) => request(path, { method: 'POST', body, params }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path, params) => request(path, { method: 'DELETE', params }),
}
