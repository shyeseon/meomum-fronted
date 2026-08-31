// 카카오 로그인(Authorization Code Grant) 관련 유틸.
// SDK 없이 순수 리다이렉트 방식으로 처리한다 — 프론트가 카카오 인가 페이지로 보냈다가,
// 카카오가 다시 우리 redirect_uri로 code를 실어 돌려보내면 그 code를 백엔드로 넘겨 토큰을 받는다.

const AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize'

/** 카카오 개발자 콘솔의 "REST API 키". 인가 요청의 client_id로 쓰인다(비밀값 아님). */
export const KAKAO_REST_API_KEY = import.meta.env.VITE_KAKAO_REST_API_KEY || ''

/**
 * 카카오 콘솔에 Redirect URI로 등록해야 하는 값과 정확히 같아야 한다.
 * 지정 안 하면 현재 origin 기준으로 만든다 — 로컬/스테이징/운영마다 콘솔에 각각 등록해야 함.
 */
export const KAKAO_REDIRECT_URI =
  import.meta.env.VITE_KAKAO_REDIRECT_URI || `${window.location.origin}/auth/kakao/callback`

/** 카카오 인가 페이지 URL을 만든다. state에 로그인 후 돌아갈 경로를 실어 왕복시킨다. */
export function buildKakaoAuthorizeUrl(state) {
  const params = new URLSearchParams({
    client_id: KAKAO_REST_API_KEY,
    redirect_uri: KAKAO_REDIRECT_URI,
    response_type: 'code',
  })
  if (state) params.set('state', state)
  return `${AUTHORIZE_URL}?${params.toString()}`
}

/** 로그인 버튼 클릭 시 호출 — 카카오 인가 페이지로 이동한다. */
export function redirectToKakaoLogin(state) {
  window.location.href = buildKakaoAuthorizeUrl(state)
}
