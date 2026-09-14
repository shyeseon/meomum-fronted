// 카카오 로그인 — 네이티브 SDK(@react-native-seoul/kakao-login) 버전.
// 예전엔 expo-web-browser로 카카오 인가 페이지를 열고 code를 받아오는 방식이었지만,
// 네이티브 앱에선 카카오톡이 깔려있으면 앱 전환으로, 없으면 카카오계정 웹 로그인으로 자동 대체돼
// 바로 액세스 토큰을 발급받는다(login()). redirect_uri/code 왕복이 필요 없다.
// 발급받은 액세스 토큰은 그대로 백엔드(/api/auth/kakao/token)로 넘겨 로그인을 완료한다.

import { login as kakaoNativeLogin } from '@react-native-seoul/kakao-login'

/** 카카오 인증(앱 전환 또는 카카오계정 웹 로그인)을 띄우고 액세스 토큰을 반환한다. 사용자가 취소하면 null. */
export async function loginWithKakaoNative(): Promise<string | null> {
  try {
    const token = await kakaoNativeLogin()
    return token.accessToken
  } catch (error: any) {
    // 사용자가 로그인 창을 취소한 경우도 SDK가 예외로 던진다 — 이건 에러가 아니라 취소로 취급한다.
    if (error?.code === 'E_CANCELLED_OPERATION') return null
    throw error
  }
}
