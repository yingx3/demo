import assert from 'node:assert/strict'

import { buildAscMeshTransform } from './ascMeshTransform.js'

const transform = buildAscMeshTransform(94.95, 30.2, 2100)

assert.deepEqual(transform.position, [94.95, 30.2, 2100])
assert.deepEqual(transform.rotation, [90, 0, 0])
assert.deepEqual(transform.scale, [1, 1, 1])
console.log('PASS: ASC mesh local Y is rotated into world-up')