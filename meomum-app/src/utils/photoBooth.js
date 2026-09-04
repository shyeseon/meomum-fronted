// 인생네컷 스타일 합성 유틸. 컷 수(2~6)마다 여러 프레임 배치를 제공하고, 선택한 배치에 맞춰
// 사진을 이어 붙여 하단에 브랜드/날짜를 찍는다. 캔버스에서 dataURL을 만든 뒤, 완성된 합성 이미지
// 한 장만 S3에 업로드한다(원본 낱장 사진은 여전히 기기 밖으로 나가지 않는다 — records.js 참고).

const FRAME_W = 600
const PADDING = 24
const GAP = 12
const FOOTER_H = 110

// 각 셀은 사진 영역(프레임에서 바깥 여백/하단 캡션을 뺀 부분) 기준 0~1 사이의 상대 좌표다.
// aspect는 사진 영역의 세로/가로 비율(height / width) — 배치마다 프레임 전체 모양이 달라진다.
function grid(cols, rows) {
  const cells = []
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      cells.push([c / cols, r / rows, 1 / cols, 1 / rows])
    }
  }
  return cells
}

function strip(count, vertical = true) {
  return Array.from({ length: count }, (_, i) =>
    vertical ? [0, i / count, 1, 1 / count] : [i / count, 0, 1 / count, 1],
  )
}

export const LAYOUTS = {
  2: [
    { id: '2-vertical', label: '세로 2컷', aspect: 1.5, cells: strip(2, true) },
    { id: '2-horizontal', label: '가로 2컷', aspect: 0.62, cells: strip(2, false) },
  ],
  3: [
    { id: '3-strip', label: '세로 스트립', aspect: 2.1, cells: strip(3, true) },
    {
      id: '3-top-wide',
      label: '위 와이드 + 아래 2컷',
      aspect: 1.05,
      cells: [
        [0, 0, 1, 0.5],
        [0, 0.5, 0.5, 0.5],
        [0.5, 0.5, 0.5, 0.5],
      ],
    },
    {
      id: '3-bottom-wide',
      label: '위 2컷 + 아래 와이드',
      aspect: 1.05,
      cells: [
        [0, 0, 0.5, 0.5],
        [0.5, 0, 0.5, 0.5],
        [0, 0.5, 1, 0.5],
      ],
    },
  ],
  4: [
    { id: '4-grid', label: '2x2 그리드', aspect: 1.0, cells: grid(2, 2) },
    { id: '4-strip', label: '세로 스트립', aspect: 2.6, cells: strip(4, true) },
    { id: '4-row', label: '가로 스트립', aspect: 0.42, cells: strip(4, false) },
  ],
  5: [
    {
      id: '5-grid-wide',
      label: '2x2 + 와이드',
      aspect: 1.25,
      cells: [...grid(2, 2).map(([x, y, w, h]) => [x, y * 0.8, w, h * 0.8]), [0, 0.8, 1, 0.2]],
    },
    { id: '5-strip', label: '세로 스트립', aspect: 3.1, cells: strip(5, true) },
  ],
  6: [
    { id: '6-grid-2col', label: '2열 그리드', aspect: 1.4, cells: grid(2, 3) },
    { id: '6-grid-3col', label: '3열 그리드', aspect: 0.95, cells: grid(3, 2) },
    { id: '6-strip', label: '세로 스트립', aspect: 3.6, cells: strip(6, true) },
  ],
}

export function getLayouts(cutCount) {
  return LAYOUTS[cutCount] || LAYOUTS[4]
}

export function getDefaultLayout(cutCount) {
  return getLayouts(cutCount)[0]
}

/** File 객체를 dataURL 문자열로 읽는다. */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

// 휴대폰 카메라 원본은 장당 3~8MB가 흔하다 — localStorage 용량 한도(도메인당 5~10MB 안팎)를
// 몇 장만 골라도 넘겨버려서 저장이 조용히 실패하는 원인이 된다. 원본 대신 화면에 보여줄 정도의
// 해상도로 줄여서 저장하면 6장을 담아도 대부분 수백 KB~1~2MB 선으로 끝난다.
const MAX_DIMENSION = 1000
const JPEG_QUALITY = 0.82

