// Vue 버전의 stores/authStore.js(Pinia) 포팅. Pinia 대신 zustand 사용.
// AsyncStorage가 비동기라 Pinia 버전과 달리 "앱 시작 시 hydrate() 한번 호출"이 필요하다 —
// 그 전까진 isAuthenticated가 false로 잡혀서 로그인 화면이 잠깐 보일 수 있어 hydrated 플래그로 구분한다.

import { create } from 'zustand'
import * as authApi from '../api/auth'
import { getMyProfile, type UserProfile } from '../api/users'
import { getAccessToken, getRefreshToken, setTokens, clearTokens, onUnauthorized } from '../http'

interface AuthState {
  accessToken: string | null
  user: UserProfile | null
  loading: boolean
  hydrated: boolean
  isAuthenticated: boolean
  hydrate: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  loginWithKakao: (accessToken: string) => Promise<authApi.TokenPair>
  signup: (payload: { email: string; password: string; nickname: string; agreeShare?: boolean }) => Promise<void>
  logout: () => Promise<void>
  fetchMe: () => Promise<void>
  clearSession: () => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  user: null,
  loading: false,
  hydrated: false,
  isAuthenticated: false,

  async hydrate() {
    const accessToken = await getAccessToken()
    set({ accessToken, isAuthenticated: !!accessToken })
    if (accessToken) {
      try {
        await get().fetchMe()
      } catch {
        // fetchMe 내부에서 이미 clearSession 처리함
      }
    }
    set({ hydrated: true })
  },

  async login(email, password) {
    set({ loading: true })
    try {
      const tokens = await authApi.login(email, password)
      await setTokens(tokens)
      set({ accessToken: tokens.accessToken, isAuthenticated: true })
      await get().fetchMe()
    } finally {
      set({ loading: false })
    }
  },

  async loginWithKakao(accessToken) {
    set({ loading: true })
    try {
      const tokens = await authApi.loginWithKakao(accessToken)
      await setTokens(tokens)
      set({ accessToken: tokens.accessToken, isAuthenticated: true })
      await get().fetchMe()
      return tokens
    } finally {
      set({ loading: false })
    }
  },

  async signup(payload) {
    set({ loading: true })
    try {
      await authApi.signup(payload)
      await get().login(payload.email, payload.password)
    } finally {
      set({ loading: false })
    }
  },

  async logout() {
    const refreshToken = await getRefreshToken()
    try {
      if (refreshToken) await authApi.logout(refreshToken)
    } catch {
      // 서버 로그아웃이 실패해도 클라이언트 토큰은 지운다.
    }
    get().clearSession()
  },

  /** 서버 호출 없이 로컬 토큰/사용자 정보만 지운다. */
  clearSession() {
    clearTokens()
    set({ accessToken: null, user: null, isAuthenticated: false })
  },

  async fetchMe() {
    if (!get().accessToken) return
    try {
      const user = await getMyProfile()
      set({ user })
    } catch (error) {
      get().clearSession()
      throw error
    }
  },
}))

// http.ts가 401을 만나 토큰을 지웠을 때, 스토어 상태도 같이 정리한다.
onUnauthorized(() => useAuthStore.getState().clearSession())
