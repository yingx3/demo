import test from 'node:test'
import assert from 'node:assert/strict'

import {
  filterGullyGeoJsonByBasinCodes,
  summarizeSusceptibilityGeoJson,
} from './glacierRiskChain.js'

test('summarizes five susceptibility levels and extracts high-risk basin codes', () => {
  const summary = summarizeSusceptibilityGeoJson({
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', id: 'A', properties: { basin_code: 'A', class: '极高' }, geometry: null },
      { type: 'Feature', id: 'B', properties: { basin_code: 'B', class: 'high' }, geometry: null },
      { type: 'Feature', id: 'C', properties: { basin_code: 'C', class: '中' }, geometry: null },
      { type: 'Feature', id: 'D', properties: { basin_code: 'D', probability: 0.2 }, geometry: null },
    ],
  })
  assert.equal(summary.total, 4)
  assert.equal(summary.counts['极高'], 1)
  assert.equal(summary.counts['高'], 1)
  assert.equal(summary.counts['中'], 1)
  assert.equal(summary.counts['低'], 1)
  assert.deepEqual(summary.highBasinCodes, ['A', 'B'])
})

test('filters stage-two gullies by stage-one basin codes', () => {
  const result = filterGullyGeoJsonByBasinCodes({
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { basin_code: 'A', name: 'g1' }, geometry: null },
      { type: 'Feature', properties: { basin_code: 'C', name: 'g2' }, geometry: null },
    ],
  }, ['A'])
  assert.equal(result.totalCount, 2)
  assert.equal(result.matchedCount, 1)
  assert.equal(result.filtered, true)
  assert.equal(result.geojson.features[0].properties.name, 'g1')
})

test('matches stage-two gullies through v4_id when basin_code is different', () => {
  const result = filterGullyGeoJsonByBasinCodes({
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { basin_code: 'BAS-002', v4_id: 78 }, geometry: null },
      { type: 'Feature', properties: { basin_code: 'BAS-003', v4_id: 79 }, geometry: null },
    ],
  }, ['78'])
  assert.equal(result.matchedCount, 1)
  assert.equal(result.geojson.features[0].properties.basin_code, 'BAS-002')
})
