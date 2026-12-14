import assert from 'node:assert/strict'

import { buildAscVolumeModel, normalizeRasterValues } from './ascVolumeModel.js'

const result = {
  ascBase: '/ng/avaflow_alpha/job/frames',
  terrainAsc: '/ng/avaflow_alpha/job/frames/terrain.asc',
  frameFiles: ['h_000001.asc', 'h_000002.asc'],
  bbox: [94.8, 29.6, 95.1, 29.9],
  meta: {
    ncols: 1000,
    nrows: 500,
    cellsize: 30,
    centerLon: 94.95,
    centerLat: 29.75,
    globalMax: 80,
    terrainMin: 2700,
    terrainMax: 4200,
    frameLabels: [1, 3],
  },
}

const model = buildAscVolumeModel(result, { maxDimension: 500 })

assert.equal(model.width, 500)
assert.equal(model.height, 250)
assert.equal(model.verticalSpan, 1580)
assert.equal(model.widthMeters, 30000)
assert.equal(model.heightMeters, 15000)
assert.equal(model.terrainUrl, result.terrainAsc)
assert.equal(model.frameUrls.length, 2)
assert.equal(model.frameUrls[0], '/ng/avaflow_alpha/job/frames/h_000001.asc')
assert.deepEqual(model.frameLabels, [1, 3])

assert.throws(
  () => buildAscVolumeModel({ ...result, terrainAsc: '' }),
  /terrain ASC/i,
)
console.log('PASS: ASC volume model builds a valid 3D render contract')
const normalized = Array.from(normalizeRasterValues([2700, 3200, 4200], 2700, 4200))
assert.equal(normalized[0], 0)
assert.ok(Math.abs(normalized[1] - 1 / 3) < 1e-6)
assert.equal(normalized[2], 1)
console.log('PASS: ASC volume raster values normalize into shader space')
