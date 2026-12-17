import assert from 'node:assert/strict'

import {
  clampPlaybackFrameIndex,
  displayToLogicalFrame,
  logicalToDisplayFrame,
  playbackEndDisplayIndex,
  resolvePlaybackDisplayStep,
} from './dynamicsPlayback.js'

assert.equal(clampPlaybackFrameIndex(-2, 5), 0)
assert.equal(clampPlaybackFrameIndex(9, 5), 4)
assert.equal(clampPlaybackFrameIndex(2, 0), 0)
assert.equal(logicalToDisplayFrame(0, 5, 2), 0)
assert.equal(logicalToDisplayFrame(2, 5, 2), 6)
assert.equal(logicalToDisplayFrame(4, 5, 2), 12)
assert.equal(playbackEndDisplayIndex(5, 2), 12)
assert.equal(playbackEndDisplayIndex(1, 2), 0)
assert.equal(displayToLogicalFrame(2, 5, 2), 0)
assert.equal(displayToLogicalFrame(3, 5, 2), 1)
assert.equal(displayToLogicalFrame(12, 5, 2), 4)
assert.equal(displayToLogicalFrame(99, 5, 2), 4)
assert.equal(displayToLogicalFrame(4, 5, 0), 4)
assert.deepEqual(resolvePlaybackDisplayStep(0, 0, 4, 100), {
  displayIndex: 0,
  ended: false,
})
assert.deepEqual(resolvePlaybackDisplayStep(250, 0, 4, 100), {
  displayIndex: 2,
  ended: false,
})
assert.deepEqual(resolvePlaybackDisplayStep(900, 0, 4, 100), {
  displayIndex: 4,
  ended: true,
})
assert.deepEqual(resolvePlaybackDisplayStep(100, 4, 4, 100), {
  displayIndex: 4,
  ended: true,
})

console.log('PASS: dynamics playback maps logical frames and stops at the last frame')