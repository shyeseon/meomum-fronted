// 여행 중 프로그램 좌표 반경 진입/이탈을 감지한다. 네이티브 앱이 아니라 브라우저 SPA라 OS 레벨
// 지오펜스 API는 못 쓰고, 앱이 열려 있는 동안 navigator.geolocation.watchPosition으로 주기적으로
// 좌표를 받아 하버사인 공식으로 거리를 직접 계산한다 — 그래서 탭을 닫으면 감시도 같이 끊긴다.

const EARTH_RADIUS_M = 6371000

function toRad(deg) {
  return (deg * Math.PI) / 180
}

/** 두 좌표(위도/경도) 사이 거리를 미터로 반환한다. */
export function distanceMeters(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/**
 * 프로그램 좌표 목록을 감시하다가 진입/이탈 시 콜백을 부른다.
 * - enterRadius 안으로 처음 들어오면 onEnter(item)을 한 번만 부른다("시작 전 설문 하도록").
 * - 그 상태에서 exitRadius 밖으로 처음 나가면 onExit(item)을 한 번만 부른다("끝났다고 보고 이후 설문").
 * - GPS 오차 때문에 경계선 근처에서 알림이 반복되지 않도록, 이탈 반경을 진입 반경보다 넓게 잡는 걸 권장한다.
 * - 아이템당 각 이벤트는 이 워처가 살아있는 동안 딱 한 번씩만 울린다 — 반환된 stop()을 부르면 감시가 끝난다.
 *
 * @param {{itineraryItemId:string, mapX:number|string, mapY:number|string}[]} items - mapX=경도, mapY=위도
 * @param {{enterRadius?:number, exitRadius?:number, onEnter?:Function, onExit?:Function, onError?:Function}} options
 * @returns {() => void} stop - 감시를 멈추는 함수
 */
export function watchGeofence(items, { enterRadius = 50, exitRadius = 100, onEnter, onExit, onError } = {}) {
  if (!('geolocation' in navigator)) {
    onError?.(new Error('이 브라우저는 위치 정보를 지원하지 않아요.'))
    return () => {}
  }

  const targets = items.filter((item) => item.mapX != null && item.mapY != null)
  // 상태: 'unvisited'(진입 알림 전) -> 'inside'(진입 알림 보냄, 이탈 대기) -> 'done'(이탈 알림까지 보냄)
  const phase = new Map(targets.map((item) => [item.itineraryItemId, 'unvisited']))

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude } = position.coords
      for (const item of targets) {
        const current = phase.get(item.itineraryItemId)
        if (current === 'done') continue

        const distance = distanceMeters(latitude, longitude, Number(item.mapY), Number(item.mapX))

        if (current === 'unvisited' && distance <= enterRadius) {
          phase.set(item.itineraryItemId, 'inside')
          onEnter?.(item)
        } else if (current === 'inside' && distance >= exitRadius) {
          phase.set(item.itineraryItemId, 'done')
          onExit?.(item)
        }
      }
    },
    (error) => onError?.(error),
    { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 },
  )

  return () => navigator.geolocation.clearWatch(watchId)
}
