// Sprite coordinates. A layer owns its complete contour, including parts
// occluded by the keyboard or the next joint. Never move a cropped seam.
import { polygon } from '../src/pixels.ts'
import { width, height, frames, cycles } from '../src/film.ts'

const ink = 0x350e2b,
  white = 0xfff7f4,
  cream = 0xfff4e2,
  pink = 0xeecae6
const tux = 0x42304b,
  ginger = 0xffb554,
  stripe = 0xd96035,
  cocoa = 0x864e58
const fur = [white, tux, ginger, cream]
const at = (x, y) => y * width + x
const layer = () => new Uint32Array(width * height)
function box(map, c, x, y, w, h) {
  for (let j = y; j < y + h; j++) map.fill(c, at(x, j), at(x + w, j))
}
function poly(map, c, ...points) {
  polygon((_, x, y, w, h) => box(map, c, x, y, w, h), '', ...points)
}
function copy(dst, src, dx = 0, dy = 0) {
  const shift = at(dx, dy)
  for (let i = 0; i < src.length; i++) if (src[i]) dst[i + shift] = src[i]
}
// A three-pixel stroke with clipped corners on the native grid.
function outline(map) {
  const result = layer()
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!map[at(x, y)]) continue
      let end = x + 1
      while (end < width && map[at(end, y)]) end++
      for (let d = -3; d <= 3; d++) {
        const pad = Math.min(3, 5 - Math.abs(d))
        const l = Math.max(0, x - pad),
          r = Math.min(width, end + pad)
        if (y + d >= 0 && y + d < height) box(result, ink, l, y + d, r - l, 1)
      }
      x = end - 1
    }
  }
  copy(result, map)
  return result
}

// Desk registration of the eight drawings on the reference sheet.
// prettier-ignore
const anchors = [[307,340],[762,340],[309,744],[762,744],[307,1091],[769,1091],[310,1461],[771,1461]]
// prettier-ignore
const palette = [
  ink,0x481d39,0x623651,cocoa,0x9b5e62,0x342137,tux,0x533b58,0x1d1c48,0x2342ac,0x2980ee,0x54b7ff,
  white,cream,0xffffff,0xffe3de,0xff9b9d,pink,0xd7a9c5,ginger,0xffc276,0xffde94,0xef8f48,stripe,0xffc124,0xffe23a,
  0xc7907e,0xe3b6a5,0xf3ccb4,0xbc7373,0xe63929,0x941e2c,0xff7152,
  0x6caa3c,0x99de49,0xc9ed70,0x458234,0x9b5bbd,0xb97be1,0xcf94f3,0xdba9ff,0xf2d8ff,0x75428c,
]
function quantize(r, g, b) {
  let min = Infinity,
    best
  for (const c of palette) {
    const dist = (r - (c >> 16)) ** 2 + (g - ((c >> 8) & 255)) ** 2 + (b - (c & 255)) ** 2
    if (dist < min) {
      min = dist
      best = c
    }
  }
  return best
}
function panel(board, index) {
  const [cx, desk] = anchors[index]
  const src = layer()
  // Select a representative colour, not an average of paper and ink.
  for (let y = 10; y < 104; y++)
    for (let x = 20; x < 136; x++) {
      const u = cx + (x - 80) * 3 + 1,
        v = desk + (y - 114) * 3 + 1
      const offsets = [-1024, -1, 0, 1, 1024]
      const samples = offsets.map((d) => (v * 1024 + u + d) * 3).sort((a, b) => board[a + 1] - board[b + 1])
      const p = samples[2]
      src[at(x, y)] = quantize(board[p], board[p + 1], board[p + 2])
    }
  // Suppress isolated antialias colours once, before animation. Preserve
  // highlights, dark lines and corners that have neighbours of the same hue.
  const clean = src.slice()
  for (let i = 0; i < src.length; i++) {
    if (!src[i]) continue
    const around = [src[i - 1], src[i + 1], src[i - width], src[i + width]]
    if (around.includes(src[i])) continue
    const majority = around.find((c) => around.filter((v) => v === c).length >= 3)
    if (majority) clean[i] = majority
  }
  return clean
}

