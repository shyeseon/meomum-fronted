// 기기 로컬 사진 저장소. AGENTS.md 원칙(사진 바이너리는 절대 서버로 보내지 않는다)에 따라
// 합성된 인생네컷 이미지는 이 기기의 localStorage에만 저장하고, 서버에는 photoLocalKey 문자열만 보낸다.
// 이미지와 함께 컷 수 등 목록 표시에 필요한 메타데이터도 같이 저장한다.

const PREFIX = 'mumeom_photo_'

function tryWrite(storageKey, value) {
  try {
    localStorage.setItem(storageKey, value)
    return true
  } catch {
    // 대개 QuotaExceededError — 용량 한도를 넘겼다는 뜻이다.
    return false
  }
}

/**
 * dataURL(+메타데이터)을 기기에 저장하고, 서버로 보낼 수 있는 로컬 키를 반환한다.
 * sources(합성 전 원본 사진들)를 같이 저장해두면 나중에 컷별로 다시 골라 수정할 수 있다.
 * 용량 초과로 실패하면 sources를 뺀 채(=합성 이미지만) 한 번 더 시도하고, 그마저 실패하면
 * null을 반환한다 — 호출부는 이 경우를 반드시 확인해서 사용자에게 알려야 한다. 예전처럼 실패를
 * 조용히 삼키면 서버엔 photoLocalKey가 저장됐는데 실제 사진은 기기 어디에도 없는 상태가 된다.
 * @param {string} dataUrl - 합성된 최종 이미지
 * @param {{ cutCount?: number, layoutId?: string, sources?: (string|null)[] }} [meta]
 * @returns {string|null}
 */
export function savePhotoLocal(dataUrl, meta = {}) {
  const key = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const storageKey = PREFIX + key

  if (tryWrite(storageKey, JSON.stringify({ image: dataUrl, ...meta }))) return key

  const { sources, ...metaWithoutSources } = meta
  if (sources && tryWrite(storageKey, JSON.stringify({ image: dataUrl, ...metaWithoutSources }))) return key

  return null
}

function readEntry(key) {
  if (!key) return null
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return null
    // 예전 버전은 dataURL 문자열을 그대로 저장했다 — JSON이 아니면 이미지로만 취급한다.
    if (raw.startsWith('data:')) return { image: raw }
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function getPhotoLocal(key) {
  return readEntry(key)?.image || null
}

export function getPhotoCutCount(key) {
  return readEntry(key)?.cutCount || null
}

export function getPhotoLayoutId(key) {
  return readEntry(key)?.layoutId || null
}

/** 편집 화면에서 칸별로 다시 보여주기 위한 합성 전 원본 사진 목록. 옛날 데이터는 없을 수 있다. */
export function getPhotoSources(key) {
  return readEntry(key)?.sources || null
}

export function removePhotoLocal(key) {
  if (!key) return
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    // no-op
  }
}
