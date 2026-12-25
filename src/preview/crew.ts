import { drawFace } from './faces.ts'
import { busyAt } from '../motion.ts'
import { polygon, type Rect } from '../pixels.ts'

export const crew = ['새싹이', '코디', '치즈', '모카'] as const
export type Kitten = (typeof crew)[number]

const ink = '#32152e', cream = '#fff5d9', white = '#fffafa', rose = '#ff999f'
const cocoa = '#82495a', orange = '#ffb254', stripe = '#db6039'
const tux = '#48334d', lilac = '#c78af3'

// Drawing in sprite coordinates leaves the paws, eyelids, accessories and
// fire independent: changing the typing tempo never resets an idle animation.
export function drawKitten(r: Rect, name: Kitten, phase: number, ms: number, memory: number) {
  const id = crew.indexOf(name)
  const busy = memory >= busyAt
  const clock = ms + id * 470
  const wave = Math.sin(phase)
  const blink = (clock + 780) % (3300 + id * 240) < 125
  const tap = Math.abs(Math.cos(phase)) > 0.85
  const bob = (tap ? 1 : 0) + Math.round(Math.sin(clock / 530) * 0.65)
  const wag = Math.round(Math.sin(clock / (busy ? 195 : 360)) * 3)
  const fur = [white, tux, orange, cream][id]!
  const shadow = ['#edcfeb', '#332039', '#ec8042', '#e2b6ab'][id]!
  let dy = 0
  const rect: Rect = (color, x, y, w, h) => r(color, x, y + dy, w, h)
  const shape = (color: string, ...points: number[]) => polygon(rect, color, ...points)
  // An expanded silhouette gives consistent two-pixel stepped outlines.
  function outlined(color: string, ...points: number[]) {
    polygon((_, x, y, w) => {
      rect(ink,x-1,y-2,w+2,5)
      rect(ink,x-2,y-1,w+4,3)
    }, ink, ...points)
    shape(color, ...points)
  }

  if (busy) {
    const tick = Math.floor(clock / 80)
    const height = Math.round((memory - busyAt) * 0.34)
    const flare = (x: number, y: number, offset: number) => {
      const t = (tick + offset) * Math.PI / 5
      const tip = y - height + Math.round(Math.cos(t) * 3)
      const sway = Math.round(Math.sin(t) * 3)
      for (let layer = 0; layer < 3; layer++) {
        const u = tip + layer * 7, w = 11 - layer * 2
        shape(['#ff4422','#ff8e17','#ffe442'][layer]!,
          x-4,59, x-w,46, x-w+1,34+layer*6, x-5,39+layer*5,
          x-6,u+10, x+sway,u, x+sway-1,u+7, x+5,u+14, x+w,u+8,
          x+w-1,35+layer*5, x+w+2,44+layer*4, x+6,58)
      }
      const age = (tick+offset)%8
      if (offset===2 || offset===6) {
        const side = offset===2 ? -1 : 1
        const sx = x + side * 12
        const sy = 28 + sway
        shape('#ff5121',sx,49, sx-side*4,38, sx+side*2,sy, sx+side,34, sx+side*4,32, sx+side*3,43)
        rect('#ff9d1c',sx,38,2,5)
        rect('#ff8520',sx+side*4,30-age*2,2,age<4?3:1)
      }
      rect(age < 4 ? '#ff9019' : '#ff4221',x-8+sway,y+7-age*2,2,age<5?4:2)
    }
    flare(24,19,2); flare(78,18,6)
    if (id === 2) { flare(38,20,4); flare(62,20,0) }
  }

  // The tail bends at its base; the desk and laptop stay fixed.
  if (id === 3) {
    outlined(cocoa, 32,61,19,59,15,54,14,46,17,36,23,32+wag,29,33+wag,31,38+wag,26,48,33,54)
    shape('#57324b',15,47,21,52,26,47,32,52,31,60,19,58,15,53)
    shape('#ae6c6d',17,42,19,36,24,33+wag,27,34+wag,21,38,20,42)
  } else if (id === 2) {
    outlined(orange,32,60,22,59,17,53,16,44,19,36+wag,24,33+wag,29,34+wag,31,38+wag,27,45,29,52,35,56)
    shape(stripe,17,43,19,39+wag,26,40+wag,28,44,22,42)
    shape(stripe,17,49,17,46,26,46,26,50,21,48)
    shape(stripe,20,56,18,53,26,51,29,55)
  } else {
    outlined(fur,35,60,26,60,20,56,18,51,18,45+wag,21,42+wag,25,42+wag,27,45+wag,24,50,26,54,35,54)
    shape(shadow,19,50,21,53,26,56,35,56,35,60,26,59,21,56)
  }
  outlined(fur,28,62,29,53,37,45,61,46,66,62)
  shape(shadow,29,62,30,53,36,50,35,58,46,62)
  if (id===1) shape(white,44,62,47,52,58,51,58,62)

  dy = bob - [4,1,5,2][id]!
  if (id === 0) {
    // Broad cheeks, pink ear linings, two independently flexing leaves.
    const lean = Math.round(2*Math.sin(clock/245) + wave)
    outlined('#6fbb41',47,27,47,21,42,20,39+lean,17,39+lean,14,44+lean,14,49,18,54+lean,15,58+lean,15,57+lean,19,53,22,50,22,50,27)
    shape('#a6e650',40+lean,15,44+lean,15,48,19,44,19,41+lean,17)
    shape('#b8ef63',51,20,54+lean,16,57+lean,16,55+lean,19)
    rect('#e0f994',41+lean,15,3,1)
    outlined(white,28,42,32,34,34,25,37,23,40,24,45,28,60,28,66,24,69,24,72,28,73,35,76,42,76,49,71,54,64,56,41,56,33,53,28,48)
    shape('#edcfeb',28,42,31,47,37,52,46,54,66,54,72,51,69,55,62,56,41,56,33,53,28,48)
    shape(rose,36,33,37,27,42,30); shape(rose,64,30,68,27,70,33)
  } else if (id === 1) {
    outlined(tux,30,37,31,22,34,14,37,13,45,19,59,19,66,13,69,13,72,19,74,36,72,46,65,52,55,54,38,52,31,47)
    shape(rose,34,26,36,16,42,22); shape(rose,62,22,67,16,70,26)
    shape('#35203e',31,39,39,47,47,49,43,53,34,50)
    shape(white,43,52,50,46,55,37,58,37,62,44,69,48,64,52,54,54)
    for (const x of [36,66]) { rect(cream,x,45,5,1); rect(cream,x,48,4,1) }
    const bounce = Math.round(Math.sin(phase*2)*1.1)
    dy += bounce
    outlined(lilac,29,34,31,28,36,23,44,19,58,19,67,23,72,28,74,35,70,35,67,29,61,25,55,23,46,23,39,26,34,31,33,35)
    rect('#f7d9ff',44,19,14,1)
    for (const x of [24,73]) {
      const w = x===24 ? 13 : 8
      outlined('#9354c7',x,34,x+3,30,x+w-2,30,x+w,34,x+w,42,x+w-3,45,x+3,45,x,42)
      rect(lilac,x+1,33,w-3,9); rect('#edc4ff',x+2,31,w-5,2)
    }
    rect(white,27,37,7,2); rect(white,30,34,1,8)
    dy -= bounce
  } else if (id === 2) {
    // A low, loaf-shaped tabby rather than a recolour of the round head.
    outlined(orange,26,59,25,51,29,44,37,39,41,38,42,34,46,32,51,33,59,33,66,32,70,33,71,37,76,42,78,48,76,55,69,60,36,61)
    shape('#f39347',26,53,30,56,37,59,50,60,33,61,26,59)
    shape(cream,40,60,41,53,45,49,54,48,57,45,60,45,64,48,76,48,70,60)
    for (const x of [50,55,60]) shape(stripe,x,33,x+3,33,x+6,37,x+6,41,x+4,40,x+3,37)
    shape(stripe,36,40,38,40,36,45,37,50,34,48,33,44)
    shape(stripe,31,43,33,43,31,49,33,53,30,52,29,47)
    shape('#f58c51',42,37,44,34,48,35,47,37)
    rect(cream,41,49,5,2)
  } else {
    outlined(cream,26,36,31,32,30,29,35,30,37,20,39,18,46,24,51,23,57,23,64,17,67,18,71,29,76,30,74,33,79,38,75,39,78,43,72,44,72,48,67,47,65,51,58,50,54,52,44,51,40,49,36,51,34,47,29,47,31,43,25,42,29,38)
    shape(cocoa,35,30,37,20,39,18,47,24,42,25,40,28)
    shape(cocoa,57,23,64,17,67,18,71,30,67,28,63,25)
    shape('#eea397',38,26,39,21,43,25); shape('#eea397',62,23,65,20,67,26)
    shape('#c08b7b',40,36,47,31,52,31,56,28,60,29,66,32,71,37,68,43,64,45,55,46,46,44,41,41)
    shape('#e3ada0',49,42,55,38,62,40,65,43,59,46,53,46)
    rect('#dbaca2',36,38,5,1); rect('#dbaca2',37,41,4,1)
    rect('#dbaca2',69,38,5,1); rect('#dbaca2',69,41,4,1)
    const flap = Math.round(Math.cos(clock/165)*1.5)
    outlined('#df3441',36,50,45,52,58,52,53,55,46,55,48,60,41,56,34+flap,59,37,54)
    rect('#ff7055',38,51,4,3); rect('#fa694f',44,53,5,1)
  }

  drawFace(rect, name, busy, blink)
  dy = 0
  // Two articulated paws alternate contact and lift. The key below sinks on contact.
  rect(ink,39,60,40,3); rect('#ac72d3',44,60,32,2)
  for (const side of [-1,1]) {
    const x = side<0 ? 39 : 51
    const lift = Math.round(Math.max(0,side*wave)*(busy?4:3))
    const y = 61-lift
    if(lift>0) rect('#f5cbff',x+3,59,5,1)
    outlined(id===3?cocoa:id===2?cream:white,x,y-1,x+1,y-4,x+4,y-5,x+7,y-5,x+9,y-4,x+9,y-1,x+7,y,x+2,y)
    rect(id===3?'#55324a':'#e9c8cd',x+3,y-2,1,2)
    rect(id===3?'#55324a':'#e9c8cd',x+6,y-2,1,2)
    if (busy && lift>=4 && side<0) {
      rect(ink,33,y-2,1,3); rect(ink,34,y-4,1,2)
    }
  }
  outlined('#b478df',61,60,69,50,71,49,85,49,85,51,80,61,61,61)
  shape('#dcaff5',63,59,69,50,71,49,85,49,84,51,71,51,65,59)
  shape('#9059ba',62,59,79,59,84,52,80,61,61,61)
  rect(white,73,54,2,2); rect(white,76,54,2,2)
  rect(white,74,56,3,1); rect(white,75,57,1,1)
  for (const leg of [29,73]) {
    rect(ink,leg-2,66,10,8); rect('#da7941',leg,67,6,5); rect('#ffac54',leg,69,5,3)
  }
  outlined('#f3a149',24,64,25,63,79,63,80,64,80,67,24,67)
  rect('#ffcf70',25,63,54,2); rect('#ffe293',26,63,24,1)
  rect('#dd7340',25,66,54,1)
  rect('#e48136',29,65,6,1); rect('#ffde87',66,64,9,1)
  if (tap && busy) rect('#ffeaf8',75,55,1,1)
}