// Trace the inside of the original fur. Both modes use the same silhouette;
// only the expression is taken from the adjacent, independently drawn panel.
// prettier-ignore
const contours=[
  [33,72,36,63,40,58,43,41,48,36,54,36,70,44,95,44,109,36,115,36,119,42,121,59,125,68,126,81,120,92,108,98,90,100,54,100,41,96,33,87],
  [23,59,27,53,33,49,35,33,43,15,48,14,64,23,76,21,89,21,94,23,107,14,112,14,117,27,118,46,124,50,128,58,128,67,124,72,121,74,120,84,113,90,96,94,83,100,72,99,64,93,49,93,39,90,33,85,33,79,27,76,23,70],
  [28,96,30,84,36,76,45,68,57,63,60,56,65,54,71,54,75,52,87,52,92,54,99,53,110,54,115,58,114,63,121,68,127,78,127,89,118,99,102,104,46,106,29,103],
  [33,67,42,62,40,59,43,55,41,47,48,48,52,32,55,26,60,26,76,34,81,33,88,34,102,23,108,23,113,31,118,51,127,54,124,60,130,65,125,68,128,75,118,78,120,83,111,82,102,86,90,89,76,90,61,89,57,85,49,88,44,88,44,80,34,79,38,74,32,72],
]
// prettier-ignore
const eyes=[
  [[66,67,79,81],[99,65,112,80]],
  [[59,56,84,80],[97,54,118,77]],
  [],
  [[64,54,86,73],[97,51,115,71]],
]
function portrait(board, id, hot) {
  const calm = panel(board, id * 2)
  const busy = hot && panel(board, id * 2 + 1)
  const head = layer()
  poly(head, 1, ...contours[id])
  // prettier-ignore
  if (id === 0) poly(head, 1, 80,44, 80,33, 70,32, 65,28, 65,22, 69,20, 75,20, 82,26, 86,27, 91,22, 99,22, 100,28, 95,33, 87,34, 85,44)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = at(x, y)
      if (!head[i]) continue
      let c = calm[i]
      // Mask out the old contact lines before the paws and lid are composited.
      if (id === 0) {
        if (y >= 96 || (y >= 84 && x >= 109 - (y - 84) * 0.5)) c = white
        if (hot && x >= 50 && x <= 122 && y >= 61 && y <= 95) {
          c = x >= 56 && x <= 108 && y < 92 ? busy[at(x + 5, y + 2)] : white
          if (((x <= 60 || x >= 105) && y >= 74) || (x >= 100 && y >= 82) || (x <= 69 && y >= 81)) c = white
        }
      }
      if (id === 1) {
        if (hot && x >= 58 && x <= 114 && y >= 53) c = busy[i]
        if (hot && x >= 115 && x <= 117 && y >= 59 && y <= 74) c = tux
        if (c === 0x533b58 || (x >= 72 && x < 85 && y >= 50 && y <= 55)) c = tux
        if ((x >= 51 && x < 65 && y >= 80 && y <= 90) || (x >= 113 && x < 120 && y >= 78 && y <= 84)) c = tux
        if ((y >= 84 && x >= 108 - (y - 85) * 0.5) || (y >= 76 && x >= 115)) c = tux
      }
      if (id === 2) {
        if (x >= 52 && x <= 121 && y >= 72 && y <= 97) {
          const sourceY = y + (hot ? 3 : 2) + (x >= 98 && y < 81 ? 1 : 0)
          c = hot ? busy[at(x - 1, sourceY)] : calm[at(x, sourceY)]
          if (x > 111 && y >= 79 && y <= 81 && c === ink) c = ginger
        }
        if (x >= 52 && x < 76 && y >= 90) c = cream
        if (x >= 100 && x < 121 && y >= 81 && y <= 84) c = cream
        if (x >= 104 && y >= 82) c = cream
        if (y >= 92 && x >= 76 && x < 104) c = cream
        if (y >= 98 && x >= 53) c = cream
      }
      if (id === 3) {
        if (hot && x >= 60 && x <= 116 && y >= 52 && y <= 81) c = busy[at(x - 2, y)]
        if (hot && x >= 112 && x <= 118 && y >= 54 && y < 70) c = 0xe3b6a5
        if (hot && x >= 115 && x <= 119 && y >= 50 && y <= 55) c = cream
        if (x >= 76 && x <= 103 && y >= 48 && y < 54 && c >> 16 < 170) c = 0xc7907e
        if ((y >= 85 && x < 85) || (y >= 84 && x > 108)) c = cream
      }
      head[i] = c
    }
  if (id === 0 && hot) {
    for (const [x, y] of [
      [49, 78],
      [108, 76],
    ]) {
      box(head, 0xff9b9d, x + 2, y, 8, 8)
      box(head, 0xff9b9d, x, y + 2, 12, 4)
    }
  }
  if (id === 1) {
    box(head, cream, 53, 80, 11, 2)
    box(head, cream, 55, 86, 8, 2)
    box(head, cream, 112, 78, 8, 2)
    box(head, cream, 113, 82, 6, 2)
  }
  const open = outline(head)
  // The white and ginger cheeks flow into the chest, without a second chin line.
  if (id === 0 || id === 2)
    for (let y = id === 0 ? 95 : 99; y < 110; y++)
      for (let x = id === 0 ? 42 : 27; x <= 102; x++) {
        const i = at(x, y)
        if (open[i] && !head[i]) open[i] = id === 0 ? white : x < 58 ? ginger : cream
      }
  const shut = open.slice()
  for (const [l, t, r, b] of eyes[id]) {
    const mid = (l + r) / 2
    for (let x = l - 1; x <= r + 1; x++) {
      for (let y = t - 1; y <= b + 1; y++) {
        const i = at(x, y)
        if (((x - mid) / (r - l)) ** 2 + ((y - (b + t) / 2) / (b - t)) ** 2 > 0.34 && id !== 0) continue
        shut[i] = id === 3 ? 0xc7907e : fur[id]
      }
      if (x >= l + 1 && x < r) {
        const y = Math.round((t + b) / 2 + 2 * Math.sin((Math.PI * (x - l)) / (r - l)))
        box(shut, ink, x, y, 1, 3)
      }
    }
  }
  return [open, shut]
}

