import assert from 'node:assert/strict'
import test from 'node:test'
import { keysPerSecond, limits, loadFor, renderHz, smooth } from '../src/motion.ts'

test('either resource can drive the pet, or the user can isolate one', () => {
  for (const reading of [
    { cpu: 100, memory: 20 },
    { cpu: 20, memory: 100 },
  ]) {
    assert.equal(loadFor(reading, 'higher'), 100)
    assert.equal(loadFor(reading, 'cpu'), reading.cpu)
    assert.equal(loadFor(reading, 'memory'), reading.memory)
  }
})

test('each speed preset increases monotonically with load and stays bounded', () => {
  assert.equal(keysPerSecond(100), 12)
  assert.equal(keysPerSecond(50, 8), 2.6)
  for (const limit of limits) {
    assert.equal(keysPerSecond(-1, limit), 0.8)
    for (let percent = 1; percent <= 100; percent++) {
      const rate = keysPerSecond(percent, limit)
      assert.ok(rate > keysPerSecond(percent - 1, limit))
      assert.ok(renderHz(rate) >= 3 * rate && renderHz(rate) <= 60)
    }
    assert.equal(keysPerSecond(105, limit), limit)
  }
})

test('smoothing responds to changes without overshoot', () => {
  assert.equal(smooth(50, 50), 50)
  assert.equal(smooth(74.99, 75), 75)
  assert.ok(smooth(60, 80) > 60 && smooth(60, 80) < 80)
  assert.ok(smooth(80, 60) > 60 && smooth(80, 60) < 80)
})