/** File을 읽어서 긴 변 기준 MAX_DIMENSION 이하로 줄인 JPEG dataURL로 반환한다. */
export function readFileAsCompressedDataUrl(file, maxDimension = MAX_DIMENSION, quality = JPEG_QUALITY) {
  return readFileAsDataUrl(file).then(
    (rawDataUrl) =>
      new Promise((resolve) => {
        const img = new Image()
        img.onload = () => {
          const scale = Math.min(1, maxDimension / Math.max(img.width, img.height))
          const canvas = document.createElement('canvas')
          canvas.width = Math.round(img.width * scale)
          canvas.height = Math.round(img.height * scale)
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          resolve(canvas.toDataURL('image/jpeg', quality))
        }
        // 디코딩에 실패하면(포맷 문제 등) 원본이라도 쓸 수 있게 그대로 반환한다.
        img.onerror = () => resolve(rawDataUrl)
        img.src = rawDataUrl
      }),
  )
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    const img = new Image()
    // S3 등 원격 URL(수정 화면에서 기존 사진을 칸에 채워둔 경우)은 crossOrigin을 안 걸면
    // 캔버스가 "오염"돼서 나중에 toDataURL()이 SecurityError로 실패한다. data: URL엔 무해하다.
    if (!src.startsWith('data:')) img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

// object-fit: cover와 동일하게, 비율을 유지한 채 영역을 꽉 채우도록 잘라서 그린다.
function drawImageCover(ctx, img, dx, dy, dw, dh) {
  const srcRatio = img.width / img.height
  const dstRatio = dw / dh
  let sx, sy, sw, sh
  if (srcRatio > dstRatio) {
    sh = img.height
    sw = sh * dstRatio
    sx = (img.width - sw) / 2
    sy = 0
  } else {
    sw = img.width
    sh = sw / dstRatio
    sx = 0
    sy = (img.height - sh) / 2
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
}

/**
 * 선택한 배치(layout)에 맞춰 사진들을 하나의 프레임 이미지로 합성한다.
 * @param {(string|null)[]} imageDataUrls - layout.cells와 같은 순서/개수
 * @param {{ aspect: number, cells: number[][] }} layout - LAYOUTS에서 고른 배치
 * @param {{ label?: string, dateLabel?: string }} [options]
 * @returns {Promise<string>} 합성 결과 image/png dataURL
 */
export async function composeFrame(imageDataUrls, layout, { label = 'meomum', dateLabel = '' } = {}) {
  const photoAreaW = FRAME_W - PADDING * 2
  const photoAreaH = Math.round(photoAreaW * layout.aspect)

  const canvas = document.createElement('canvas')
  canvas.width = FRAME_W
  canvas.height = PADDING * 2 + photoAreaH + FOOTER_H
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const images = await Promise.all(layout.cells.map((_, i) => loadImage(imageDataUrls[i] || null)))

  layout.cells.forEach(([cx, cy, cw, ch], i) => {
    const x = PADDING + cx * photoAreaW + GAP / 2
    const y = PADDING + cy * photoAreaH + GAP / 2
    const w = cw * photoAreaW - GAP
    const h = ch * photoAreaH - GAP
    const img = images[i]
    if (img) {
      drawImageCover(ctx, img, x, y, w, h)
    } else {
      ctx.fillStyle = '#eef3ee'
      ctx.fillRect(x, y, w, h)
    }
  })

  ctx.fillStyle = '#2f3e35'
  ctx.font = 'bold 28px "Pretendard", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(label, canvas.width / 2, canvas.height - FOOTER_H / 2 - (dateLabel ? 14 : 0))

  if (dateLabel) {
    ctx.font = '18px "Pretendard", sans-serif'
    ctx.fillStyle = '#6b7d70'
    ctx.fillText(dateLabel, canvas.width / 2, canvas.height - FOOTER_H / 2 + 18)
  }

  // 합성 결과는 투명도가 필요 없는 사진이라 PNG보다 훨씬 작은 JPEG로 저장한다.
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}

/**
 * 이미 완성된 인생네컷 한 장(composeFrame으로 만들어진 것)을 다시 레이아웃 칸별로 잘라낸다.
 * 원본 낱장이 기기에 안 남아있는 기록(다른 기기·S3 업로드 방식)을 수정할 때, 최소한 "칸마다
 * 다른 부분"이라도 보여주고 그 칸만 골라 새 사진으로 바꿀 수 있게 하기 위한 용도다.
 * composeFrame과 같은 상수(FRAME_W/PADDING/GAP/FOOTER_H)로 사진 영역만 역산해서 잘라내므로
 * 하단 브랜드/날짜 캡션은 섞이지 않는다. 단, cells가 실제로 이 사진을 만들 때 쓴 배치와
 * 다르면(컷 수를 바꿔서 수정하는 경우) 원래 낱장 경계와 정확히 일치하지는 않는다.
 * @param {string} imageUrl - 완성 이미지 URL(원격 URL도 가능 — loadImage가 crossOrigin을 건다)
 * @param {number[][]} cells - LAYOUTS의 cells (현재 선택된 레이아웃 기준)
 * @returns {Promise<(string|null)[]>} 각 칸에 대응하는 잘라낸 image/jpeg dataURL 배열
 */
export async function splitPhotoIntoCells(imageUrl, cells) {
  const img = await loadImage(imageUrl)
  if (!img) return cells.map(() => null)

  const photoAreaW = FRAME_W - PADDING * 2
  const photoAreaH = Math.max(1, img.height - PADDING * 2 - FOOTER_H)

  return cells.map(([cx, cy, cw, ch]) => {
    const sx = PADDING + cx * photoAreaW + GAP / 2
    const sy = PADDING + cy * photoAreaH + GAP / 2
    const sw = Math.max(1, cw * photoAreaW - GAP)
    const sh = Math.max(1, ch * photoAreaH - GAP)

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(sw)
    canvas.height = Math.round(sh)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
  })
}

/** dataURL을 S3 업로드 등에 쓸 수 있는 Blob으로 변환한다. */
export async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl)
  return res.blob()
}

/**
 * 이미지를 기기에 파일로 내려받는다. data: URL은 바로 쓰고, S3 등 원격 URL은
 * 먼저 blob으로 받아와야 한다 — <a download>는 교차 출처 URL엔 브라우저가 download 속성을
 * 무시하고 그냥 새 탭으로 열어버리기 때문이다(수정 화면에서 사진을 새로 안 고르고
 * 기존 사진 그대로 둔 채 다운로드할 때가 이 경우다).
 */
export async function downloadImage(url, filename) {
  const isRemote = !url.startsWith('data:')
  const objectUrl = isRemote ? URL.createObjectURL(await (await fetch(url)).blob()) : null
  const a = document.createElement('a')
  a.href = objectUrl || url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  if (objectUrl) URL.revokeObjectURL(objectUrl)
}
