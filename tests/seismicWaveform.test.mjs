import test from 'node:test'
import assert from 'node:assert/strict'

import { lttbDecimate } from '../src/node/utils/seismicWaveform.js'

test('LTTB 抽稀保留首尾和尖峰', () => {
  const points = Array.from({ length: 1000 }, (_, index) => [
    index,
    index === 500 ? 100 : Math.sin(index / 10),
  ])
  const output = lttbDecimate(points, 100)
  assert.equal(output.length, 100)
  assert.deepEqual(output[0], points[0])
  assert.deepEqual(output[output.length - 1], points[points.length - 1])
  assert.equal(output.some(point => point[1] === 100), true)
})

test('点数不足阈值时原样返回', () => {
  const points = [[0, 1], [1, 2], [2, 3]]
  assert.equal(lttbDecimate(points, 100), points)
})

test('输出保持时间递增', () => {
  const points = Array.from({ length: 5000 }, (_, index) => [index * 4, Math.cos(index / 30)])
  const output = lttbDecimate(points, 3500)
  assert.equal(output.length, 3500)
  for (let index = 1; index < output.length; index += 1) {
    assert.ok(output[index][0] >= output[index - 1][0])
  }
})
