export const analysisResult = {
  wellnessScore: 31,
  wellnessType: {
    icon: '🌲',
    name: '숲에 머무는 사람',
    description: '자연과 고요함에 에너지가 높은 타입',
  },
  beforeScores: {
    forest: 35,
    mind: 28,
    energy: 30,
    refresh: 32,
  },
  afterScores: null,
  recommendations: [
    {
      id: 1,
      programId: 5,
      name: '숲치유 프로그램',
      matchPercent: 96,
      description: '피트니스와 힐링에 맞는 숲 힐링 프로그램으로 몸과 마음을 동시에 회복시켜요.',
      location: '전남 장성 · 축령산',
      duration: '1박 2일',
      price: 120000,
      tags: ['숲치유', '힐링', '자연'],
    },
    {
      id: 2,
      programId: 2,
      name: '명상 리트리트',
      matchPercent: 85,
      description: '숲 속에서 만나는 나 자신. 가이드 명상, 룸샤링 등의 프로그램으로 내면을 채워요.',
      location: '강원 평창 · 오대산',
      duration: '2박 3일',
      price: 180000,
      tags: ['명상', '내면', '리트리트'],
    },
  ],
}
