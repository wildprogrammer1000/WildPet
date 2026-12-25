// Run with Node 22.18+ and ffmpeg. Stream native-resolution frames to avoid
// recording the desktop or depending on browser timing.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { crew, drawKitten } from '../src/preview/crew.ts'
import { width, height } from '../src/pixels.ts'
import { keysPerSecond } from '../src/motion.ts'

const colors = ['#daf5d7', '#e7deff', '#ffe6b7', '#ffdfe3']
const labels = [
  '01110100011000111111100011000110001',
  '11110100011000111110100011000111110',
  '01111100001000010000100001000001111',
  '11110100011000110001100011000111110',
]
const cellW = width + 4,
  cellH = height + 10,
  w = 2 * cellW,
  h = 2 * cellH
const fps = 25
const ffmpeg = spawn(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    w + 'x' + h,
    '-r',
    String(fps),
    '-i',
    'pipe:0',
    '-filter_complex',
    'scale=iw*3:ih*3:flags=neighbor,split[x][y];[x]palettegen=reserve_transparent=1[p];[y][p]paletteuse=dither=none',
    '-loop',
    '0',
    'artwork/WildPet-crew.gif',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
const done = once(ffmpeg, 'close')
let phase = 0
const frame = Buffer.alloc(w * h * 4)
for (let i = 0; i < 8 * fps; i++) {
  const t = i / fps
  const memory = Math.round(61 - 36 * Math.cos((2 * Math.PI * t) / 8))
  phase += (keysPerSecond(memory) * Math.PI) / fps
  for (const [index, name] of crew.entries()) {
    const left = (index % 2) * cellW,
      top = Math.floor(index / 2) * cellH
    const draw = (color, x, y, bw, bh) => {
      const rgba = parseInt((color === '#fff' ? 'ffffff' : color.slice(1)) + 'ff', 16)
      for (let j = top + y; j < top + y + bh; j++)
        for (let k = left + x; k < left + x + bw; k++) frame.writeUInt32BE(rgba, 4 * (j * w + k))
    }
    draw(colors[index], 0, 0, cellW, cellH)
    draw('#39213a', 5, 5, 11, 13)
    for (const [n, bit] of [...labels[index]].entries())
      if (bit === '1') draw('#fff', 8 + (n % 5), 8 + Math.floor(n / 5), 1, 1)
    drawKitten(
      (color, x, y, rw, rh) => draw(color, x + 2, y + 5, rw, rh),
      name,
      phase + index * 1.4,
      t * 1000,
      memory,
    )
  }
  if (!ffmpeg.stdin.write(Buffer.from(frame))) await once(ffmpeg.stdin, 'drain')
}
ffmpeg.stdin.end()
if ((await done)[0] !== 0) process.exitCode = 1
