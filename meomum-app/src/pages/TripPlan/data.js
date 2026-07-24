export const aiSuggestions = [
  { id: 1, name: '산채 정식 명가', emoji: '🍱' },
  { id: 2, name: '의림지 둘레길', emoji: '🌊' },
  { id: 3, name: '메밀막국수 본집', emoji: '🍜' },
]

export const defaultTripTemplate = {
  tripId: null,
  title: '새 여행 일정',
  location: '',
  startDate: '2026-07-12',
  endDate: '2026-07-14',
  schedule: [
    { id: 1, day: 1, time: '14:00', title: '도착 & 명상 센터 체크인', type: '웰니스 코스' },
    { id: 2, day: 1, time: '18:00', title: '저녁 산책 명상', type: '웰니스 코스', durationMinutes: 60 },
    { id: 3, day: 2, time: '06:30', title: '아침 호흡 명상', type: '웰니스 코스', durationMinutes: 30 },
    { id: 4, day: 2, time: '10:00', title: '숲 명상 워크숍', type: '웰니스 코스', durationMinutes: 120 },
    { id: 5, day: 2, time: '15:00', title: '개인 명상 시간', type: '자유 일정' },
    { id: 6, day: 3, time: '09:00', title: '마무리 호흡 & 체크아웃', type: '웰니스 코스' },
  ],
}
