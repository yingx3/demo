import assert from 'node:assert/strict'

import { interpolateDepthFrames, resolveAscMeshFrame, resolveAscMeshPlayback } from './ascMeshPlayback.js'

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
const midpoint = interpolateDepthFrames(
  new Float32Array([0, 10, 20, 30]),
  new Float32Array([10, 20, 30, 40]),
  0.5,
)
assert.deepEqual(Array.from(midpoint), [5, 15, 25, 35])
console.log('PASS: ASC mesh playback precomposes physical depth transitions')
assert.deepEqual(resolveAscMeshPlayback(0, 4, 100), {
  currentIndex: 0,
  finished: false,
  ambientTime: 0,
})
assert.deepEqual(resolveAscMeshPlayback(250, 4, 100), {
  currentIndex: 2,
  finished: false,
  ambientTime: 0,
})
assert.deepEqual(resolveAscMeshPlayback(300, 4, 100), {
  currentIndex: 3,
  finished: true,
  ambientTime: 0,
})
assert.deepEqual(resolveAscMeshPlayback(450, 4, 100), {
  currentIndex: 3,
  finished: true,
  ambientTime: 150,
})
console.log('PASS: ASC mesh playback holds the last frame and starts ambient flow')