// Build the comparison reel from the extracted sheets, not the original rig.
import { execFileSync } from 'node:child_process'
import { width, height, columns, frames, fps, frameAt } from '../src/film.ts'
import { busyAt, keysPerSecond } from '../src/motion.ts'

const ffmpeg = (args, input) =>
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, maxBuffer: width * height * 4 * frames })
const sheets = Array.from({ length: 8 }, (_, i) => {
  const path = 'artwork/frames/' + 'ABCD'[i >> 1] + (i % 2 ? '-busy' : '-calm') + '.png'
  return ffmpeg(['-i', path, '-pix_fmt', 'rgba', '-f', 'rawvideo', 'pipe:1'])
})
const colors = [0xdaf5d7ff, 0xe7deffff, 0xffe6b7ff, 0xffdfe3ff]
const w = width + 20,
  h = height + 12
const reel = Buffer.alloc(4 * 4 * w * h * fps * 8)
let phase = 0
for (let i = 0; i < fps * 8; i++) {
  const memory = Math.round(61 - 36 * Math.cos((2 * Math.PI * i) / (fps * 8)))
  const busy = memory >= busyAt
  phase += (keysPerSecond(memory) * Math.PI) / fps
  for (let id = 0; id < 4; id++) {
    const sheet = sheets[id * 2 + Number(busy)],
      frame = frameAt(phase + id * 1.4, busy)
    const start = (frame % columns) * width + Math.floor(frame / columns) * height * width * columns
    const origin = i * 4 * w * h + (id % 2) * w + (id >> 1) * 2 * w * h
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const inside = x >= 10 && x < width + 10 && y >= 6 && y < height + 6
        const c = inside ? sheet.readUInt32BE((start + (y - 6) * columns * width + x - 10) * 4) : 0
        reel.writeUInt32BE(c || colors[id], (origin + y * w * 2 + x) * 4)
      }
  }
}
const input = [
  '-f',
  'rawvideo',
  '-pix_fmt',
  'rgba',
  '-s',
  2 * w + 'x' + 2 * h,
  '-r',
  String(fps),
  '-i',
  'pipe:0',
]
ffmpeg(
  [
    ...input,
    '-vf',
    'scale=iw*4:ih*4:flags=neighbor',
    '-pix_fmt',
    'yuv420p',
    '-c:v',
    'libx264',
    '-crf',
    '15',
    '-movflags',
    '+faststart',
    'artwork/WildPet-frames.mp4',
  ],
  reel,
)
ffmpeg(
  [
    ...input,
    '-filter_complex',
    'scale=iw*2:ih*2:flags=neighbor,split[x][y];[x]palettegen[p];[y][p]paletteuse=dither=none',
    '-loop',
    '0',
    'artwork/WildPet-frames.gif',
  ],
  reel,
)
