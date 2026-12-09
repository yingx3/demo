import assert from 'node:assert/strict'

import { buildDynamicsRenderResult } from './dynamicsResult.js'

const source = {
  outputBase: '/ng/pro/job',
  ascBase: '/ng/pro/job/frames',
  terrainAsc: '/ng/pro/job/frames/terrain.asc',
  frameFiles: ['h1.asc'],
  frameCount: 1,
  bbox: [94, 29, 95, 30],
  meta: { terrainMin: 1000, terrainMax: 1200, globalMax: 20 },
}

const result = buildDynamicsRenderResult(source)

assert.equal(result.status, 'ok')
assert.equal(result.terrainAsc, source.terrainAsc)
assert.equal(result.ascBase, source.ascBase)
assert.deepEqual(result.meta, source.meta)
console.log('PASS: dynamics render result preserves terrainAsc')