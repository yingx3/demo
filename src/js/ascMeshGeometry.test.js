import assert from 'node:assert/strict'

import { buildAscMeshGeometry, localNorthSouthCoordinate } from './ascMeshGeometry.js'

const geometry = buildAscMeshGeometry({
  terrain: new Float32Array([0, 0, 0, 0]),
  depth: new Float32Array([5, 0, 0, 0]),
  ncols: 2,
  nrows: 2,
  cellsize: 10,
  terrainMin: 0,
  globalMax: 5,
  verticalExaggeration: 2,
  threshold: 0.01,
  minWetCells: 1,
})

assert.ok(geometry.positions.length > 0)
assert.equal(geometry.positions.length, geometry.normals.length)
assert.equal(geometry.positions.length / 3, geometry.depths.length)
assert.ok(geometry.triangleCount >= 4)

let hasTop = false
let hasBottom = false
let hasSideNormal = false
for (let i = 0; i < geometry.positions.length; i += 3) {
  if (geometry.positions[i + 1] >= 9.99) hasTop = true
  if (geometry.positions[i + 1] <= 0.01) hasBottom = true
  if (Math.abs(geometry.normals[i + 1]) < 0.2) hasSideNormal = true
}
assert.equal(hasTop, true)
assert.equal(hasBottom, true)
assert.equal(hasSideNormal, true)
console.log('PASS: ASC mesh contains terrain-aligned top faces and vertical sidewalls')
assert.equal(localNorthSouthCoordinate(0, 10, 2), -10)
assert.equal(localNorthSouthCoordinate(2, 10, 2), 10)
console.log('PASS: ASC row 0 maps to local north (-Z)')
const isolated = buildAscMeshGeometry({
  terrain: new Float32Array([100, 100, 100, 100, 100, 100, 100, 100, 100]),
  depth: new Float32Array([0, 0, 0, 0, 5, 0, 0, 0, 0]),
  ncols: 3,
  nrows: 3,
  cellsize: 10,
  terrainMin: 100,
  globalMax: 5,
  verticalExaggeration: 1,
  threshold: 0.01,
  minWetCells: 2,
})
assert.equal(isolated.wetCellCount, 0)
assert.equal(isolated.triangleCount, 0)

const withHole = buildAscMeshGeometry({
  terrain: new Float32Array(9).fill(100),
  depth: new Float32Array([5, 5, 5, 5, 0, 5, 5, 5, 5]),
  ncols: 3,
  nrows: 3,
  cellsize: 10,
  terrainMin: 100,
  globalMax: 5,
  verticalExaggeration: 1,
  threshold: 0.01,
  minWetCells: 1,
})
assert.equal(withHole.wetCellCount, 8)
assert.equal(withHole.triangleCount, 40)
console.log('PASS: ASC mesh removes isolated wet cells and skips internal-hole sidewalls')
const invalidTerrain = buildAscMeshGeometry({
  terrain: new Float32Array([100, NaN, 100, 100]),
  depth: new Float32Array([5, 5, 5, 5]),
  ncols: 2,
  nrows: 2,
  cellsize: 10,
  terrainMin: 100,
  globalMax: 5,
  verticalExaggeration: 1,
  threshold: 0.01,
  minWetCells: 1,
})
assert.ok(Array.from(invalidTerrain.positions).every(Number.isFinite))
console.log('PASS: invalid terrain vertices never enter mesh geometry')