import { pool } from './db.js'

export const DEAD_TABLES = Object.freeze({
  weather: 'monitoring_feed_dead_weather_chgs01',
  seismicTelemetry: 'monitoring_feed_dead_seismic_5200369_telemetry',
  seismicWaveforms: 'monitoring_feed_dead_seismic_5200369_waveforms',
  seismicSamples: 'monitoring_feed_dead_seismic_5200369_samples',
  gnss: Object.freeze({
    ZMN01: 'monitoring_feed_dead_gnss_zmn01',
    ZMN03: 'monitoring_feed_dead_gnss_zmn03',
    ZMN31: 'monitoring_feed_dead_gnss_zmn31',
    ZMN32: 'monitoring_feed_dead_gnss_zmn32',
  }),
})

export const GNSS_STATION_IDS = Object.freeze(Object.keys(DEAD_TABLES.gnss))

// 每个设备独立的数据源默认值；数据库表 monitoring_feed_device_sources 中的配置优先。
export const DEFAULT_SOURCE_MODES = Object.freeze({
  weather: Object.freeze({ CHGS01: 'dead' }),
  seismic: Object.freeze({ '5200369': 'dead' }),
  gnss: Object.freeze({
    ZMN01: 'dead',
    ZMN03: 'dead',
    ZMN31: 'dead',
    ZMN32: 'dead',
  }),
})

export function getDeadGnssTable(stationId) {
  return DEAD_TABLES.gnss[String(stationId || '').trim()] || ''
}

export async function getDeviceSourceMode(deviceType, deviceId) {
  const type = String(deviceType || '').trim().toLowerCase()
  const id = String(deviceId || '').trim()
  const fallback = DEFAULT_SOURCE_MODES[type]?.[id] || 'live'
  try {
    const result = await pool.query(
      `SELECT source_mode
       FROM monitoring_feed_device_sources
       WHERE device_type = $1 AND device_id = $2`,
      [type, id],
    )
    const mode = String(result.rows[0]?.source_mode || '').trim().toLowerCase()
    if (mode === 'live' || mode === 'dead') return mode
  } catch (error) {
    // 数据源配置表尚未迁移时，不让实时链路因此不可用。
    return 'live'
  }
  return fallback
}

export async function isDeadDevice(deviceType, deviceId) {
  return (await getDeviceSourceMode(deviceType, deviceId)) === 'dead'
}

export async function loadMonitoringFeedDevice(deviceType, deviceId) {
  const { rows } = await pool.query(
    `SELECT device_type, device_id, name, longitude, latitude, height_m, metadata, active
     FROM monitoring_feed_devices
     WHERE device_type = $1 AND device_id = $2
     LIMIT 1`,
    [String(deviceType || '').trim(), String(deviceId || '').trim()],
  )
  return rows[0] || null
}

export async function getDeadMaxTime({
  table,
  timeColumn,
  deviceColumn,
  deviceId,
}) {
  const result = await pool.query(
    `SELECT max(${timeColumn}) AS max_time
     FROM ${table}
     WHERE ${deviceColumn} = $1`,
    [String(deviceId)],
  )
  const value = result.rows[0]?.max_time
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function anchorRangeToMax(range, maxTime) {
  if (!range || !maxTime) return range
  const maxDate = maxTime instanceof Date ? maxTime : new Date(maxTime)
  if (Number.isNaN(maxDate.getTime())) return range
  const span = Math.max(0, range.to.getTime() - range.from.getTime())
  return {
    from: new Date(maxDate.getTime() - span),
    to: maxDate,
  }
}