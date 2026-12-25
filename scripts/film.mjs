import { prepare } from './film-art.mjs'
// Render the eight panels of the concept board as independent transparent
// lossless clips. Coordinates in the rig refer to the original 1024×1536 board.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { width, height, frames, fps, columns } from '../src/film.ts'

const ff = (args, input) =>
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, maxBuffer: 32 * 1024 * 1024 })
const dir = 'artwork/frames'
mkdirSync(dir, { recursive: true })
const board = ff(['-i', dir + '/concepts.png', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'])
if (board.length !== 1024 * 1536 * 3) throw Error('Unexpected concept board dimensions')

for (let index = 0; index < 8; index++) {
  const render = prepare(board, index)
  const base = dir + '/' + 'ABCD'[index >> 1] + (index % 2 ? '-busy' : '-calm')
  const data = Buffer.concat(Array.from({ length: frames }, (_, i) => render(i)))
  ff(
    [
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      width + 'x' + height,
      '-r',
      String(fps),
      '-i',
      'pipe:0',
      '-c:v',
      'ffv1',
      '-pix_fmt',
      'bgra',
      base + '.mkv',
    ],
    data,
  )
  // Only decoded video frames go into the atlas. Reject any alpha or colour loss.
  const decoded = ff(['-i', base + '.mkv', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'])
  if (!data.equals(decoded)) throw Error('Video round trip failed: ' + base)
  ff([
    '-i',
    base + '.mkv',
    '-vf',
    'tile=' + columns + 'x' + frames / columns,
    '-frames:v',
    '1',
    '-compression_level',
    '9',
    base + '.png',
  ])
}
