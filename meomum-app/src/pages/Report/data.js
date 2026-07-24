export const reportData = {
  reportId: 'report-2026-07',
  tripTitle: '제천 자연치유 여행',
  tripPeriod: '2026.07.12 – 2026.07.14',
  location: '충청북도 제천',

  summary: {
    before: 39,
    after: 82,
    diff: 43,
    label: '웰니스 지수',
  },

  scores: [
    { id: 'body', label: '몸', icon: '🌿', before: 38, after: 84, color: '#2d5c3a' },
    { id: 'mind', label: '마음', icon: '💙', before: 35, after: 80, color: '#4a7d9c' },
    { id: 'energy', label: '에너지', icon: '⚡', before: 42, after: 78, color: '#c9a94f' },
    { id: 'overall', label: '종합', icon: '✨', before: 39, after: 82, color: '#7c5c9c' },
  ],

  courseAnalysis: [
    {
      id: 1,
      courseName: '숲 명상 워크숍',
      duration: '120분',
      rating: 4.8,
      effect: '마음 안정 +28점',
      highlight: '자연 몰입 경험이 마음 점수를 가장 크게 올렸어요.',
      tags: ['#명상', '#숲치유', '#내면성장'],
    },
    {
      id: 2,
      courseName: '저녁 산책 명상',
      duration: '60분',
      rating: 4.5,
      effect: '에너지 회복 +19점',
      highlight: '저녁 산책이 에너지 충전에 효과적이었어요.',
      tags: ['#산책', '#호흡', '#리프레시'],
    },
    {
      id: 3,
      courseName: '아침 호흡 명상',
      duration: '30분',
      rating: 4.6,
      effect: '몸 회복 +22점',
      highlight: '아침 호흡 루틴이 신체 회복을 도왔어요.',
      tags: ['#호흡', '#모닝루틴', '#바디힐링'],
    },
  ],

  reflectionSummary: {
    highlight: '이번 여행이 어떻게 남았는지 들려주세요',
    averageScore: 6.2,
    keywords: ['회복', '자연 몰입', '내면의 변화', '에너지 충전'],
    comment: '여행 전보다 전반적으로 편안해졌다는 응답이 많았어요. 숲에서의 몰입 경험이 인상적이었던 것 같아요.',
  },

  nextRecommendation: {
    message: '다음 여행으로 이런 코스를 추천해요',
    programName: '바다 치유 명상 리트릿',
    location: '전라남도 완도',
    matchPercent: 91,
    emoji: '🌊',
    programId: 2,
  },
}
