import test from 'node:test'
import { ICE_ROCK_VQ_PRESETS } from '../config/iceRockRiskVqPresets.js'
import assert from 'node:assert/strict'
import {
  ICE_ROCK_MODEL_NAME,
  buildVqPropertyPatch,
  computeVqTrial,
  expandBuiltInIceRockData,
  normalizeId,
  parseCsv,
  prepareIceRockResultData,
  toBooleanFlag,
  toFiniteNumber,
} from './iceRockRiskChain.js'

test('ice-rock model name uses the simplified display label', () => {
  assert.equal(ICE_ROCK_MODEL_NAME, '冰岩崩灾害链风险源判识模型')
})

test('parseCsv handles BOM, quoted commas and blank rows', () => {
  const rows = parseCsv('\uFEFF点位编号_PT_ID,名称_已修复截断\n19,新增重点核查点_5863\n20,"带,逗号"\n\n')
  assert.equal(rows.length, 2)
  assert.equal(rows[0]['点位编号_PT_ID'], '19')
  assert.equal(rows[1]['名称_已修复截断'], '带,逗号')
})

test('number, flag and id helpers normalize delivery values', () => {
  assert.equal(toFiniteNumber('0.6006'), 0.6006)
  assert.equal(toFiniteNumber(''), null)
  assert.equal(toBooleanFlag('1.0'), true)
  assert.equal(toBooleanFlag('否'), false)
  assert.equal(normalizeId('5863.0'), '5863')
  assert.equal(normalizeId('REV-5863'), 'REV-5863')
})

test('computeVqTrial returns the four damming thresholds', () => {
  const query = 1000
  const vFull = 891 * Math.pow(query, 0.9516)
  const full = computeVqTrial(vFull, query)
  assert.equal(full.gradeKey, 'veryHigh')
  assert.ok(Math.abs(full.ratio - 1) < 1e-9)

  const twoThirds = computeVqTrial((2 / 3) * vFull, query)
  assert.equal(twoThirds.gradeKey, 'high')
  const oneHalf = computeVqTrial(0.5 * vFull, query)
  assert.equal(oneHalf.gradeKey, 'medium')
  const oneThird = computeVqTrial((1 / 3) * vFull, query)
  assert.equal(oneThird.gradeKey, 'low')
  const below = computeVqTrial(0.2 * vFull, query)
  assert.equal(below.gradeKey, 'veryLow')
  assert.equal(computeVqTrial(0, query), null)
  assert.equal(computeVqTrial(1, -1), null)
})

test('buildVqPropertyPatch stores the trial values for map popups', () => {
  const trial = computeVqTrial(2000000, 1900)
  const patch = buildVqPropertyPatch(trial)
  assert.equal(patch.vol_m3, 2000000)
  assert.equal(patch.q_m3s, 1900)
  assert.equal(patch.vq_ratio, trial.ratio)
  assert.equal(patch.vq_grade, trial.gradeLabel)
})

test('demo V-Q presets cover all 20 risk points and produce damming grades', () => {
  const ids = Object.keys(ICE_ROCK_VQ_PRESETS)
  assert.equal(ids.length, 20)
  const grades = new Set()
  for (let index = 1; index <= 20; index += 1) {
    const preset = ICE_ROCK_VQ_PRESETS[String(index)]
    assert.ok(preset)
    assert.ok(preset.vol_m3 > 0)
    assert.ok(preset.q_m3s > 0)
    const trial = computeVqTrial(preset.vol_m3, preset.q_m3s)
    assert.ok(trial?.gradeLabel)
    grades.add(trial.gradeKey)
  }
  assert.deepEqual([...grades].sort(), ['high', 'low', 'medium', 'veryHigh', 'veryLow'])
})
test('prepareIceRockResultData joins audit CSV and point CSV without changing geometry', () => {
  const poly = { type: 'Polygon', coordinates: [[[95, 29], [95.1, 29], [95.1, 29.1], [95, 29]]] }
  const point = { type: 'Point', coordinates: [95.05, 29.05] }
  const prepared = prepareIceRockResultData({
    slopeUnits: {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: poly, properties: { su_id: 5863, area_km2: 1.2, susc_lvl: 3, susc_cn: '高易发', ice_code: 1, ice_cn: '自动筛选' } }],
    },
    riskZones: {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: poly, properties: { su_id: 5863, v_max: 117.31, ice_code: 1, ice_cn: '自动筛选' } }],
    },
    evidence: {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: poly, properties: { su_id: 5863, evid_type: 'rear_catch', area_km2: 0.5 } }],
    },
    points: {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: point, properties: { pt_id: 19, su_id: 5863, ref_id: 'REV-5863', type_cn: '新增冰岩崩重点核查点', origin: 'Review' } }],
    },
    auditRows: [{ '斜坡单元编号_SU_ID': '5863', '陡坡源斑面积_km2': '0.1025', '后端汇水面积比': '5.3171' }],
    pointRows: [{ '点位编号_PT_ID': '19', '参考失稳体积_m3': '2500000', '参考失稳体积_万m3': '250' }],
  })
  const zone = prepared.riskZones.features[0].properties
  assert.equal(zone.src_km2, 0.1025)
  assert.equal(zone.ratio, 5.3171)
  const pt = prepared.points.features[0].properties
  const preset19 = ICE_ROCK_VQ_PRESETS['19']
  assert.equal(pt.origin, 'Review')
  assert.equal(pt.reference_vol_m3, 2500000)
  assert.equal(pt.vol_m3, preset19.vol_m3)
  assert.equal(pt.q_m3s, preset19.q_m3s)
  assert.equal(pt.vq_grade, computeVqTrial(preset19.vol_m3, preset19.q_m3s).gradeLabel)
  assert.equal(prepared.summary.slopeCount, 1)
  assert.equal(prepared.summary.reviewCount, 1)
  assert.equal(prepared.summary.withReferenceVolumeCount, 1)
})
test('expandBuiltInIceRockData rebuilds built-in GeoJSON collections', () => {
  const expanded = expandBuiltInIceRockData({
    slopeScale: 100000,
    slopeUnits: [[5863, 3.62, 3, 1, [[9500000, 2980000, 9501000, 2980000, 9501000, 2981000, 9500000, 2981000]]]],
    riskZones: [{ su_id: '5863', v_max: 117.3, ratio: 5.3 }],
    evidence: [{ geometry: { type: 'Polygon', coordinates: [[[95, 29], [95.1, 29], [95.1, 29.1], [95, 29]]] }, properties: { su_id: '5863', evid_type: 'rear_catch' } }],
    points: [{ pt_id: '19', su_id: '5863', lon: 95.03, lat: 29.83, reference_vol_m3: 2500000 }],
  })
  assert.equal(expanded.slopeUnits.features.length, 1)
  assert.deepEqual(expanded.slopeUnits.features[0].geometry.coordinates[0][0], [95, 29.8])
  assert.equal(expanded.riskZones.features[0].geometry.type, 'Polygon')
  assert.equal(expanded.riskZones.features[0].properties.ratio, 5.3)
  assert.equal(expanded.evidence.features.length, 1)
  assert.deepEqual(expanded.points.features[0].geometry.coordinates, [95.03, 29.83])
})