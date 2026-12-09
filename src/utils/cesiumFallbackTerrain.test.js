import test from 'node:test'
import assert from 'node:assert/strict'

import {
  computeCesiumFallbackPlan,
  fillMissingHeights,
  parseAsciiGrid,
  serializeAsciiGrid,
} from './cesiumFallbackTerrain.js'

const sourceAsc = `ncols 4
nrows 4
xllcorner 1000
yllcorner 2000
cellsize 30
NODATA_value -9999
0 0 0 0
0 2 3 0
0 0 0 0
0 0 0 0
`

test('builds a capped UTM fallback plan around the nonzero source cells', () => {
  const plan = computeCesiumFallbackPlan(sourceAsc, {
    flowAzimuth: 180,
    downstreamExtensionM: 12000,
    maxDomainCells: 40000,
    cellSize: 30,
  })
  assert.equal(plan.cellsize, 30)
  assert.ok(plan.ncols > 0 && plan.nrows > 0)
  assert.ok(plan.cellCount <= 40000)
  assert.ok(plan.domain.x0 <= plan.source.x0)
  assert.ok(plan.domain.x1 >= plan.source.x1)
  assert.ok(plan.domain.y0 <= plan.source.y0)
  assert.ok(plan.domain.y1 >= plan.source.y1)
  assert.ok(plan.padding.south > plan.padding.north)
})

test('serializes a georeferenced ASC that can be parsed again', () => {
  const text = serializeAsciiGrid({
    ncols: 3,
    nrows: 2,
    xllcorner: 500000,
    yllcorner: 3000000,
    cellsize: 30,
    values: [1, 2, 3, 4, 5, 6],
  })
  const parsed = parseAsciiGrid(text)
  assert.equal(parsed.ncols, 3)
  assert.equal(parsed.nrows, 2)
  assert.equal(parsed.xllcorner, 500000)
  assert.equal(parsed.yllcorner, 3000000)
  assert.deepEqual(parsed.values, [1, 2, 3, 4, 5, 6])
})

test('fills isolated invalid Cesium samples from neighboring heights', () => {
  const values = [100, 101, NaN, 103, NaN, 105]
  const filled = fillMissingHeights(values, 2, 3)
  assert.equal(filled.length, values.length)
  assert.ok(filled.every(Number.isFinite))
  assert.ok(Math.abs(filled[2] - 102) < 2)
  assert.ok(Math.abs(filled[4] - 104) < 2)
})