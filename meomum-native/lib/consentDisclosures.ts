// Vue 버전(src/constants/consentDisclosures.js)의 RN 포팅.
// 개인정보 수집 전 고지 내용 — 행정자치부 "개인정보 수집 최소화 가이드라인"(2016.11) 예시 서식을 따른다.
// 각 동의 항목마다 i) 수집목적 ii) 수집항목 iii) 보유기간 iv) 동의 거부 권리와 거부 시 불이익을 구체적으로 명시해야 한다.

export interface ConsentDisclosureItem {
  name: string
  note?: string
}

export interface ConsentDisclosure {
  title: string
  required: boolean
  purpose: string
  items: ConsentDisclosureItem[]
  retention: string
  basis: string
  refusalNote: string
}

export const CONSENT_DISCLOSURES: Record<string, ConsentDisclosure> = {
  TERMS: {
    title: '이용약관 동의',
    required: true,
    purpose: '머뭄 서비스 이용계약의 체결 및 이행',
    items: [{ name: '이용약관 동의 여부', note: '개인정보 항목은 아니며, 서비스 이용계약의 성립 사실만 기록합니다.' }],
    retention: '회원 탈퇴 시까지',
    basis: '이용계약 체결·이행(개인정보 보호법 제15조 제1항 제4호)',
    refusalNote: '동의를 거부하실 권리가 있으나, 동의하지 않으실 경우 회원가입이 불가합니다.',
  },
  PRIVACY: {
    title: '개인정보 수집·이용 동의',
    required: true,
    purpose: '회원 식별 및 로그인, 회원제 서비스 제공, 부정이용 방지, 고객 문의 대응',
    items: [
      { name: '이메일', note: '아이디 겸 로그인·고객 문의 응대용' },
      { name: '비밀번호', note: '암호화하여 저장하며 평문으로 보관하지 않음' },
      { name: '닉네임', note: '기록·리포트 화면에 표시' },
    ],
    retention: '회원 탈퇴 시까지 (탈퇴 즉시 파기, 관계 법령상 보존 의무가 있는 항목은 해당 기간까지)',
    basis: '이용계약 체결·이행(개인정보 보호법 제15조 제1항 제4호)',
    refusalNote: '동의를 거부하실 권리가 있으나, 동의하지 않으실 경우 회원가입이 불가합니다.',
  },
  SENSITIVE_HEALTH: {
    title: '건강정보(회복 상태) 수집·이용 동의',
    required: true,
    purpose: '웰니스 성향(유형) 분석, 일정 전·후 회복 상태 기록 및 비교, 맞춤 리포트 제공',
    items: [
      { name: '웰니스 성향 설문 응답 및 유형·영역별 점수', note: '숲·물·내면·활동 4개 성향 점수' },
      { name: '셋로그 회복 지표 점수', note: '신체이완·마음안정·활력·회복감 4개 지표(전/후)' },
      { name: '주요 감정 태그', note: '기록 시 선택한 감정 키워드' },
    ],
    retention: '회원 탈퇴 시까지 (탈퇴 즉시 파기)',
    basis: '민감정보 처리를 위한 별도 동의(개인정보 보호법 제23조)',
    refusalNote: '동의를 거부하실 권리가 있으나, 웰니스 유형 분석·회복 기록이 서비스 핵심 기능이라 동의하지 않으실 경우 회원가입이 불가합니다.',
  },
  AI_PROCESSING: {
    title: 'AI 리포트 생성 위탁 동의',
    required: true,
    purpose: '여행 후 회복 리포트의 요약문·이야기 텍스트를 AI(언어모델)로 생성',
    items: [
      { name: '코스별 회복 지표 변화량(전/후 4축 점수)', note: '사진은 포함하지 않으며 기기에만 저장됨' },
      { name: '주요 감정 태그, 일정 요약 텍스트', note: '리포트 문장 생성에만 일시적으로 사용' },
    ],
    retention: '리포트 생성 즉시 위탁사 서버에서 파기(별도 보관하지 않음). 생성된 리포트 결과는 회원 탈퇴 시까지 우리 서비스 DB에 보관',
    basis: '민감정보 처리를 위한 별도 동의(개인정보 보호법 제23조) — 수탁사: AI 언어모델 제공사(Anthropic 등)',
    refusalNote: '동의를 거부하실 권리가 있으나, 회복 리포트가 서비스 핵심 기능이라 동의하지 않으실 경우 회원가입이 불가합니다.',
  },
  SHARE: {
    title: '회복 기록 익명 공유 동의',
    required: false,
    purpose: '다른 사용자에게 익명 회복 기록을 공개해 서로 동기부여',
    items: [
      { name: '웰니스 유형 스냅샷, 4축 회복 지표 변화량' },
      { name: '후기 텍스트, 방문 월', note: '사진·실명·방문 일자(일 단위)·계정 식별정보는 포함하지 않음' },
    ],
    retention: '공유 해제 또는 회원 탈퇴 시까지',
    basis: '정보주체의 선택적 동의',
    refusalNote: '동의하지 않으셔도 서비스 이용에 제한이 없으며, 가입 후 설정에서 언제든 켜고 끌 수 있습니다.',
  },
}
