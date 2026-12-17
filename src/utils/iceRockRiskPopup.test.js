import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildIceRockPointPopup,
  buildIceRockRasterPopup,
  buildIceRockVectorPopup,
} from './iceRockRiskPopup.js'

const rowMap = rows => Object.fromEntries(rows)

test('20-point popup keeps null fifth-step fields pending and adds CSV reference volume', () => {
  const popup = buildIceRockPointPopup('risk_sources_and_review_pts_20', {
    pt_id: 1,
    su_id: 4832,
    ref_id: 'IRA-01',
    name: 'Tianmo Gully',
    type_cn: '冰岩崩',
    origin: 'History',
    origin_cn: '历史冰岩崩/岩崩',
    v_max: 160.0788,
    vol_m3: null,
    q_m3s: null,
  })
  const rows = rowMap(popup.rows)
  assert.equal(rows['第五步待填体积（m³）'], '待第五步填写')
  assert.equal(rows['第五步待填流量（m³/s）'], '待第五步填写')
  assert.equal(rows['参考失稳体积（m³）'], '1,000,000')
  assert.equal(rows['时间或来源说明'], 'Sep 2007/Jul 2010/Sep 2010')
  assert.match(popup.hint, /风险源与待核查点属性总表_20处\.csv/)
})

test('101-zone popup translates codes and appends point-scale CSV checks', () => {
  const popup = buildIceRockVectorPopup('ice_rock_avalanche_zones_101', {
    su_id: 348,
    ice_code: 1,
    ice_cn: '自动筛选',
    susc_lvl: 3,
  })
  const rows = rowMap(popup.rows)
  assert.equal(rows['滑坡易发等级代码（1=低/2=中/3=高）'], '3（高易发）')
  assert.equal(rows['代表陡斑编号'], '2')
  assert.equal(rows['后端汇水面积比'], '6.5714')
  assert.equal(rows['后端汇水面积比 > 4（0=否/1=是）'], '1（是）')
})

test('historical popup includes trigger factor from the reconciliation CSV', () => {
  const popup = buildIceRockPointPopup('historical_ice_rock_events_11', {
    ira_id: 'IRA-01',
    name_en: 'Tianmo Gully',
    haz_type: 'Rock-ice avalanche',
    v_max_ma: 160.0788,
  })
  const rows = rowMap(popup.rows)
  assert.equal(popup.title, 'Tianmo Gully')
  assert.equal(rows['诱发因素'], 'Freeze-thaw weathering, heavy precipitation')
})

test('raster popup explains Chinese metadata, categories, range and nodata', () => {
  const popup = buildIceRockRasterPopup('ice_rock_avalanche_zones_code', { GRAY_INDEX: 2 })
  const rows = rowMap(popup.rows)
  assert.equal(rows['像元值'], '2（历史补入）')
  assert.equal(rows['有效范围'], '0 – 4')
  assert.equal(rows['NoData'], '255')

  const nodataPopup = buildIceRockRasterPopup('glacier_velocity_2017_2018_ma', {
    GRAY_INDEX: -3.4028230607370965e38,
  })
  assert.equal(rowMap(nodataPopup.rows)['像元值'], 'NoData（无效值）')
})

test('coordinate fields keep six decimal places in new layer popups', () => {
  const popup = buildIceRockPointPopup('risk_sources_and_review_pts_20', {
    pt_id: 1,
    lon: 95.290302,
    lat: 29.955521,
    vol_m3: null,
    q_m3s: null,
  })
  const rows = rowMap(popup.rows)
  assert.equal(rows['经度（°E）'], '95.290302')
  assert.equal(rows['纬度（°N）'], '29.955521')
})