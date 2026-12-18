import test from 'node:test'
import assert from 'node:assert/strict'

import {
  RISK_BASE_TREE_NODE,
  RISK_BASE_LEAF_IDS,
  RISK_SOURCE_PARENT_CHILDREN,
  RISK_GLACIER_TREE_NODE,
  RISK_GLACIER_LEAF_IDS,
  RISK_SOURCE_LAYER_MAP,
  RISK_SOURCE_FIELD_LABELS,
  RISK_SOURCE_TREE_NODE,
} from './riskSourceCatalog.js'

test('regional disaster background tree follows the requested four-part structure', () => {
  assert.equal(RISK_BASE_TREE_NODE.name, '区域灾害本底数据')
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
    61041, 61042, 61043, 61044, 61045, 61046, 61047, 61048,
    611, 612, 61021, 61022, 61023,
    61031, 61032, 62012, 62013, 62014,
    613, 622, 623, 62022,
  ]
  assert.deepEqual(RISK_BASE_LEAF_IDS, expected)
})

test('moved glacier debris-flow layers are nested in regional base groups', () => {
  const transport = RISK_BASE_TREE_NODE.children.find(node => node.id === 6103)
  const damming = RISK_BASE_TREE_NODE.children.find(node => node.id === 6104)
  assert.deepEqual(transport.children.map(node => node.id), [61031, 61032, 6202])
  assert.deepEqual(
    transport.children.find(node => node.id === 6202).children.map(node => node.id),
    [62012, 62013, 62014],
  )
  assert.deepEqual(damming.children.map(node => node.id), [613, 6203, 62022])
  assert.deepEqual(
    damming.children.find(node => node.id === 6203).children.map(node => node.id),
    [622, 623],
  )
  assert.deepEqual(RISK_SOURCE_PARENT_CHILDREN[6202], [62012, 62013, 62014])
  assert.deepEqual(RISK_SOURCE_PARENT_CHILDREN[6203], [622, 623])
})

test('remaining glacier risk data and its entry are hidden', () => {
  assert.equal(RISK_SOURCE_TREE_NODE.children.some(node => node.id === 62), false)
  assert.equal(RISK_GLACIER_TREE_NODE.hidden, true)
  assert.deepEqual(RISK_GLACIER_TREE_NODE.children, [])
  assert.deepEqual(RISK_GLACIER_LEAF_IDS, [])
  for (const id of [621, 62011, 62021]) {
    assert.equal(RISK_BASE_LEAF_IDS.includes(id), false, String(id))
  }
})

test('ice-rock four-step delivery layers are appended without changing old layer ids', () => {
  const expectedNames = [
    'spi', 'terrain_roughness', 'relief_amplitude', 'dissection_depth',
    'elev_cv', 'local_relief', 'uplift_zone_code', 'human_influence_hii',
    'slope_units_10604', 'slope_landslide_susc_3lvl',
    'glacier_velocity_2017_2018_ma', 'ice_rock_avalanche_zones_101',
    'ice_rock_avalanche_zones_code', 'historical_ice_rock_events_11',
    'glacier_inventory_study_area', 'risk_sources_and_review_pts_20',
    'review_targets_evidence_2',
  ]
  for (const name of expectedNames) {
    assert.equal(
      [...RISK_SOURCE_LAYER_MAP.values()].filter(item => item.layerName === name).length,
      1,
      name,
    )
  }
  assert.equal(RISK_SOURCE_LAYER_MAP.get(64034).kind, 'point')
  assert.equal(RISK_SOURCE_LAYER_MAP.get(64041).kind, 'point')
  assert.equal(RISK_SOURCE_LAYER_MAP.get(64032).kind, 'vector')
  assert.equal(RISK_SOURCE_LAYER_MAP.get(64033).kind, 'raster')
  assert.ok(RISK_SOURCE_FIELD_LABELS.risk_sources_and_review_pts_20.vol_m3.includes('待填'))
})

test('ice-rock step groups are children of the existing model node', () => {
  const modelNode = RISK_SOURCE_TREE_NODE.children.find(node => node.id === 64)
  assert.equal(modelNode.name, '冰岩崩灾害链风险源判识模型')
  assert.deepEqual(
    modelNode.children.map(node => node.id),
    [6401, 6402, 6403, 6404],
  )
  assert.deepEqual(modelNode.children.find(node => node.id === 6403).children.map(node => node.id), [64031, 64032, 64033, 64034, 64035])
  assert.deepEqual(modelNode.children.find(node => node.id === 6404).children.map(node => node.id), [64041, 64042])
})
