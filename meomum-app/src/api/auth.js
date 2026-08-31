import { http } from './http.js'

/** 가입 시 필수 동의 4종 (AGENTS.md 절대 규칙). policyVersion은 백엔드와 합의된 현재 버전 문자열. */
export const REQUIRED_CONSENT_VERSION = 'v1'

export function signup({ email, password, nickname, agreeShare }) {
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

export function login(email, password) {
  return http.post('/api/auth/login', { email, password })
}

export function loginWithKakao(code, redirectUri) {
  return http.post('/api/auth/kakao', { code, redirectUri })
}

export function refresh(refreshToken) {
  return http.post('/api/auth/refresh', { refreshToken })
}

export function logout(refreshToken) {
  return http.post('/api/auth/logout', { refreshToken })
}
