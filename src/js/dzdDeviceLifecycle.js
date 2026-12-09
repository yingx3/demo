export const DZD_DEVICE_POPUP_ID = 'dzd-device-popup'

function isLegacyDzdDevicePopup(node) {
  const style = node?.style
  return (
    style?.position === 'fixed' &&
    style?.width === '560px' &&
    String(node?.innerHTML || '').includes('地震动监测设备')
  )
}

export function attachDzdDevicePopup(popup, doc = globalThis.document) {
  if (!popup || !doc?.body) return popup

  const stalePopup = doc.getElementById?.(DZD_DEVICE_POPUP_ID)
  if (stalePopup && stalePopup !== popup) stalePopup.remove?.()

  for (const candidate of doc.querySelectorAll?.('body > div') || []) {
    if (candidate !== popup && isLegacyDzdDevicePopup(candidate)) {
      candidate.remove?.()
    }
  }

  popup.id = DZD_DEVICE_POPUP_ID
  popup.dataset && (popup.dataset.dzdDevicePopup = 'true')
  doc.body.appendChild(popup)
  return popup
}

export function buildDzdCameraView(devices = []) {
  const validDevices = devices.filter(device => {
    return Number.isFinite(Number(device?.lng)) && Number.isFinite(Number(device?.lat))
  })
  if (!validDevices.length) return null

  const longitudes = validDevices.map(device => Number(device.lng))
  const latitudes = validDevices.map(device => Number(device.lat))
  const longitude = longitudes.reduce((sum, value) => sum + value, 0) / longitudes.length
  const latitude = latitudes.reduce((sum, value) => sum + value, 0) / latitudes.length
  const span = Math.max(
    Math.max(...longitudes) - Math.min(...longitudes),
    Math.max(...latitudes) - Math.min(...latitudes),
  )

  return {
    longitude,
    latitude,
    height: Math.max(60000, span * 111000 * 1.35),
  }
}
export function resolveDzdWaveFile(device, status) {
  return device?.waveFile || status?.latest?.name || ''
}
export function removeDzdDevicePopup(popup) {
  popup?.remove?.()
}
export function disposeDzdDeviceOverlay({ popup, chart, pickHandler } = {}) {
  try {
    chart?.dispose?.()
  } catch (error) {
    console.warn('释放地震动波形图表失败:', error)
  }

  try {
    pickHandler?.destroy?.()
  } catch (error) {
    console.warn('释放地震动拾取处理器失败:', error)
  }

  if (popup) {
    popup.style.display = 'none'
    popup.innerHTML = ''
  }

  return { chart: null, pickHandler: null }
}