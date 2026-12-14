import assert from 'node:assert/strict'
import { parseASC } from './ascConverter.js'

const text = [
  'ncols 3',
  'nrows 2',
  'xllcorner 0',
  'yllcorner 0',
  'cellsize 5',
  'NODATA_value -9999',
  '1 -9999 3',
  '4 5 -9999',
].join('\n')

const grid = parseASC(text)
assert.equal(grid.values[0], 1)
assert.ok(Number.isNaN(grid.values[1]))
assert.equal(grid.values[2], 3)
assert.equal(grid.values[3], 4)
assert.equal(grid.values[4], 5)
assert.ok(Number.isNaN(grid.values[5]))
assert.deepEqual(Array.from(grid.validMask), [1, 0, 1, 1, 1, 0])
console.log('PASS: ASC NODATA remains invalid instead of becoming zero')