// Build the curl from complete filled shapes. The moving tip pivots around
// a fixed root, then the whole silhouette receives a single continuous edge.
function tail(id, swing) {
  const map = layer()
  const x = swing
  if (id < 2) {
    // prettier-ignore
    poly(map,fur[id],42,110,27,111,18,107,12,99,11+x,89,13+x,82,18+x,78,24+x,78,27+x,81,27+x,86,23+x,89,22+x,94,25,100,31,102,42,101)
    // prettier-ignore
    poly(map,id?0x342137:pink,12+x,91,17+x,98,22,104,32,106,42,104,42,110,27,111,18,107,12,99)
  } else if (id === 2) {
    // prettier-ignore
    poly(map,ginger,32,108,22,105,15,100,11,89,10+x,77,13+x,65,21+x,57,30+x,56,36+x,60,37+x,67,33+x,76,29,83,30,96,38,104)
    poly(map, stripe, 13 + x, 65, 20 + x, 62, 26 + x, 63, 34 + x, 70, 32 + x, 76, 24 + x, 71, 12 + x, 71)
    poly(map, stripe, 11 + x, 80, 18 + x, 78, 27 + x, 80, 28, 86, 21, 84, 11, 86)
    poly(map, stripe, 13, 93, 19, 90, 27, 90, 26, 96, 16, 99)
  } else {
    // prettier-ignore
    poly(map,cocoa,33,112,20,111,14,108,11,102,14,102,7,96,5,87,7,81,10,84,10+x,72,14+x,63,24+x,55,31+x,54,37+x,58,39+x,66,39,76,34,83,27,91,27,101,34,104)
    // prettier-ignore
    poly(map,0x623651,7,83,13,89,21,92,30,83,27,95,27,101,34,104,33,112,20,111,14,108,11,102,14,102,7,96,5,87)
  }
  return outline(map)
}
function torso(id) {
  const map = layer()
  if (id === 2) {
    poly(map, ginger, 27, 111, 27, 94, 34, 83, 112, 83, 114, 111)
    poly(map, cream, 60, 111, 62, 96, 112, 92, 112, 111)
    poly(map, 0xef8f48, 27, 99, 31, 107, 40, 111, 28, 111)
  } else {
    const start = [35, 34, 0, 28][id]
    poly(map, fur[id], start, 111, start, 104, start + 7, 86, 55, 76, 114, 78, 114, 111)
    if (id === 3) poly(map, 0xf3ccb4, start + 9, 110, start + 11, 103, start + 14, 100, start + 13, 110)
    if (id === 1) poly(map, white, 69, 95, 88, 95, 78, 103)
  }
  return outline(map)
}
function bow() {
  const map = layer()
  poly(map, 0xe63929, 60, 99, 62, 94, 68, 91, 67, 86, 74, 89, 83, 90, 82, 97, 75, 93, 71, 93, 66, 98)
  const edged = outline(map)
  box(edged, ink, 69, 88, 8, 7)
  box(edged, 0xff7152, 70, 89, 5, 4)
  return edged
}
function paw(id, side) {
  const map = layer()
  const w = (side ? 14 : 18) - (id === 3 ? 2 : 0)
  const base = id === 3 ? cocoa : id === 2 ? cream : white
  const shade = id === 3 ? 0x623651 : id === 2 ? 0xf3ccb4 : 0xd7a9c5
  const left = [56, 57, 59, 64][id] + (side ? [25, 24, 23, 21][id] : 0)
  const bottom = side ? 109 : 110
  const h = side || id === 3 ? 8 : 9
  const y = bottom - h
  // prettier-ignore
  poly(map,base,left,y+5,left+5,y,left+w-4,y,left+w,y+4,left+w,bottom-2,left+w-2,bottom,left+2,bottom,left,bottom-2)
  for (const dx of [4, w - 5]) box(map, shade, left + dx, bottom - 3, 2, 3)
  return outline(map)
}
function desk() {
  const map = layer()
  for (const x of [33, 119]) {
    box(map, 0xec8846, x, 121, 10, 14)
    box(map, 0xd96035, x, 124, 10, 4)
    box(map, 0xffb554, x, 128, 10, 7)
    box(map, 0xffc276, x, 128, 8, 2)
  }
  poly(map, 0xf29a4c, 25, 116, 27, 114, 133, 114, 135, 116, 135, 121, 133, 123, 27, 123, 25, 121)
  box(map, 0xffca70, 27, 114, 106, 3)
  box(map, 0xffe3a7, 28, 114, 35, 1)
  box(map, 0xdb7036, 27, 122, 106, 1)
  box(map, 0xe88443, 29, 117, 8, 2)
  box(map, 0xffb65b, 110, 119, 12, 1)
  return outline(map)
}
function laptop() {
  const map = layer()
  box(map, 0xb97be1, 77, 110, 44, 3)
  box(map, 0xdba9ff, 77, 110, 25, 1)
  const base = outline(map)
  const lid = layer()
  poly(lid, 0xb97be1, 100, 111, 109, 88, 111, 87, 140, 87, 140, 90, 131, 112, 129, 113, 100, 113)
  poly(lid, 0xdba9ff, 100, 111, 109, 88, 111, 87, 140, 87, 140, 89, 112, 89, 102, 111)
  poly(lid, 0x9b5bbd, 100, 111, 127, 110, 131, 106, 137, 96, 131, 112, 129, 113, 100, 113)
  box(lid, white, 116, 96, 5, 4)
  box(lid, white, 123, 96, 5, 4)
  box(lid, white, 118, 98, 8, 4)
  box(lid, white, 120, 102, 4, 2)
  return [base, outline(lid)]
}
// Map only the red, orange and yellow cells of the reference flames to a
// coarse grid. The rear layer can extend behind the moving ears and tail.
function fireLayer(board, id) {
  const [cx, desk] = anchors[id * 2 + 1]
  const cells = []
  for (let x = 4; x <= 154; x += 2)
    for (let y = 10; y <= 84; y += 2) {
      const px = cx + (x - 80) * 3 + 2,
        py = desk + (y - 114) * 3 + 2
      if (id === 2 ? (y > 50 && x >= 42 && x <= 114) || (y > 59 && x < 50) : x > 42 && x < 115) continue
      const i = (py * 1024 + px) * 3
      const r = board[i],
        g = board[i + 1],
        b = board[i + 2]
      if (r < 242 || b > 92 || g < 38 || (id === 2 && ((g >= 160 && b > 70) || (y > 53 && x < 44)))) continue
      cells.push([x, y, g < 110 ? 0xff421b : g < 188 ? 0xff8917 : 0xffdc36])
    }
  return (map, time) => {
    const turn = time * 2 * Math.PI
    // Extend the bases behind the silhouette, not over the fur.
    if (id === 0) poly(map, 0xffdc36, 24, 62, 40, 45, 48, 48, 38, 75, 24, 75)
    if (id === 2) poly(map, 0xffdc36, 39, 55, 44, 50, 62, 49, 65, 58, 46, 74, 39, 71)
    if (id !== 3) poly(map, 0xffdc36, 114, 55, 123, 58, 133, 70, 135, 80, 130, 84, 115, 84)
    if (id === 1) poly(map, 0xffdc36, 13, 63, 23, 54, 33, 59, 28, 73, 17, 74)
    if (id === 3) poly(map, 0xffdc36, 23, 52, 35, 48, 48, 51, 49, 64, 24, 60)
    for (const [x, y, c] of cells) {
      const rise = Math.round(1.7 * Math.sin(turn * 4 + x * 0.19) + 1.1 * Math.cos(turn * 3 + x * 0.3))
      const top = y + 2 * Math.min(0, rise)
      box(map, c, x, top, 2, 2 + 2 * Math.abs(rise))
    }
    for (const side of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const age = (time * 3 + k * 0.29 + side * 0.1 + 1) % 1
        const sx = 80 + side * (46 + k * 8) + Math.round(Math.sin(age * 5 + k) * 3)
        const sy = 48 - Math.round(age * 38) + k * 4
        if (id !== 2 || k > 0)
          box(
            map,
            age > 0.6 ? 0xff421b : 0xff8917,
            sx,
            sy + (id === 2 ? 12 : 0),
            age > 0.7 ? 3 : 4,
            Math.round(8 - 5 * age),
          )
      }
  }
}
// Seal tiny enclosed seams in the ink and slightly larger ones inside the
// coarse flames. Preserve the background and the open space in each curl.
function sealSeams(map) {
  const seen = new Uint8Array(map.length)
  const heat = [0xff421b, 0xff8917, 0xffdc36]
  for (let i = 0; i < map.length; i++) {
    if (map[i] || seen[i]) continue
    const region = [i],
      counts = [0, 0, 0]
    seen[i] = 1
    let outside = false
    for (const j of region) {
      if (j < width || j >= map.length - width || j % width === 0 || j % width === width - 1) outside = true
      for (const k of [j - width, j + width, j - 1, j + 1]) {
        if (map[k] === 0 && !seen[k]) {
          seen[k] = 1
          region.push(k)
        } else {
          const color = heat.indexOf(map[k])
          if (color >= 0) counts[color]++
        }
      }
    }
    const max = Math.max(...counts)
    if (outside) continue
    if (region.length <= 24 && max) for (const j of region) map[j] = heat[counts.indexOf(max)]
    else if (region.length <= 3) for (const j of region) map[j] = ink
  }
}
export function prepare(board, index) {
  const id = index >> 1,
    hot = index % 2
  const heads = portrait(board, id, hot),
    body = torso(id),
    ribbon = bow(),
    flames = hot && fireLayer(board, id)
  const tails = Array.from({ length: 7 }, (_, i) => tail(id, i - 3))
  const paws = [paw(id, 0), paw(id, 1)],
    table = desk(),
    laptopLayer = laptop()
  return function render(frame) {
    const map = layer()
    const time = (frame % frames) / frames,
      turn = time * 2 * Math.PI,
      phase = turn * cycles[hot]
    if (hot) flames(map, time)
    const swing = Math.round((id >= 2 ? 2 : 3) * Math.sin(turn * (hot ? 3 : 1)))
    copy(map, tails[swing + 3])
    copy(map, body)
    const bob = Math.round(Math.sin(turn) + (hot ? 1.5 : 1) * Math.cos(phase * 2))
    const blink = !hot && frame >= 36 && frame <= 37
    copy(map, heads[Number(blink)], 0, bob)
    if (id === 3) copy(map, ribbon, -2, Math.round(bob / 2) - 1)
    if (hot) {
      const x = [43, 44, 44, 44][id],
        y = id === 3 ? 102 : 99
      for (const d of [0, 5]) {
        const a = id === 3 ? 1 : -1
        const c = id === 1 ? white : ink
        box(map, c, x + d, y + (d ? 1 : 0), 2, 4)
        box(map, c, x + d + a, y + 3 + (d ? 1 : 0), 2, 4)
      }
    }
    copy(map, table)
    copy(map, laptopLayer[0])
    for (const [side, p] of paws.entries()) {
      const lift = Math.max(0, Math.sin(phase + side * Math.PI))
      const dy = Math.round(lift * (hot && side && id === 2 ? 4 : hot ? 6 : 5))
      copy(map, p, Math.round(lift * (side ? 1 : -2)), -dy)
    }
    copy(map, laptopLayer[1])
    sealSeams(map)
    const out = Buffer.alloc(map.length * 4)
    for (let i = 0; i < map.length; i++) if (map[i]) out.writeUInt32BE(map[i] * 256 + 255, i * 4)
    return out
  }
}
