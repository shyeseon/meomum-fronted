export const programDetails = {
  1: {
    programId: 1,
    name: '요가 클래스',
    tags: ['균형', '힐링', 'YOGA'],
    badgeTags: ['자연·숲치유'],
    location: '제주 애월',
    operatingHours: '09:00–18:00',
    parking: '가능',
    reservationRequired: true,
    description:
      '제주 애월 해안도로를 배경으로 진행되는 요가 클래스입니다. 자연의 소리와 함께 몸과 마음을 정렬시키는 시간을 가져보세요. 초보자부터 경험자까지 모두 참여할 수 있습니다.',
    programs: [
      { id: 1, name: '해돋이 요가', duration: 60, price: 35000, soldOut: false },
      { id: 2, name: '석양 요가', duration: 60, price: 35000, soldOut: false },
      { id: 3, name: '심화 요가 워크숍', duration: 120, price: 65000, soldOut: true },
    ],
    nearby: [
      { id: 1, type: '음식점', name: '애월 해산물 식당', distance: '도보 5분', emoji: '🍽️' },
      { id: 2, type: '관광지', name: '한담해변 산책로', distance: '도보 3분', emoji: '🌊' },
      { id: 3, type: '카페', name: '바다뷰 카페', distance: '도보 8분', emoji: '☕' },
    ],
    thumbnailEmoji: '🧘',
  },
  2: {
    programId: 2,
    name: '숲속 호흡 명상',
    tags: ['마음', '고요함', 'MEDITATION'],
    badgeTags: ['우수웰니스관광지'],
    location: '강원 평창 · 오대산',
    operatingHours: '07:00–18:00',
    parking: '가능',
    reservationRequired: true,
    description:
      '오대산 자락의 울창한 숲속에서 진행되는 호흡 명상 프로그램입니다. 산림치유지도사와 함께 자연의 소리에 집중하며 깊은 내면을 들여다보는 시간을 가질 수 있습니다.',
    programs: [
      { id: 1, name: '숲 호흡 명상 (기초)', duration: 60, price: 28000, soldOut: false },
      { id: 2, name: '마음챙김 산책', duration: 90, price: 38000, soldOut: false },
      { id: 3, name: '새벽 숲기공', duration: 60, price: 25000, soldOut: true },
    ],
    nearby: [
      { id: 1, type: '음식점', name: '산채 정식 명가', distance: '차로 9분', emoji: '🍱' },
      { id: 2, type: '관광지', name: '월정사 전나무 숲길', distance: '차로 15분', emoji: '🌲' },
      { id: 3, type: '음식점', name: '메밀막국수 본집', distance: '차로 12분', emoji: '🍜' },
    ],
    thumbnailEmoji: '🌲',
  },
  5: {
    programId: 5,
    name: '국립 치유의 숲',
    tags: ['자연·숲치유', '우수웰니스관광지'],
    badgeTags: ['자연·숲치유', '우수웰니스관광지'],
    location: '충북 제천 · 백운산 자락',
    operatingHours: '09:00–18:00',
    parking: '가능',
    reservationRequired: true,
    description:
      '백운산 자락의 광활한 편백나무 숲에서 산림치유지도사와 함께하는 프로그램을 운영합니다. 피톤치드가 가득한 숲길을 걸으며 몸과 마음을 깊이 치유하는 경험을 선사합니다.',
    programs: [
      { id: 1, name: '숲길 명상 산책', duration: 60, price: 0, soldOut: false },
      { id: 2, name: '향통 속속 테라피', duration: 40, price: 15000, soldOut: false, badge: '매진 임박' },
      { id: 3, name: '숲속 호흡 명상', duration: 60, price: 10000, soldOut: false },
    ],
    nearby: [
      { id: 1, type: '음식점', name: '산채 정식 명가', distance: '차로 9분', emoji: '🍱' },
      { id: 2, type: '관광지', name: '의림지 둘레길', distance: '차로 12분', emoji: '🌊' },
      { id: 3, type: '음식점', name: '두부마을', distance: '차로 6분', emoji: '🍽️' },
    ],
    thumbnailEmoji: '🌿',
  },
}

export function getProgramDetail(id) {
  return programDetails[id] || programDetails[5]
}
