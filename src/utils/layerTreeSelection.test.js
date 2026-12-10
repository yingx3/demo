import test from 'node:test'
import assert from 'node:assert/strict'

import { diffLayerSelection } from './layerTreeSelection.js'

test('computes added and removed leaf layers from tree check state', () => {
  assert.deepEqual(
    diffLayerSelection([611, 612, 61031], [612, 613, 61031, 61032]),
    {
      added: [613, 61032],
      removed: [611],
    },
  )
})

test('keeps order stable and ignores duplicate selections', () => {
  assert.deepEqual(
    diffLayerSelection([], [611, 611, 612]),
    { added: [611, 612], removed: [] },
  )
})