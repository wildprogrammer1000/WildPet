import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { frameAt, frames, columns, cycles, width, height, paintFrame } from '../src/film.ts'
import names from '../src/characters.json' with { type: 'json' }

test('both clips loop and keep the same paw on each beat', () => {
  for (const busy of [false, true]) {
    const stride = frames / cycles[Number(busy)]
    for (let tap = 0; tap < 48; tap++) {
      const frame = frameAt((tap + 0.5) * Math.PI, busy)
      assert.equal(frame, (((tap + 0.5) * stride) / 2) % frames)
    }
  }
})

test('every selectable character has two RGBA sheets with the expected frame grid', () => {
  for (const cat of Object.keys(names)) {
    for (const mode of ['calm', 'busy']) {
      const png = readFileSync(new URL('../artwork/frames/' + cat + '-' + mode + '.png', import.meta.url))
      assert.equal(png.readUInt32BE(16), columns * width)
      assert.equal(png.readUInt32BE(20), (frames / columns) * height)
      assert.equal(png[25], 6) // RGBA
    }
  }
})

test('drawing clears the old character and crops one cell at a time, including row boundaries', () => {
  const sheet = {}
  const calls = []
  const ctx = {
    clearRect: (...args) => calls.push(['clear', ...args]),
    drawImage: (...args) => calls.push(['draw', ...args]),
  }
  for (let i = 0; i < frames; i++) {
    paintFrame(ctx, sheet, i)
    const x = (i % columns) * width
    const y = Math.floor(i / columns) * height
    assert.deepEqual(calls.splice(0), [
      ['clear', 0, 0, width, height],
      ['draw', sheet, x, y, width, height, 0, 0, width, height],
    ])
  }
})

test('all rendered frames have inked edges, with a stationary desk and laptop', async (t) => {
  const { spawnSync } = await import('node:child_process')
  const { prepare } = await import('../scripts/film-art.mjs')
  const board = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', 'artwork/frames/concepts.png', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'],
    { maxBuffer: 5 * 1024 * 1024 },
  )
  if (board.error?.code === 'ENOENT') return t.skip('Rendering requires FFmpeg')
  assert.equal(board.status, 0, board.stderr.toString())

  const edgeColors = new Set([0x350e2b, 0xff421b, 0xff8917, 0xffdc36])
  let reference
  for (let index = 0; index < 8; index++) {
    const render = prepare(board.stdout, index)
    for (let frame = 0; frame < frames; frame++) {
      const pixels = render(frame)
      reference ??= pixels
      const label = 'clip ' + index + ', frame ' + frame
      assert.deepEqual(pixels.subarray(4 * width * 114), reference.subarray(4 * width * 114), label)
      for (let y = 88; y < 108; y++) {
        const offset = (y * width + 110) * 4
        assert.deepEqual(pixels.subarray(offset, offset + 80), reference.subarray(offset, offset + 80), label)
      }
      for (let i = 0; i < pixels.length; i += 4) {
        if (!pixels[i + 3]) continue
        if (pixels[i - 1] && pixels[i + 7] && pixels[i - width * 4 + 3] && pixels[i + width * 4 + 3]) continue
        assert.ok(edgeColors.has(pixels.readUIntBE(i, 3)), label + ': exposed fill at pixel ' + i / 4)
      }
    }
    assert.deepEqual(render(frames), render(0), 'loop seam in clip ' + index)
  }
})
