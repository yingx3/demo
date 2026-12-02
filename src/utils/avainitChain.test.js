import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AVAINIT_MODE_LABELS,
  buildAvainitRequest,
  buildAvainitChainProParams,
  validateAvainitChainInputs,
} from './avainitChain.js'

test('builds a start-stage request with terrain direction', () => {
  const payload = buildAvainitRequest(1, { ice_thickness: '4', slope_angle: '60' }, {
    polygon: [[95, 30], [95.001, 30], [95.001, 30.001]],
    sourceRatio: '80',
    terrain: { azimuth: 123.4, slope: 31.2 },
  })
  assert.equal(payload.mode, 1)
  assert.equal(payload.ice_thickness, '4')
  assert.equal(payload.source_ratio, '80')
  assert.equal(payload.flow_azimuth, 123.4)
  assert.equal(payload.dem_slope, 31.2)
})

test('requires a drawn source area and terrain for the full chain', () => {
  assert.match(validateAvainitChainInputs({ polygon: [], form: {} }), /绘制源区/)
  assert.match(validateAvainitChainInputs({
    polygon: [[95, 30], [95.001, 30], [95.001, 30.001]],
    form: {},
  }), /地形 DEM/)
  assert.equal(validateAvainitChainInputs({
    polygon: [[95, 30], [95.001, 30], [95.001, 30.001]],
    form: {},
    demFile: { name: 'dem.tif' },
  }), '')
})

test('maps dynamics fields into the Pro parameter contract', () => {
  const params = buildAvainitChainProParams({
    bed: '0.07', nn: '0.02', dx: '15', dy: '18', rous: '2650',
    rouf: '1000', interval: '5', Tmax: '180', depthScale: '90',
  })
  assert.deepEqual(params, {
    bed: '0.07', nn: '0.02', dx: '15', dy: '18', rous: '2650',
    rouf: '1000', interval: '5', Tmax: '180', depthScale: '90',
  })
  assert.equal(AVAINIT_MODE_LABELS[3], '楔形')
})
