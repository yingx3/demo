import assert from 'node:assert/strict'

import { resolveAscMeshFrame } from './ascMeshPlayback.js'

assert.deepEqual(resolveAscMeshFrame(0, 4, 400), {
  currentIndex: 0,
  nextIndex: 1,
  blend: 0,
})
assert.deepEqual(resolveAscMeshFrame(200, 4, 400), {
  currentIndex: 0,
  nextIndex: 1,
  blend: 0.5,
})
assert.deepEqual(resolveAscMeshFrame(400, 4, 400), {
  currentIndex: 1,
  nextIndex: 2,
  blend: 0,
})
assert.deepEqual(resolveAscMeshFrame(1400, 4, 400), {
  currentIndex: 3,
  nextIndex: 0,
  blend: 0.5,
})
console.log('PASS: ASC mesh playback resolves fixed-time frame blending')