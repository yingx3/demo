import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

import {
  DZD_DEVICE_POPUP_ID,
  attachDzdDevicePopup,
  buildDzdCameraView,
  disposeDzdDeviceOverlay,
  resolveDzdWaveFile,
} from './dzdDeviceLifecycle.js'

const popup = { style: { display: 'flex' } }
let chartDisposed = false
let handlerDestroyed = false

const nextState = disposeDzdDeviceOverlay({
  popup,
  chart: { dispose: () => { chartDisposed = true } },
  pickHandler: { destroy: () => { handlerDestroyed = true } },
})

assert.equal(popup.style.display, 'none')
assert.equal(chartDisposed, true)
assert.equal(handlerDestroyed, true)
assert.deepEqual(nextState, { chart: null, pickHandler: null })
console.log('PASS: DZD overlay resources are disposed')
const stalePopup = {
  removed: false,
  remove() {
    this.removed = true
  },
}
const popupBody = {
  appended: null,
  appendChild(node) {
    this.appended = node
  },
}
const documentStub = {
  getElementById(id) {
    return id === DZD_DEVICE_POPUP_ID ? stalePopup : null
  },
  body: popupBody,
}
const replacementPopup = {
  id: '',
  remove() {},
}

attachDzdDevicePopup(replacementPopup, documentStub)

assert.equal(stalePopup.removed, true)
assert.equal(replacementPopup.id, DZD_DEVICE_POPUP_ID)
assert.equal(popupBody.appended, replacementPopup)
console.log('PASS: duplicate DZD popups are removed before mounting')
const legacyPopup = {
  removed: false,
  style: { position: 'fixed', width: '560px' },
  innerHTML: '<span>地震动监测设备</span>',
  remove() {
    this.removed = true
  },
}
const legacyDocumentStub = {
  getElementById() {
    return null
  },
  querySelectorAll(selector) {
    return selector === 'body > div' ? [legacyPopup] : []
  },
  body: { appendChild() {} },
}
const currentPopup = {
  id: '',
  style: {},
  innerHTML: '',
  remove() {},
}

attachDzdDevicePopup(currentPopup, legacyDocumentStub)

assert.equal(legacyPopup.removed, true)
console.log('PASS: legacy unmarked DZD popups are cleaned up')
assert.equal(
  resolveDzdWaveFile(
    { waveFile: 'wave_Z_device.csv' },
    { latest: { name: 'wave_Z_latest.csv' } },
  ),
  'wave_Z_device.csv',
)
assert.equal(
  resolveDzdWaveFile({}, { latest: { name: 'wave_Z_latest.csv' } }),
  'wave_Z_latest.csv',
)
assert.equal(resolveDzdWaveFile({}, null), '')

const devicesConfig = JSON.parse(
  readFileSync(new URL('../node/dzd-devices.json', import.meta.url), 'utf8'),
)
const waveDataDir = new URL(
  '../../../backend/hd-mao_0322/suanfa/dzd/data/',
  import.meta.url,
)

assert.equal(devicesConfig.devices.length, 5)
assert.ok(devicesConfig.devices.filter(device => device.site === 'sedongpu').length >= 2)
assert.ok(devicesConfig.devices.filter(device => device.site === 'yigong').length >= 2)

const waveFiles = devicesConfig.devices.map(device => {
  assert.match(device.waveFile || '', /^wave_Z(?:_[^\n]+)?\.csv$/)
  assert.equal(existsSync(new URL(device.waveFile, waveDataDir)), true)
  return device.waveFile
})
assert.equal(new Set(waveFiles).size, devicesConfig.devices.length)
console.log('PASS: DZD demo devices have independent waveform data')
const cameraView = buildDzdCameraView([
  { lng: 94.89, lat: 29.74 },
  { lng: 95.00, lat: 30.24 },
])
assert.ok(Math.abs(cameraView.longitude - 94.945) < 0.001)
assert.ok(Math.abs(cameraView.latitude - 29.99) < 0.001)
assert.ok(cameraView.height >= 60000)
console.log('PASS: DZD camera view includes all device clusters')
const expectedDevicePositions = {
  5200370: { lng: 94.9478121, lat: 29.7569823 },
  5200371: { lng: 94.9381024, lat: 29.7281681 },
  5200372: { lng: 94.9700774, lat: 30.17325 },
  5200373: { lng: 94.926811, lat: 30.1900368 },
}
for (const device of devicesConfig.devices) {
  const expected = expectedDevicePositions[device.deviceId]
  if (!expected) continue
  assert.equal(device.lng, expected.lng)
  assert.equal(device.lat, expected.lat)
}
console.log('PASS: DZD device coordinates match the selected map points')
const originalDevice = devicesConfig.devices.find(device => device.deviceId === 5200369)
assert.equal(originalDevice.waveFile, 'wave_Z.csv')
assert.deepEqual(originalDevice.directions, ['X', 'Y', 'Z'])
assert.equal(originalDevice.site, undefined)
console.log('PASS: original DZD station keeps its original waveform contract')