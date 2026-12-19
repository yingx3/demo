import { ElMessage } from 'element-plus'
import {
  fetchMonitoringWeather,
  fetchMonitoringSeismic,
  fetchMonitoringGnss,
} from '../services/monitoringFeedService.js'

const FEED_SOURCE_NAMES = {
  weather: 'monitoringFeedWeather',
  seismic: 'monitoringFeedSeismic',
  gnss: 'monitoringFeedGnss',
}

const FEED_FLAGS = {
  weather: 'isFeedWeather',
  seismic: 'isFeedSeismic',
  gnss: 'isFeedGnss',
}

const SEISMIC_DEVICE_LABELS = Object.freeze({
  '5200369': '易贡369站',
  '5200374': '色东普374站',
  '5200375': '色东普375站',
  '5200376': '色东普376站',
})

/**
 * 三个新增设备图层的 Cesium 管理器。
 * 与原「气象站」「地震动」图层使用完全独立的数据源、实体标记和拾取器。
 */
export function createMonitoringFeedLayerManager({ Cesium, viewer, onOpen }) {
  const pickHandlers = { weather: null, seismic: null, gnss: null }
  let loadTokens = { weather: 0, seismic: 0, gnss: 0 }
  let lastSeismicDeviceKey = null
  let lastGnssStationKey = null
  let disposed = false

  const getViewer = () => viewer?.value

  const removeDataSource = name => {
    const v = getViewer()
    if (!v?.dataSources) return
    const dataSources = v.dataSources._dataSources || []
    const matched = dataSources.filter(ds => ds.name === name)
    matched.forEach(ds => v.dataSources.remove(ds))
  }

  const destroyPickHandler = kind => {
    const handler = pickHandlers[kind]
    if (handler) {
      try {
        handler.destroy()
      } catch (error) {
        console.warn('[monitoring-feed] 释放拾取器失败:', error)
      }
      pickHandlers[kind] = null
    }
  }

  const ensurePickHandler = kind => {
    if (pickHandlers[kind]) return
    const v = getViewer()
    if (!v?.scene?.canvas) return
    const flag = FEED_FLAGS[kind]
    const handler = new Cesium.ScreenSpaceEventHandler(v.scene.canvas)
    handler.setInputAction(movement => {
      if (disposed) return
      const picked = v.scene.pick(movement.position)
      const entity = picked?.id
      if (!entity || !entity[flag]) return
      v.selectedEntity = undefined
      if (kind === 'weather') {
        onOpen?.('weather', { stationId: entity.feedWeatherStationId })
      } else if (kind === 'seismic') {
        onOpen?.('seismic', { deviceId: entity.feedSeismicDeviceId })
      } else if (kind === 'gnss') {
        onOpen?.('gnss', { stationId: entity.feedGnssStationId })
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
    pickHandlers[kind] = handler
  }

  const flyToPoint = (lon, lat, height = 15000) => {
    const v = getViewer()
    if (!v?.camera) return
    v.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(lon, lat, height),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-90),
        roll: 0,
      },
    })
  }

  const flyToPoints = points => {
    const valid = (Array.isArray(points) ? points : []).filter(item =>
      Number.isFinite(Number(item?.lon)) && Number.isFinite(Number(item?.lat)),
    )
    if (!valid.length) return
    const v = getViewer()
    if (!v?.camera) return
    if (valid.length === 1) {
      const point = valid[0]
      const groundHeight = Number(point.height)
      flyToPoint(
        Number(point.lon),
        Number(point.lat),
        Number.isFinite(groundHeight) ? Math.max(groundHeight + 4000, 8000) : 12000,
      )
      return
    }
    const cartesians = valid.map(item => {
      const groundHeight = Number(item.height)
      return Cesium.Cartesian3.fromDegrees(
        Number(item.lon),
        Number(item.lat),
        Number.isFinite(groundHeight) ? groundHeight : 0,
      )
    })
    const sphere = Cesium.BoundingSphere.fromPoints(cartesians)
    const range = Math.max(3000, sphere.radius * 2.6)
    v.camera.flyToBoundingSphere(sphere, {
      offset: new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-90), range),
    })
  }

  const markerStyle = (labelText, pixelOffsetY = -34) => ({
    billboard: {
      image: '/CS/img/positionBlue.png',
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      width: 32,
      height: 32,
    },
    label: {
      text: labelText,
      font: '12px sans-serif',
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      outlineWidth: 2,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      pixelOffset: new Cesium.Cartesian2(0, pixelOffsetY),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
    },
  })

  const removeWeatherLayer = () => {
    loadTokens.weather += 1
    removeDataSource(FEED_SOURCE_NAMES.weather)
    destroyPickHandler('weather')
  }

  const addWeatherLayer = async () => {
    const v = getViewer()
    if (!v?.dataSources) return
    removeWeatherLayer()
    const token = ++loadTokens.weather
    try {
      const data = await fetchMonitoringWeather()
      if (token !== loadTokens.weather || disposed) return
      if (!data?.ok) throw new Error(data?.error || '气象数据不可用')
      const stationId = data.station?.ID || data.latest?.deviceName || 'CHGS01'
      const lon = Number(data.station?.LON ?? data.latest?.longitude)
      const lat = Number(data.station?.LAT ?? data.latest?.latitude)
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
        throw new Error('CHGS01 缺少有效经纬度')
      }

      removeDataSource(FEED_SOURCE_NAMES.weather)
      const dataSource = new Cesium.CustomDataSource(FEED_SOURCE_NAMES.weather)
      dataSource.entities.add({
        id: `feed_weather_${stationId}`,
        name: `气象 ${stationId}`,
        isFeedWeather: true,
        hasDedicatedPopup: true,
        feedWeatherStationId: stationId,
        position: Cesium.Cartesian3.fromDegrees(lon, lat, 0),
        ...markerStyle(`气象 ${stationId}`),
      })
      v.dataSources.add(dataSource)
      ensurePickHandler('weather')
      flyToPoint(lon, lat, 12000)
      ElMessage.success(`已加载气象设备 ${stationId}`)
    } catch (error) {
      if (token === loadTokens.weather && !disposed) {
        ElMessage.error(`加载气象图层失败：${error?.message || error}`)
      }
    }
  }

  const normalizeSeismicDevices = data => {
    const rawDevices = Array.isArray(data?.devices) && data.devices.length
      ? data.devices
      : data?.device
        ? [data.device]
        : []
    return rawDevices
      .map(device => {
        const deviceId = String(device?.deviceId ?? '').trim()
        const telemetry = data?.status?.telemetry?.[deviceId] || {}
        const lng = Number(device?.lng ?? device?.longitude ?? telemetry.longitude)
        const lat = Number(device?.lat ?? device?.latitude ?? telemetry.latitude)
        const height = Number(device?.height ?? device?.height_m ?? telemetry.height ?? 0)
        if (!deviceId || !Number.isFinite(lng) || !Number.isFinite(lat)) return null
        const displayLabel =
          SEISMIC_DEVICE_LABELS[deviceId] ||
          device?.displayName ||
          device?.name ||
          `地震动${deviceId}`
        return {
          ...device,
          deviceId,
          lng,
          lat,
          height: Number.isFinite(height) ? height : 0,
          displayLabel,
        }
      })
      .filter(Boolean)
  }

  const removeSeismicLayer = () => {
    loadTokens.seismic += 1
    lastSeismicDeviceKey = null
    removeDataSource(FEED_SOURCE_NAMES.seismic)
    destroyPickHandler('seismic')
  }

  const setSeismicDevices = async deviceIds => {
    const v = getViewer()
    if (!v?.dataSources) return
    const filter = Array.isArray(deviceIds) ? new Set(deviceIds.map(id => String(id))) : null
    const deviceKey = filter ? [...filter].sort().join('|') : '*'
    if (deviceKey === lastSeismicDeviceKey) return
    const token = ++loadTokens.seismic
    removeDataSource(FEED_SOURCE_NAMES.seismic)
    if (filter && !filter.size) {
      lastSeismicDeviceKey = ''
      destroyPickHandler('seismic')
      return
    }
    lastSeismicDeviceKey = deviceKey
    try {
      const data = await fetchMonitoringSeismic()
      if (token !== loadTokens.seismic || disposed) return
      if (!data?.ok) throw new Error(data?.error || '地震数据不可用')
      const devices = normalizeSeismicDevices(data)
      const selected = filter ? devices.filter(device => filter.has(String(device.deviceId))) : devices
      if (!selected.length) {
        lastSeismicDeviceKey = null
        destroyPickHandler('seismic')
        return
      }

      const dataSource = new Cesium.CustomDataSource(FEED_SOURCE_NAMES.seismic)
      const points = []
      selected.forEach(device => {
        points.push({ lon: device.lng, lat: device.lat, height: device.height })
        dataSource.entities.add({
          id: `feed_seismic_${device.deviceId}`,
          name: device.displayLabel,
          isFeedSeismic: true,
          hasDedicatedPopup: true,
          feedSeismicDeviceId: device.deviceId,
          position: Cesium.Cartesian3.fromDegrees(device.lng, device.lat, device.height),
          ...markerStyle(device.displayLabel),
        })
      })
      v.dataSources.add(dataSource)
      ensurePickHandler('seismic')
      if (points.length > 1) flyToPoints(points)
      else flyToPoint(points[0].lon, points[0].lat, 12000)
      ElMessage.success(`已加载地震设备（${selected.map(device => device.displayLabel).join('、')}）`)
    } catch (error) {
      if (token === loadTokens.seismic) lastSeismicDeviceKey = null
      if (token === loadTokens.seismic && !disposed) {
        ElMessage.error(`加载地震图层失败：${error?.message || error}`)
      }
    }
  }

  const addSeismicLayer = () => {
    lastSeismicDeviceKey = null
    return setSeismicDevices(null)
  }

  const removeGnssLayer = () => {
    loadTokens.gnss += 1
    lastGnssStationKey = null
    removeDataSource(FEED_SOURCE_NAMES.gnss)
    destroyPickHandler('gnss')
  }

  const setGnssStations = async stationIds => {
    const v = getViewer()
    if (!v?.dataSources) return
    const filter = Array.isArray(stationIds) ? new Set(stationIds.map(id => String(id))) : null
    const stationKey = filter ? [...filter].sort().join('|') : '*'
    if (stationKey === lastGnssStationKey) return
    const token = ++loadTokens.gnss
    removeDataSource(FEED_SOURCE_NAMES.gnss)
    if (filter && !filter.size) {
      lastGnssStationKey = ''
      destroyPickHandler('gnss')
      return
    }
    lastGnssStationKey = stationKey
    try {
      const data = await fetchMonitoringGnss()
      if (token !== loadTokens.gnss || disposed) return
      if (!data?.ok) throw new Error(data?.error || 'GNSS 数据不可用')
      const availableIds = Object.keys(data.stations || {}).filter(id => id !== 'ZMN00')
      if (!availableIds.length) {
        Object.keys(data.latest || {})
          .filter(id => id !== 'ZMN00')
          .forEach(id => availableIds.push(id))
      }
      const selectedIds = filter
        ? availableIds.filter(id => filter.has(String(id)))
        : availableIds
      if (!selectedIds.length) {
        lastGnssStationKey = null
        destroyPickHandler('gnss')
        return
      }

      const points = []
      const dataSource = new Cesium.CustomDataSource(FEED_SOURCE_NAMES.gnss)
      selectedIds.forEach(stationId => {
        const meta = data.stations?.[stationId] || {}
        const latest = data.latest?.[stationId] || {}
        const lon = Number(meta.lng ?? latest.lon)
        const lat = Number(meta.lat ?? latest.lat)
        if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
        const height = Number(meta.height ?? latest.height ?? 0)
        const q = latest.q_label || ''
        points.push({ lon, lat, height })
        dataSource.entities.add({
          id: `feed_gnss_${stationId}`,
          name: `GNSS ${stationId}`,
          isFeedGnss: true,
          hasDedicatedPopup: true,
          feedGnssStationId: stationId,
          position: Cesium.Cartesian3.fromDegrees(lon, lat, Number.isFinite(height) ? height : 0),
          ...markerStyle(`GNSS ${stationId}${q ? ` ${q}` : ''}`),
        })
      })

      if (!points.length) {
        throw new Error('所选 GNSS 站点缺少有效坐标')
      }
      v.dataSources.add(dataSource)
      ensurePickHandler('gnss')
      flyToPoints(points)
      if (selectedIds.length === 1) {
        ElMessage.success(`已加载 GNSS 站点 ${selectedIds[0]}`)
      } else {
        ElMessage.success(`已加载 GNSS ${selectedIds.length} 站（${selectedIds.join('、')}）`)
      }
    } catch (error) {
      if (token === loadTokens.gnss) lastGnssStationKey = null
      if (token === loadTokens.gnss && !disposed) {
        ElMessage.error(`加载 GNSS 图层失败：${error?.message || error}`)
      }
    }
  }

  const addGnssLayer = () => {
    lastGnssStationKey = null
    return setGnssStations(null)
  }

  const dataSourceEntities = name => {
    const v = getViewer()
    const sources = v?.dataSources?._dataSources || []
    return sources.find(source => source?.name === name)?.entities?.values || []
  }

  const flyToEntity = (entity, height = 12000) => {
    if (!entity) return false
    const position = entity.position?.getValue?.(Cesium.JulianDate.now())
    if (!position) return false
    const carto = Cesium.Cartographic.fromCartesian(position)
    if (!carto) return false
    flyToPoint(Cesium.Math.toDegrees(carto.longitude), Cesium.Math.toDegrees(carto.latitude), height)
    return true
  }

  const focusDevice = async (kind, id) => {
    const target = String(id || '').trim()
    if (!target) return false
    if (kind === 'gnss') {
      const existing = dataSourceEntities(FEED_SOURCE_NAMES.gnss)
        .find(entity => String(entity.feedGnssStationId) === target)
      if (existing) return flyToEntity(existing, 12000)
      lastGnssStationKey = null
      await setGnssStations([target])
      return dataSourceEntities(FEED_SOURCE_NAMES.gnss)
        .some(entity => String(entity.feedGnssStationId) === target)
    }
    if (kind === 'seismic') {
      const existing = dataSourceEntities(FEED_SOURCE_NAMES.seismic)
        .find(entity => String(entity.feedSeismicDeviceId) === target)
      if (existing) return flyToEntity(existing, 12000)
      lastSeismicDeviceKey = null
      await setSeismicDevices([target])
      return dataSourceEntities(FEED_SOURCE_NAMES.seismic)
        .some(entity => String(entity.feedSeismicDeviceId) === target)
    }
    if (kind === 'weather') {
      const existing = dataSourceEntities(FEED_SOURCE_NAMES.weather)
        .find(entity => String(entity.feedWeatherStationId) === target)
      if (existing) return flyToEntity(existing, 12000)
      await addWeatherLayer()
      return dataSourceEntities(FEED_SOURCE_NAMES.weather)
        .some(entity => String(entity.feedWeatherStationId) === target)
    }
    return false
  }

  const removeAll = () => {
    removeWeatherLayer()
    removeSeismicLayer()
    removeGnssLayer()
  }

  const cleanup = () => {
    disposed = true
    removeAll()
  }

  return {
    addWeatherLayer,
    addSeismicLayer,
    setSeismicDevices,
    addGnssLayer,
    setGnssStations,
    focusDevice,
    removeWeatherLayer,
    removeSeismicLayer,
    removeGnssLayer,
    removeAll,
    cleanup,
  }
}