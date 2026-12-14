import assert from 'node:assert/strict'

import {
  extractRiskSourceLineStrings,
  riskSourceOverlayPriority,
} from './riskSourceOverlay.js'

assert.deepEqual(
  extractRiskSourceLineStrings({
    type: 'LineString',
    coordinates: [[95, 30], [95.1, 30.1]],
  }),
  [[[95, 30], [95.1, 30.1]]],
)
assert.deepEqual(
  extractRiskSourceLineStrings({
    type: 'MultiLineString',
    coordinates: [[[94, 29], [94.1, 29.1]], [[95, 30], [95.1, 30.1]]],
  }).length,
  2,
)
assert.deepEqual(
  extractRiskSourceLineStrings({ type: 'Point', coordinates: [95, 30] }),
  [],
)
assert.ok(riskSourceOverlayPriority(61032) > riskSourceOverlayPriority(61031))
assert.ok(riskSourceOverlayPriority(61031) > riskSourceOverlayPriority(62013))

console.log('PASS: risk source line overlays normalize and prioritize water layers')
