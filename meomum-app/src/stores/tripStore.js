import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useTripStore = defineStore('trip', () => {
  const savedTrips = ref([
    {
      tripId: 1,
      title: '강원도 명상 깊게 쉬는 2박 3일',
      location: '강원 원창',
      startDate: '2026-07-12',
      endDate: '2026-07-14',
      dDayLabel: 'D-14',
      thumbnailUrl: '',
      schedule: [
        { day: 1, time: '14:00', title: '도착 & 명상 센터 체크인', type: '웰니스 코스' },
        { day: 1, time: '18:00', title: '저녁 산책 명상', type: '웰니스 코스', durationMinutes: 60 },
        { day: 2, time: '06:30', title: '아침 호흡 명상', type: '웰니스 코스', durationMinutes: 30 },
        { day: 2, time: '10:00', title: '숲 명상 워크숍', type: '웰니스 코스', durationMinutes: 120 },
        { day: 2, time: '15:00', title: '개인 명상 시간', type: '자유 일정' },
        { day: 3, time: '09:00', title: '마무리 호흡 & 체크아웃', type: '웰니스 코스' },
      ],
    },
  ])

  const currentTripDraft = ref(null)

  function addProgramToTrip(program) {
    if (!currentTripDraft.value) {
      currentTripDraft.value = {
        tripId: Date.now(),
        title: '새 여행 일정',
        location: program.cityName || '',
        startDate: '',
        endDate: '',
        schedule: [],
      }
    }
    currentTripDraft.value.schedule.push({
      day: 1,
      time: '14:00',
      title: program.programName,
      type: '웰니스 코스',
    })
  }

  function saveTrip(trip) {
    const index = savedTrips.value.findIndex(t => t.tripId === trip.tripId)
    if (index >= 0) {
      savedTrips.value[index] = trip
    } else {
      savedTrips.value.push(trip)
    }
    currentTripDraft.value = null
  }

  return { savedTrips, currentTripDraft, addProgramToTrip, saveTrip }
})
