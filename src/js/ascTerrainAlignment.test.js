import assert from 'node:assert/strict'

import { applyBilinearCorrection } from './ascTerrainAlignment.js'

const terrain = new Float32Array([100, 200, 300, 400])
const correction = new Float32Array([10, 20, 30, 40])
const aligned = applyBilinearCorrection(terrain, 2, 2, correction, 2, 2)

assert.ok(Math.abs(aligned[0] - 110) < 1e-5)
assert.ok(Math.abs(aligned[1] - 220) < 1e-5)
assert.ok(Math.abs(aligned[2] - 330) < 1e-5)
assert.ok(Math.abs(aligned[3] - 440) < 1e-5)
console.log('PASS: terrain correction aligns ASC heights to sampled Cesium terrain')