export const BUILTIN_SPATIAL_FAVORITES = Object.freeze([
  Object.freeze({ key: 'yigong', name: '易贡', lon: 95.0020, lat: 30.2354, builtin: true }),
  Object.freeze({ key: 'sedongpu', name: '色东普', lon: 94.8935, lat: 29.7429, builtin: true }),
])

function validCoordinates(lon, lat) {
  return Number.isFinite(lon) && Number.isFinite(lat) && lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90
}

export function parseCustomFavoritePoints(raw) {
  let list = raw
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw)
    } catch (error) {
      return []
    }
  }
  if (!Array.isArray(list)) return []

  const builtinNames = new Set(BUILTIN_SPATIAL_FAVORITES.map(point => point.name))
  const keys = new Set()
  const names = new Set()
  const coordinates = new Set()
  const result = []
  for (let index = 0; index < list.length && result.length < 30; index++) {
    const item = list[index] || {}
    const name = String(item.name || '').trim().slice(0, 24)
    const lon = Number(item.lon)
    const lat = Number(item.lat)
    if (!name || !validCoordinates(lon, lat) || builtinNames.has(name)) continue
    const coordinateKey = lon.toFixed(6) + ',' + lat.toFixed(6)
    const key = String(item.key || ('custom_' + coordinateKey)).trim()
    if (!key || keys.has(key) || names.has(name) || coordinates.has(coordinateKey)) continue
    keys.add(key)
    names.add(name)
    coordinates.add(coordinateKey)
    result.push({ key, name, lon, lat, builtin: false })
  }
  return result
}

export function addCustomFavoritePoint(existingPoints, input, builtinPoints = BUILTIN_SPATIAL_FAVORITES) {
  const customPoints = Array.isArray(existingPoints) ? existingPoints.slice() : []
  const name = String(input?.name || '').trim().slice(0, 24)
  const lon = Number(input?.lon)
  const lat = Number(input?.lat)
  if (!name) return { error: '请输入常用点位名称' }
  if (!validCoordinates(lon, lat)) return { error: '经纬度超出范围（经度 -180~180，纬度 -90~90）' }

  const allPoints = [...(builtinPoints || []), ...customPoints]
  if (allPoints.some(point => String(point.name).trim().toLowerCase() === name.toLowerCase())) {
    return { error: '常用点位名称已存在，请更换名称' }
  }
  if (allPoints.some(point => Math.abs(Number(point.lon) - lon) < 1e-6 && Math.abs(Number(point.lat) - lat) < 1e-6)) {
    return { error: '该坐标已存在常用点位，请直接选择已有位置' }
  }

  const key = String(input?.key || '').trim()
    || 'custom_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7)
  const point = { key, name, lon, lat, builtin: false }
  return { point, points: [...customPoints, point] }
}

export function removeCustomFavoritePoint(customPoints, key) {
  if (!Array.isArray(customPoints)) return []
  return customPoints.filter(point => !point.builtin && point.key !== key)
}
