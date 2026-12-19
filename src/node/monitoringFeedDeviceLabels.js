export const SEISMIC_DEVICE_NAMES = Object.freeze({
  '5200369': '易贡369站',
  '5200374': '色东普374站',
  '5200375': '色东普375站',
  '5200376': '色东普376站',
})

export function resolveSeismicDeviceName(deviceId, fallback = '') {
  const id = String(deviceId || '').trim()
  return SEISMIC_DEVICE_NAMES[id] || String(fallback || '').trim() || id
}
