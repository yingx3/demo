import test from 'node:test'
import assert from 'node:assert/strict'

import {
  RISK_BASE_TREE_NODE,
  RISK_BASE_LEAF_IDS,
  RISK_SOURCE_PARENT_CHILDREN,
} from './riskSourceCatalog.js'

test('regional disaster background tree follows the requested four-part structure', () => {
  assert.deepEqual(
    RISK_BASE_TREE_NODE.children.map(node => node.name),
    ['孕灾背景', '风险源点', '输移沟道', '堵江与古灾害链事件'],
  )
})

test('regional disaster background parent unloads every tree leaf', () => {
  assert.deepEqual(RISK_SOURCE_PARENT_CHILDREN[61], RISK_BASE_LEAF_IDS)
})

test('regional disaster background tree exposes every referenced risk layer leaf', () => {
  const expected = [
    61011, 61012, 61013, 61014, 61015, 61016, 61017, 61018, 61019, 61020,
    611, 612, 61021, 61022, 61023,
    61031, 61032,
    613,
  ]
  assert.deepEqual(RISK_BASE_LEAF_IDS, expected)
})