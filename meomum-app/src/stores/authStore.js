import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '@/api/auth.js'
import { getMyProfile } from '@/api/users.js'
import { getAccessToken, setTokens, clearTokens, getRefreshToken } from '@/api/http.js'

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref(getAccessToken())
  const user = ref(null)
  const loading = ref(false)

  const isAuthenticated = computed(() => !!accessToken.value)

  async function login(email, password) {
    loading.value = true
    try {
      const tokens = await authApi.login(email, password)
      setTokens(tokens)
      accessToken.value = tokens.accessToken
      await fetchMe()
    } finally {
      loading.value = false
    }
  }

  async function loginWithKakao(code, redirectUri) {
    loading.value = true
    try {
      const tokens = await authApi.loginWithKakao(code, redirectUri)
      setTokens(tokens)
      accessToken.value = tokens.accessToken
      await fetchMe()
      return tokens
    } finally {
      loading.value = false
    }
  }

  async function signup(payload) {
    loading.value = true
    try {
      await authApi.signup(payload)
      await login(payload.email, payload.password)
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    const refreshToken = getRefreshToken()
    try {
      if (refreshToken) await authApi.logout(refreshToken)
    } catch {
      // 서버 로그아웃이 실패해도 클라이언트 토큰은 지운다.
    }
    clearSession()
  }

  /** 서버 호출 없이 로컬 토큰/사용자 정보만 지운다. 만료된 토큰이 남아 로그인된 것처럼 보이는 상태를 막기 위해 사용. */
  function clearSession() {
    clearTokens()
    accessToken.value = null
    user.value = null
  }

  async function fetchMe() {
    if (!accessToken.value) return
    try {
      user.value = await getMyProfile()
    } catch (error) {
      // 토큰이 만료·손상됐거나 서버 응답이 실패한 경우. 그대로 두면 로그인 상태로 오인되어
      // 헤더가 로그인/회원가입 버튼도, 사용자명도 못 보여주는 빈 화면이 되므로 세션을 정리한다.
      clearSession()
      throw error
    }
  }

  // 다른 탭/새로고침에서 401을 만나면 http.js가 이 이벤트를 쏜다.
  window.addEventListener('mumeom:unauthorized', clearSession)

  return { accessToken, user, loading, isAuthenticated, login, loginWithKakao, signup, logout, fetchMe }
})
