import { http } from '../http'

/** 가입 시 필수 동의 4종 (AGENTS.md 절대 규칙). policyVersion은 백엔드와 합의된 현재 버전 문자열. */
export const REQUIRED_CONSENT_VERSION = 'v1'

export interface TokenPair {
  accessToken: string
  refreshToken: string
}

export function signup({
  email,
  password,
  nickname,
  agreeShare,
}: {
  email: string
  password: string
  nickname: string
  agreeShare?: boolean
}) {
  const consents = [
    { consentType: 'TERMS', policyVersion: REQUIRED_CONSENT_VERSION, agreed: true },
    { consentType: 'PRIVACY', policyVersion: REQUIRED_CONSENT_VERSION, agreed: true },
    { consentType: 'SENSITIVE_HEALTH', policyVersion: REQUIRED_CONSENT_VERSION, agreed: true },
    { consentType: 'AI_PROCESSING', policyVersion: REQUIRED_CONSENT_VERSION, agreed: true },
  ]
  if (agreeShare) {
    consents.push({ consentType: 'SHARE', policyVersion: REQUIRED_CONSENT_VERSION, agreed: true })
  }
  return http.post('/api/auth/signup', { email, password, nickname, consents })
}

export function login(email: string, password: string) {
  return http.post<TokenPair>('/api/auth/login', { email, password })
}

/** accessToken은 카카오 SDK(@react-native-seoul/kakao-login)의 앱 전환 로그인으로 이미 발급받은 값. */
export function loginWithKakao(accessToken: string) {
  return http.post<TokenPair>('/api/auth/kakao/token', { accessToken })
}

export function refresh(refreshToken: string) {
  return http.post<TokenPair>('/api/auth/refresh', { refreshToken })
}

export function logout(refreshToken: string) {
  return http.post('/api/auth/logout', { refreshToken })
}
