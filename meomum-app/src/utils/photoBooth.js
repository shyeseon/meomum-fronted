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

/** dataURL을 S3 업로드 등에 쓸 수 있는 Blob으로 변환한다. */
export async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl)
  return res.blob()
}

/** dataURL 이미지를 기기에 파일로 내려받는다. */
export function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}
