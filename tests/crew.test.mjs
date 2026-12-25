import test from 'node:test'
import assert from 'node:assert/strict'
import { crew, drawKitten } from '../src/preview/crew.ts'
import { width, height } from '../src/pixels.ts'

function frame(name, time, memory, phase) {
  const pixels = new Array(width * height)
  drawKitten(
    (color, x, y, w, h) => {
      assert.ok([x, y, w, h].every(Number.isInteger))
      assert.ok(x >= 0 && y >= 0 && w >= 0 && h >= 0 && x + w <= width && y + h <= height)
      for (let j = y; j < y + h; j++) pixels.fill(color, j * width + x, j * width + x + w)
    },
    name,
    phase,
    time,
    memory,
  )
  return pixels
}

for (const name of crew) {
  test(name + ' animates independently of the desk and switches at 75%', () => {
    const first = frame(name, 400, 74, 0)
    const typing = frame(name, 400, 74, Math.PI / 2)
    const hot = frame(name, 400, 75, 0)
    assert.notDeepEqual(first.slice(53 * width, 61 * width), typing.slice(53 * width, 61 * width))
    assert.deepEqual(first.slice(63 * width), hot.slice(63 * width))
    assert.ok(!first.includes('#ff4422') && hot.includes('#ff4422'))
    // The two dividers in the clenched teeth must stay visible behind raised paws.
    const dividers = (pixels) => pixels.filter((color) => color === '#b585ac').length
    assert.equal(dividers(first), 0)
    assert.equal(dividers(hot), 6)
    assert.equal(dividers(frame(name, 400, 75, Math.PI / 2)), 6)
    const signature = { 새싹이: '#ff9ca4', 코디: '#ffe337', 모카: '#348fff' }[name]
    if (signature) assert.ok(first.includes(signature) && hot.includes(signature))
    for (let i = 0; i < 64; i++) frame(name, i * 80, 100, (i * Math.PI) / 8)
  })
}
