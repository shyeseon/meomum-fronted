export const heroStats = [
  { id: 1, label: '회복', value: '+24', description: '마음 안전 지수 평균' },
  { id: 2, label: '기록', value: '38,210', description: '셋로그 도착 기록' },
  { id: 3, label: '프로그램', value: '126', description: '큐레이션된 웰니스' },
  { id: 4, label: '리포트', value: '9,540', description: 'AI 여행 리포트' },
]

export const todayCondition = {
  userName: '지윤',
  date: '2026. 06. 22',
  dayOfWeek: '월요일',
  weather: '맑음',
  temperature: '24°',
  scores: [
    { id: 'body', label: '몸 회복', score: 72, icon: '💪' },
    { id: 'mind', label: '마음 안정', score: 64, icon: '🧘' },
    { id: 'energy', label: '에너지', score: 58, icon: '⚡' },
  ],
  aiMessage: '오늘은 가벼운 산책과 호흡 명상이 잘 어울려요.',
  upcomingTrip: {
    dDay: 'D-20',
    period: '07.12 – 07.14',
  },
}

export const wellnessType = {
  typeCode: 'FOREST_WANDERER',
  typeName: '숲에 머무는 사람',
  typeIcon: '🌲',
  typeLabel: 'FOREST WANDERER',
  description: '당신은 조용한 자연 속에서 가장 깊이 회복되는 유형이에요.',
  hashtags: ['#고요함', '#느린 호흡', '#초록빛'],
}

export const recentSetlogs = [
  {
    setlogId: 1,
    tag: '평온',
    tagType: 'calm',
    title: '장성 숲에서의 둘째 날',
    location: '전남 장성 · 축령산',
    logNumber: 'Log #01',
    date: '2026. 06. 14',
    thumbnailUrl: '',
    scores: [
      { label: '몸 회복', icon: '💪' },
      { label: '마음 안정', icon: '🧘' },
    ],
  },
]
