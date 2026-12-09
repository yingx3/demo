import assert from 'node:assert/strict'

import { applySampledTerrainCells, buildWetSampleMask } from './ascTerrainSampling.js'

const mask = buildWetSampleMask(
  [new Float32Array([0, 5, 0, 0])],
  2,
  2,
  0.02,
  0,
)
assert.equal(mask.count, 1)
assert.deepEqual(mask.indices, [1])

const padded = buildWetSampleMask(
  [new Float32Array([0, 0, 0, 0, 5, 0, 0, 0, 0])],
  3,
  3,
  0.02,
  1,
)
assert.equal(padded.count, 9)

const terrain = new Float32Array([1000, 1100, 1200])
const applied = applySampledTerrainCells(
  terrain,
  new Uint8Array([1, 1, 0]),
  [1010, NaN],
)
assert.deepEqual(Array.from(applied.values), [1010, 1100, 1200])
assert.equal(applied.missing, 1)
console.log('PASS: wet-cell Cesium terrain sampling mask and fallback work')