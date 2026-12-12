import test from 'node:test'
import assert from 'node:assert/strict'

import {
  basinALevelMap,
  basinCodeMatches,
  featureParentBasinCode,
  filterGullyGeoJsonByBasinCodes,
  hazardFromCf,
  summarizeGullyGeoJson,
  summarizeSusceptibilityGeoJson,
  updateSusceptibilitySummaryFromBasin,
} from './glacierRiskChain.js'

const basinFeature = (id, level, probability) => ({
  type: 'Feature',
  properties: { Id: id, susc_class: level, prob: probability },
  geometry: null,
})

const gullyFeature = (code, basinCode) => ({
  type: 'Feature',
  properties: { sample_id: code, basin_code: basinCode },
  geometry: null,
})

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

test('keeps per-basin probability and A level from stage one', () => {
  const summary = summarizeSusceptibilityGeoJson({
    type: 'FeatureCollection',
    features: [
      basinFeature('BAS-1', '极高', 0.91),
      basinFeature('BAS-2', '低', 0.12),
    ],
  })
  assert.equal(summary.highCount, 1)
  assert.deepEqual(summary.highBasinCodes, ['BAS-1'])
  assert.deepEqual(summary.basinResults['BAS-1'], {
    code: 'BAS-1', probability: 0.91, level: '极高', aLevel: 'A1',
  })
  assert.equal(summary.basinResults['BAS-2'].aLevel, 'A3')
  assert.deepEqual(basinALevelMap(summary), { 'BAS-1': 'A1', '1': 'A1', 'BAS-2': 'A3', '2': 'A3' })
})

test('updates stage-two A levels after a single basin scenario', () => {
  const summary = summarizeSusceptibilityGeoJson({
    type: 'FeatureCollection',
    features: [basinFeature('BAS-1', '低', 0.12)],
  })
  const updated = updateSusceptibilitySummaryFromBasin(summary, 'BAS-1', {
    probability: 0.82,
    level: '高',
  })
  assert.equal(updated.counts['低'], 0)
  assert.equal(updated.counts['高'], 1)
  assert.equal(updated.highCount, 1)
  assert.deepEqual(updated.highBasinCodes, ['BAS-1'])
  assert.equal(updated.basinResults['BAS-1'].aLevel, 'A2')
})

test('applies the A by B hazard matrix in the same way as the backend', () => {
  assert.deepEqual(hazardFromCf(-8.8, -8.572, 'A1'), {
    bLevel: 'B3', aLevel: 'A1', hazKey: 'II', hazLabel: 'Ⅱ级 较高',
    isDam: true, cfStat: '可能堵江', kRatio: Math.exp(-8.572 + 8.8),
  })
  assert.equal(hazardFromCf(-7.9, -8.572, 'A3').hazKey, 'IV')
  assert.equal(hazardFromCf(-9.5, -8.572, 'A2').hazKey, 'I')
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

test('strictly filters refined gullies by the selected parent basins', () => {
  const geojson = {
    type: 'FeatureCollection',
    features: [gullyFeature('G-1', 'BAS-1'), gullyFeature('G-2', 'BAS-2')],
  }
  const filtered = filterGullyGeoJsonByBasinCodes(geojson, ['BAS-1'])
  assert.equal(filtered.totalCount, 2)
  assert.equal(filtered.matchedCount, 1)
  assert.equal(filtered.geojson.features[0].properties.sample_id, 'G-1')
})

test('summarizes only the currently linked gully scope', () => {
  const summary = summarizeGullyGeoJson({
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { haz_label: 'Ⅰ级 高', cf_stat: '可能堵江', is_dam: '是' } },
      { type: 'Feature', properties: { haz_label: 'Ⅳ级 低', cf_stat: '未达堵江阈值', is_dam: '否' } },
      { type: 'Feature', properties: { haz_label: '未参与计算', cf_stat: '参数不完整' } },
    ],
  })
  assert.deepEqual(summary, {
    total: 3,
    computed: 2,
    excluded: 1,
    dam: 1,
    levels: { I: 1, II: 0, III: 0, IV: 1, NA: 1 },
  })
})

test('matches basin codes across numeric and prefixed formats', () => {
  assert.equal(basinCodeMatches('BAS-008', '8'), true)
  assert.equal(basinCodeMatches('84', 'BAS-084'), true)
  assert.equal(basinCodeMatches('BAS-008', 'BAS-009'), false)
})
test('prefers v4_id over basin_code for parent-basin navigation', () => {
  assert.equal(featureParentBasinCode({
    properties: { basin_code: 'BAS-008', v4_id: 84 },
  }), '84')
  assert.equal(featureParentBasinCode({
    properties: { basin_code: 'BAS-008' },
  }), 'BAS-008')
})
