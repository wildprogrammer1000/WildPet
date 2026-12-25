import type { Rect } from '../pixels.ts'
import type { Kitten } from './crew.ts'

// Hand-pixelled expressions. The rows run from the outside corner towards
// the nose, so pupils look inwards even when the whole pet is flipped.
const palette: Record<string, string> = {
  '#': '#2e102c', w: '#fffaff', s: '#b585ac',
  y: '#ffe337', g: '#ffb817', o: '#e88522',
  n: '#161342', b: '#2350c9', c: '#348fff', h: '#77cdff',
  p: '#ff9ca4', r: '#ff858f',
}

const faces = {
  새싹이: {
    x: 56, y: 42, gap: 5, smile: 2, snarl: 4,
    calm: [
      '..###..',
      '.#####.',
      '####ww#',
      '####ww#',
      '#######',
      '.#####.',
      '..###..',
    ],
    fierce: [
      '##........',
      '.####.....',
      '.######..#',
      '.#########',
      '.####ww##.',
      '.####ww#..',
      '..#####...',
      '...###....',
    ],
  },
  코디: {
    x: 56, y: 39, gap: 3, smile: 4, snarl: 6,
    calm: [
      '....######..',
      '...#ggg####.',
      '..#ggy##ww#.',
      '.#gyy###ww##',
      '.#yyy######o',
      '#yyyy######o',
      '#yyyy######o',
      '#yyyy#####g#',
      '.#yyyy####g#',
      '.#yyyyy####.',
      '..#yyyyyy#..',
      '...######...',
    ],
    fierce: [
      '##..........',
      '####........',
      '#######.....',
      '#gg######..#',
      '#yyyg#######',
      '#yyyy###yg#.',
      '#yyyy###yy#.',
      '.#yyy####g#.',
      '..#yyyyy##..',
      '...#####....',
    ],
  },
  치즈: {
    x: 58, y: 46, gap: 3, smile: 2, snarl: 3,
    calm: [
      '##########',
      '##########',
      '....#####.',
    ],
    fierce: [
      '##.........',
      '#####......',
      '.#######..#',
      '.##########',
      '..########.',
      '...######..',
    ],
  },
  모카: {
    x: 57, y: 37, gap: 3, smile: 3, snarl: 5,
    calm: [
      '....#####..',
      '...#bwwnn#.',
      '..#cbwwnnn#',
      '.#ccnnnnnn#',
      '##ccnnnnnn#',
      '.#hccnnnnb#',
      '.#hcccbbb#.',
      '..#hhccc#..',
      '...#####...',
    ],
    fierce: [
      '##..........',
      '.####.......',
      '.########...',
      '.#bb#######.',
      '.#ccb###ww##',
      '.#ccb###ww#.',
      '.#hcccbnn#..',
      '..#hhccc#...',
      '...#####....',
    ],
  },
}

const teeth = [
  '..#######..',
  '.##swwws##.',
  '##wswwwsw##',
  '#wwswwwsww#',
  '###########',
]
const smile = ['#..#..#', '##.#.##', '.##.##.']
const blush = ['.pppp.', 'pppppp', 'ppprpp', '.pppp.']

export function drawFace(rect: Rect, name: Kitten, busy: boolean, blink: boolean) {
  const face = faces[name]
  const { x, y, gap } = face
  function stamp(rows: string[], left: number, top: number, mirror = false) {
    for (const [i, row] of rows.entries()) {
      for (let j = 0; j < row.length; j++) {
        const color = palette[row[j]!]
        if (color) rect(color, left + (mirror ? row.length - 1 - j : j), top + i, 1, 1)
      }
    }
  }
  const eye = busy ? face.fierce : face.calm
  const w = eye[0]!.length
  const top = y - Math.floor(eye.length / 2)
  if (name === '새싹이') {
    stamp(blush, x - 17, y + 2)
    stamp(blush, x + 11, y + 1, true)
  }
  if (blink) {
    rect(palette['#']!, x - gap - w + 2, y + 1, w - 3, 1)
    rect(palette['#']!, x + gap + 2, y, w - 3, 1)
  } else {
    stamp(eye, x - gap - w, top)
    stamp(eye, x + gap + 1, top - 1, true)
  }
  if (busy) stamp(teeth, x - 5, y + face.snarl)
  else stamp(smile, x - 3, y + face.smile)
}
