import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import XLSX from 'xlsx'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

const { default: pool } = await import('../db.js')
const { DEAD_TABLES, GNSS_STATION_IDS } = await import('../monitoringFeedDead.js')

const MIGRATION_FILE = path.join(__dirname, '../migrations/2026-12-19_monitoring_feed_dead_sources.sql')
const BACKEND_ROOT = path.resolve(__dirname, '../../../../backend/hd-mao_0322')
const WAVE_DIR = path.join(BACKEND_ROOT, 'data/monitoring_feed/seismic/dzd')
const GNSS_XLSX_DIR = path.resolve(
  process.env.MONITORING_DEAD_GNSS_DIR || path.join(__dirname, '../../../../算法/长大设备数据'),
)

const HISTORY_MS = 7 * 24 * 60 * 60 * 1000
const WEATHER_STEP_MS = 5 * 60 * 1000
const SEISMIC_TELEMETRY_STEP_MS = 15 * 1000
const SEISMIC_WAVEFORM_STEP_MS = 10 * 60 * 1000
const WAVEFORM_SAMPLE_RATE = 250
const WAVEFORM_POINTS = 2048
const WAVEFORM_DURATION_MS = Math.round(((WAVEFORM_POINTS - 1) * 1000) / WAVEFORM_SAMPLE_RATE)
const GNSS_STEP_MS = 1000
const WEATHER_STATION_ID = 'CHGS01'
const SEISMIC_DEVICE_ID = '5200369'

const GNSS_FILES = Object.freeze({
  ZMN01: 'GNSS-ZMN01.xlsx',
  ZMN03: 'GNSS-ZMN03.xlsx',
  ZMN31: 'GNSS-ZMN31.xlsx',
  ZMN32: 'GNSS-ZMN32.xlsx',
})

const GNSS_FIXED_TEMPLATES = Object.freeze({
  ZMN01: {
    de_mm: -7.1, dn_mm: 131.6, du_mm: 102.9, horizontal_displacement_mm: 131.79,
    q: 2, q_label: 'FLOAT', ns: 25, ratio: 0, age: 0,
    sigma_2d_mm: 1276.93, sigma_u_mm: 3051.3,
  },
  ZMN03: {
    de_mm: 145, dn_mm: -426.5, du_mm: -308.4, horizontal_displacement_mm: 450.47,
    q: 2, q_label: 'FLOAT', ns: 26, ratio: 0, age: 0,
    sigma_2d_mm: 1197.41, sigma_u_mm: 2499.8,
  },
  ZMN31: {
    de_mm: 121.31, dn_mm: 221.52, du_mm: -628.42, horizontal_displacement_mm: 260.93,
    q: 2, q_label: 'FLOAT', ns: 23, ratio: 0, age: 0,
    sigma_2d_mm: 1842.17, sigma_u_mm: 2932.3,
  },
  ZMN32: {
    de_mm: 114.6, dn_mm: -314.8, du_mm: 1172.2, horizontal_displacement_mm: 335.01,
    q: 2, q_label: 'FLOAT', ns: 26, ratio: 0, age: 0,
    sigma_2d_mm: 1601.6, sigma_u_mm: 4924.6,
  },
})

const WEATHER_COLUMNS = [
  'station_id', 'obs_time', 'temperature_c', 'humidity_pct', 'pressure_hpa',
  'light_lux', 'wind_speed_ms', 'wind_direction_deg', 'precipitation_mm',
  'rain_total_mm', 'source', 'raw', 'data_origin',
]

const SEISMIC_TELEMETRY_COLUMNS = [
  'device_id', 'recorded_at', 'battery_v', 'tilt_deg', 'latitude', 'longitude',
  'height_m', 'signal_intensity_dbm', 'sinr_db', 'gps_intensity', 'memory_value',
  'charging_status', 'charging_value', 'raw', 'data_origin',
]

const SEISMIC_WAVEFORM_COLUMNS = [
  'id', 'device_id', 'direction', 'file_name', 'file_time_utc', 'start_time', 'end_time',
  'sample_rate_hz', 'point_count', 'min_mv', 'max_mv', 'mean_mv', 'rms_mv',
  'file_size_bytes', 'file_mtime', 'waveform_mv', 'metadata', 'created_at', 'data_origin',
]

const SEISMIC_GENERATED_WAVEFORM_COLUMNS = SEISMIC_WAVEFORM_COLUMNS.filter(
  column => column !== 'id' && column !== 'created_at',
)

const GNSS_COLUMNS = [
  'station_id', 'record_time', 'x', 'y', 'z', 'latitude', 'longitude', 'height_m',
  'de_mm', 'dn_mm', 'du_mm', 'horizontal_displacement_mm', 'q', 'q_label', 'ns',
  'ratio', 'age', 'sigma_2d_mm', 'sigma_u_mm', 'data_origin',
]

function round(value, digits = 4) {
  const factor = 10 ** digits
  return Math.round(Number(value) * factor) / factor
}

function clamp(value, min, max) {
  if (Number.isFinite(min) && value < min) return min
  if (Number.isFinite(max) && value > max) return max
  return value
}

function average(values, fallback = null) {
  const numbers = values.map(Number).filter(Number.isFinite)
  if (!numbers.length) return fallback
  return numbers.reduce((sum, value) => sum + value, 0) / numbers.length
}

function hashSeed(text) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function gaussian(rand) {
  let u = 0
  let v = 0
  while (u === 0) u = rand()
  while (v === 0) v = rand()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function asDate(value) {
  if (value instanceof Date) return value
  if (value === null || value === undefined) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function beijingHourFloat(date) {
  const value = date instanceof Date ? date : new Date(date)
  return (
    value.getUTCHours() + 8 + value.getUTCMinutes() / 60 +
    value.getUTCSeconds() / 3600 + value.getUTCMilliseconds() / 3600000
  ) % 24
}

function beijingDateString(date) {
  const value = date instanceof Date ? date : new Date(date)
  return new Date(value.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ')
}

function lowerBound(times, target) {
  let low = 0
  let high = times.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (times[mid] < target) low = mid + 1
    else high = mid
  }
  return low
}

function nearestRows(rows, targetMs) {
  let low = 0
  let high = rows.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (rows[mid].ms < targetMs) low = mid + 1
    else high = mid
  }
  return {
    prev: low > 0 ? rows[low - 1] : null,
    next: low < rows.length ? rows[low] : null,
  }
}

function circularDelta(fromDeg, toDeg) {
  let delta = ((toDeg - fromDeg + 540) % 360) - 180
  if (!Number.isFinite(delta)) delta = 0
  return delta
}

function interpolateAngle(fromDeg, toDeg, fraction) {
  if (!Number.isFinite(fromDeg)) return toDeg
  if (!Number.isFinite(toDeg)) return fromDeg
  const value = (fromDeg + circularDelta(fromDeg, toDeg) * fraction) % 360
  return value < 0 ? value + 360 : value
}

function excelTimeToDate(value) {
  if (value instanceof Date) {
    const wallUtc = Date.UTC(
      value.getFullYear(), value.getMonth(), value.getDate(), value.getHours(),
      value.getMinutes(), value.getSeconds(), value.getMilliseconds(),
    )
    return new Date(Math.round((wallUtc - 8 * 3600 * 1000) / 1000) * 1000)
  }
  const number = Number(value)
  if (Number.isFinite(number)) {
    const utcMs = Date.UTC(1899, 11, 30) + number * 86400000 - 8 * 3600 * 1000
    return new Date(Math.round(utcMs / 1000) * 1000)
  }
  const text = String(value || '').trim()
  if (!text) return null
  const iso = text.includes('T') ? text : text.replace(' ', 'T')
  const hasZone = /(?:z|[+-]\d\d:\d\d)$/i.test(iso)
  const date = new Date(hasZone ? iso : `${iso}+08:00`)
  return Number.isNaN(date.getTime()) ? null : new Date(Math.round(date.getTime() / 1000) * 1000)
}

function deterministicNoise(timestampMs, seed, scale) {
  const seconds = timestampMs / 1000
  return ((Math.sin(seconds * 0.017 + seed) + 0.5 * Math.sin(seconds * 0.071 + seed * 1.7)) / 1.5) * scale
}

async function insertBatch(client, table, columns, rows, options = {}) {
  if (!Array.isArray(rows) || !rows.length) return 0
  const batchSize = Math.max(1, Number(options.batchSize) || 1000)
  const jsonColumns = new Set(options.jsonColumns || [])
  const conflictSql = options.conflictSql || ''
  let processed = 0
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const batch = rows.slice(offset, offset + batchSize)
    const params = []
    const groups = batch.map(row => {
      const placeholders = columns.map(column => {
        let value = row[column] === undefined ? null : row[column]
        if (jsonColumns.has(column) && value !== null && value !== undefined) value = JSON.stringify(value)
        params.push(value)
        return `$${params.length}${jsonColumns.has(column) ? '::jsonb' : ''}`
      })
      return `(${placeholders.join(', ')})`
    })
    await client.query(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${groups.join(', ')} ${conflictSql}`,
      params,
    )
    processed += batch.length
  }
  return processed
}

async function loadDevice(client, deviceType, deviceId) {
  const result = await client.query(
    `SELECT device_type, device_id, name, longitude, latitude, height_m, metadata
     FROM monitoring_feed_devices
     WHERE device_type = $1 AND device_id = $2`,
    [deviceType, deviceId],
  )
  if (!result.rows.length) throw new Error(`设备元数据不存在: ${deviceType}/${deviceId}`)
  return result.rows[0]
}

function metricStats(rows, key) {
  const values = rows.map(row => Number(row[key])).filter(Number.isFinite)
  return {
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null,
    mean: average(values, null),
  }
}
function buildHourlyWeatherTemplate(rows) {
  const keys = ['temperature_c', 'humidity_pct', 'pressure_hpa', 'light_lux', 'wind_speed_ms']
  const bins = Array.from({ length: 24 }, () => {
    const out = {}
    for (const name of keys) out[name] = { sum: 0, count: 0 }
    out.windSin = { sum: 0, count: 0 }
    out.windCos = { sum: 0, count: 0 }
    return out
  })
  for (const row of rows) {
    const hour = Math.floor(beijingHourFloat(row.obs_time)) % 24
    const bin = bins[hour]
    for (const name of keys) {
      const value = Number(row[name])
      if (Number.isFinite(value)) {
        bin[name].sum += value
        bin[name].count += 1
      }
    }
    const direction = Number(row.wind_direction_deg)
    if (Number.isFinite(direction)) {
      const radians = (direction * Math.PI) / 180
      bin.windSin.sum += Math.sin(radians)
      bin.windSin.count += 1
      bin.windCos.sum += Math.cos(radians)
      bin.windCos.count += 1
    }
  }
  const global = {}
  for (const name of keys) global[name] = metricStats(rows, name)
  const globalWind = average(rows.map(row => Number(row.wind_direction_deg)).filter(Number.isFinite), 0)
  return { bins, global, globalWind }
}

function hourlyWeatherValue(template, date, key) {
  const hour = beijingHourFloat(date)
  const index = Math.floor(hour) % 24
  const nextIndex = (index + 1) % 24
  const fraction = hour - Math.floor(hour)
  const a = template.bins[index]
  const b = template.bins[nextIndex]
  if (key === 'wind_direction_deg') {
    const aSin = a.windSin.count ? a.windSin.sum / a.windSin.count : Math.sin((template.globalWind * Math.PI) / 180)
    const aCos = a.windCos.count ? a.windCos.sum / a.windCos.count : Math.cos((template.globalWind * Math.PI) / 180)
    const bSin = b.windSin.count ? b.windSin.sum / b.windSin.count : aSin
    const bCos = b.windCos.count ? b.windCos.sum / b.windCos.count : aCos
    const sinValue = aSin + (bSin - aSin) * fraction
    const cosValue = aCos + (bCos - aCos) * fraction
    return (Math.atan2(sinValue, cosValue) * 180) / Math.PI
  }
  const aBin = a[key]
  const bBin = b[key]
  const aValue = aBin.count ? aBin.sum / aBin.count : template.global[key]?.mean
  const bValue = bBin.count ? bBin.sum / bBin.count : template.global[key]?.mean
  if (!Number.isFinite(aValue) && !Number.isFinite(bValue)) return null
  if (!Number.isFinite(aValue)) return bValue
  if (!Number.isFinite(bValue)) return aValue
  return aValue + (bValue - aValue) * fraction
}

function buildGeneratedWeatherRow(timestampMs, prev, next, template, stats, seed) {
  const keys = ['temperature_c', 'humidity_pct', 'pressure_hpa', 'light_lux', 'wind_speed_ms', 'wind_direction_deg']
  const edgeWindowMs = 2 * 60 * 60 * 1000
  const date = new Date(timestampMs)
  const row = {
    station_id: WEATHER_STATION_ID,
    obs_time: date,
    source: 'dead-backfill',
    raw: { generated: true, source: 'dead_backfill', template: 'CHGS01' },
    data_origin: 'generated',
  }
  const useLinear = Boolean(prev && next && next.ms - prev.ms <= 30 * 60 * 1000)
  if (useLinear) {
    const fraction = (timestampMs - prev.ms) / (next.ms - prev.ms)
    for (const key of keys) {
      if (key === 'wind_direction_deg') {
        row[key] = interpolateAngle(Number(prev[key]), Number(next[key]), fraction)
      } else {
        const a = Number(prev[key])
        const b = Number(next[key])
        row[key] = Number.isFinite(a) && Number.isFinite(b) ? a + (b - a) * fraction : (Number.isFinite(a) ? a : b)
      }
    }
    const rp = Number(prev.rain_total_mm)
    const rn = Number(next.rain_total_mm)
    row.rain_total_mm = Number.isFinite(rp) && Number.isFinite(rn) ? rp + (rn - rp) * fraction : (Number.isFinite(rp) ? rp : rn)
  } else {
    for (const key of keys) {
      let value = Number(hourlyWeatherValue(template, date, key))
      if (!Number.isFinite(value)) value = stats[key]?.mean ?? 0
      if (prev) {
        const prevBase = Number(hourlyWeatherValue(template, new Date(prev.ms), key))
        if (Number.isFinite(prevBase)) {
          const delta = key === 'wind_direction_deg'
            ? circularDelta(prevBase, Number(prev[key]))
            : Number(prev[key]) - prevBase
          if (Number.isFinite(delta)) value += delta * Math.exp(-(timestampMs - prev.ms) / edgeWindowMs)
        }
      }
      if (next) {
        const nextBase = Number(hourlyWeatherValue(template, new Date(next.ms), key))
        if (Number.isFinite(nextBase)) {
          const delta = key === 'wind_direction_deg'
            ? circularDelta(nextBase, Number(next[key]))
            : Number(next[key]) - nextBase
          if (Number.isFinite(delta)) value += delta * Math.exp(-(next.ms - timestampMs) / edgeWindowMs)
        }
      }
      const noiseScale = key === 'temperature_c' ? 0.14
        : key === 'humidity_pct' ? 0.55
          : key === 'pressure_hpa' ? 0.07
            : key === 'light_lux' ? 8
              : key === 'wind_speed_ms' ? 0.05
                : 2.5
      value += deterministicNoise(timestampMs, seed + key.length * 13, noiseScale)
      value = clamp(value, stats[key]?.min, stats[key]?.max)
      if (key === 'light_lux' && value < 1) value = 0
      if (key === 'wind_direction_deg') value = ((value % 360) + 360) % 360
      if (key === 'wind_speed_ms') value = Math.max(0, value)
      row[key] = round(value, key === 'light_lux' ? 0 : 2)
    }
    const rainMin = stats.rain_total_mm.min
    const rainMax = stats.rain_total_mm.max
    if (prev && next) {
      const rp = Number(prev.rain_total_mm)
      const rn = Number(next.rain_total_mm)
      row.rain_total_mm = Number.isFinite(rp) && Number.isFinite(rn)
        ? round(clamp(rp + (rn - rp) * ((timestampMs - prev.ms) / (next.ms - prev.ms)), rainMin, rainMax), 2)
        : (Number.isFinite(rp) ? rp : rn)
    } else if (prev && Number.isFinite(Number(prev.rain_total_mm))) {
      row.rain_total_mm = round(clamp(Number(prev.rain_total_mm), rainMin, rainMax), 2)
    } else if (next && Number.isFinite(Number(next.rain_total_mm))) {
      row.rain_total_mm = round(clamp(Number(next.rain_total_mm), rainMin, rainMax), 2)
    } else {
      row.rain_total_mm = rainMin
    }
  }
  row.precipitation_mm = 0
  row.light_lux = Math.max(0, Number(row.light_lux) || 0)
  row.wind_speed_ms = Math.max(0, Number(row.wind_speed_ms) || 0)
  return row
}

async function seedWeather(client) {
  const sourceRows = Number((await client.query(
    `SELECT count(*)::int AS n FROM monitoring_feed_weather_history WHERE station_id = $1`,
    [WEATHER_STATION_ID],
  )).rows[0]?.n || 0)
  if (!sourceRows) throw new Error('气象实时历史表为空，无法建立 CHGS01 死数据')

  await client.query(`DELETE FROM ${DEAD_TABLES.weather}`)
  await client.query(
    `INSERT INTO ${DEAD_TABLES.weather}
      (station_id, obs_time, temperature_c, humidity_pct, pressure_hpa, light_lux,
       wind_speed_ms, wind_direction_deg, precipitation_mm, rain_total_mm, source, raw,
       collected_at, data_origin)
     SELECT station_id, obs_time, temperature_c, humidity_pct, pressure_hpa, light_lux,
            wind_speed_ms, wind_direction_deg, precipitation_mm, rain_total_mm, source, raw,
            collected_at, 'copied'
     FROM monitoring_feed_weather_history
     WHERE station_id = $1`,
    [WEATHER_STATION_ID],
  )

  const realRows = (await client.query(
    `SELECT obs_time, temperature_c, humidity_pct, pressure_hpa, light_lux,
            wind_speed_ms, wind_direction_deg, precipitation_mm, rain_total_mm
     FROM ${DEAD_TABLES.weather}
     WHERE station_id = $1
     ORDER BY obs_time ASC`,
    [WEATHER_STATION_ID],
  )).rows.map(row => ({ ...row, ms: asDate(row.obs_time).getTime() }))

  const earliest = realRows[0].ms
  const latest = realRows[realRows.length - 1].ms
  const startMs = latest - HISTORY_MS
  const endMs = latest
  const template = buildHourlyWeatherTemplate(realRows)
  const stats = {}
  const keys = ['temperature_c', 'humidity_pct', 'pressure_hpa', 'light_lux', 'wind_speed_ms', 'wind_direction_deg']
  for (const key of keys) stats[key] = metricStats(realRows, key)
  stats.rain_total_mm = metricStats(realRows, 'rain_total_mm')
  const seed = hashSeed(`${WEATHER_STATION_ID}:dead-backfill`)
  const generated = new Map()

  const addGenerated = timestampMs => {
    if (timestampMs < startMs || timestampMs > endMs) return
    const rounded = Math.round(timestampMs)
    if (generated.has(rounded)) return
    const { prev, next } = nearestRows(realRows, rounded)
    generated.set(rounded, buildGeneratedWeatherRow(rounded, prev, next, template, stats, seed))
  }

  for (let timestampMs = earliest - WEATHER_STEP_MS; timestampMs >= startMs; timestampMs -= WEATHER_STEP_MS) {
    addGenerated(timestampMs)
  }
  for (let index = 1; index < realRows.length; index += 1) {
    const prev = realRows[index - 1]
    const next = realRows[index]
    for (let timestampMs = prev.ms + WEATHER_STEP_MS; timestampMs <= next.ms - WEATHER_STEP_MS; timestampMs += WEATHER_STEP_MS) {
      addGenerated(timestampMs)
    }
  }

  const generatedRows = Array.from(generated.values()).sort((a, b) => a.obs_time - b.obs_time)
  const inserted = await insertBatch(
    client,
    DEAD_TABLES.weather,
    WEATHER_COLUMNS,
    generatedRows,
    {
      batchSize: 500,
      jsonColumns: ['raw'],
      conflictSql: 'ON CONFLICT (station_id, obs_time) DO NOTHING',
    },
  )
  return {
    table: DEAD_TABLES.weather,
    copied: Number(sourceRows),
    generated: inserted,
    total: Number(sourceRows) + inserted,
    start: beijingDateString(new Date(startMs)),
    end: beijingDateString(new Date(endMs)),
  }
}

async function seedSeismicTelemetry(client, device) {
  const sourceCount = Number((await client.query(
    `SELECT count(*)::int AS n FROM monitoring_feed_seismic_telemetry WHERE device_id = $1`,
    [SEISMIC_DEVICE_ID],
  )).rows[0]?.n || 0)
  if (!sourceCount) throw new Error('地震动实时遥测表为空，无法建立 5200369 死数据')

  await client.query(`DELETE FROM ${DEAD_TABLES.seismicTelemetry}`)
  await client.query(
    `INSERT INTO ${DEAD_TABLES.seismicTelemetry}
      (device_id, recorded_at, battery_v, tilt_deg, latitude, longitude, height_m,
       signal_intensity_dbm, sinr_db, gps_intensity, memory_value, charging_status,
       charging_value, raw, collected_at, data_origin)
     SELECT device_id, recorded_at, battery_v, tilt_deg, latitude, longitude, height_m,
            signal_intensity_dbm, sinr_db, gps_intensity, memory_value, charging_status,
            charging_value, raw, collected_at, 'copied'
     FROM monitoring_feed_seismic_telemetry
     WHERE device_id = $1`,
    [SEISMIC_DEVICE_ID],
  )

  const realRows = (await client.query(
    `SELECT recorded_at, battery_v, tilt_deg, signal_intensity_dbm, sinr_db,
            gps_intensity, memory_value
     FROM ${DEAD_TABLES.seismicTelemetry}
     WHERE device_id = $1
     ORDER BY recorded_at ASC`,
    [SEISMIC_DEVICE_ID],
  )).rows.map(row => ({ ...row, ms: asDate(row.recorded_at).getTime() }))

  const fallback = {
    battery_v: { min: 8.249, max: 8.264, mean: 8.252 },
    tilt_deg: { min: 3, max: 6.4, mean: 4.7 },
    signal_intensity_dbm: { min: -83, max: -77, mean: -80 },
    sinr_db: { min: 10, max: 22, mean: 16 },
    gps_intensity: { min: 39, max: 45, mean: 42 },
    memory_value: { min: 211, max: 213, mean: 212 },
  }
  const stats = {}
  for (const key of Object.keys(fallback)) {
    const item = metricStats(realRows, key)
    stats[key] = Number.isFinite(item.min) && Number.isFinite(item.max) ? item : fallback[key]
  }

  const endMs = realRows[realRows.length - 1].ms
  const startMs = endMs - HISTORY_MS
  const firstGridMs = Math.ceil(startMs / SEISMIC_TELEMETRY_STEP_MS) * SEISMIC_TELEMETRY_STEP_MS
  const lastGridMs = Math.floor(endMs / SEISMIC_TELEMETRY_STEP_MS) * SEISMIC_TELEMETRY_STEP_MS
  const seed = hashSeed(`${SEISMIC_DEVICE_ID}:telemetry:dead-backfill`)
  const generatedRows = []

  for (let timestampMs = firstGridMs; timestampMs <= lastGridMs; timestampMs += SEISMIC_TELEMETRY_STEP_MS) {
    const { prev, next } = nearestRows(realRows, timestampMs)
    if (
      (prev && Math.abs(timestampMs - prev.ms) <= SEISMIC_TELEMETRY_STEP_MS / 2) ||
      (next && Math.abs(next.ms - timestampMs) <= SEISMIC_TELEMETRY_STEP_MS / 2)
    ) {
      continue
    }

    const smoothValue = (key, ratio, periodMs) => {
      const item = stats[key]
      const span = Math.max(0, item.max - item.min)
      return clamp(
        item.mean + span * ratio * Math.sin(timestampMs / periodMs + seed / 1000),
        item.min,
        item.max,
      )
    }

    generatedRows.push({
      device_id: SEISMIC_DEVICE_ID,
      recorded_at: new Date(timestampMs),
      battery_v: round(smoothValue('battery_v', 0.25, 2.5 * 60 * 60 * 1000), 4),
      tilt_deg: round(smoothValue('tilt_deg', 0.32, 1.8 * 60 * 60 * 1000), 4),
      latitude: device.latitude,
      longitude: device.longitude,
      height_m: device.height_m,
      signal_intensity_dbm: round(smoothValue('signal_intensity_dbm', 0.28, 2.8 * 60 * 60 * 1000), 4),
      sinr_db: round(smoothValue('sinr_db', 0.26, 3.2 * 60 * 60 * 1000), 4),
      gps_intensity: round(smoothValue('gps_intensity', 0.22, 4.2 * 60 * 60 * 1000), 4),
      memory_value: round(smoothValue('memory_value', 0.22, 4.8 * 60 * 60 * 1000), 4),
      charging_status: '7',
      charging_value: 0,
      raw: { generated: true, source: 'dead_backfill', templateDeviceId: SEISMIC_DEVICE_ID },
      data_origin: 'generated',
    })
  }

  const inserted = await insertBatch(
    client,
    DEAD_TABLES.seismicTelemetry,
    SEISMIC_TELEMETRY_COLUMNS,
    generatedRows,
    {
      batchSize: 1000,
      jsonColumns: ['raw'],
      conflictSql: 'ON CONFLICT (device_id, recorded_at) DO NOTHING',
    },
  )
  return {
    table: DEAD_TABLES.seismicTelemetry,
    copied: sourceCount,
    generated: inserted,
    total: sourceCount + inserted,
    start: beijingDateString(new Date(startMs)),
    end: beijingDateString(new Date(endMs)),
  }
}
function loadWaveTemplate(fileName) {
  const fullPath = path.join(WAVE_DIR, path.basename(String(fileName || '')))
  if (!fs.existsSync(fullPath)) return null
  try {
    const text = fs.readFileSync(fullPath, 'utf8')
    const lines = text.split(/\r?\n/).filter(line => line.trim())
    if (!lines.length) return null
    const header = lines[0].split(',').map(item => item.trim())
    let voltageIndex = header.findIndex(item => /voltage/i.test(item))
    if (voltageIndex < 0) voltageIndex = header.length - 1
    const values = []
    for (let index = 1; index < lines.length; index += 1) {
      const value = Number(lines[index].split(',')[voltageIndex])
      if (Number.isFinite(value)) values.push(value)
    }
    return values.length >= WAVEFORM_POINTS ? values : null
  } catch (error) {
    console.warn(`[seed-dead] 读取波形模板失败 ${fileName}: ${error.message}`)
    return null
  }
}

function fallbackWaveNoise(rand) {
  const values = new Array(WAVEFORM_POINTS)
  let current = 0
  for (let index = 0; index < values.length; index += 1) {
    current = current * 0.994 + (rand() - 0.5) * 0.035
    values[index] = current + (rand() - 0.5) * 0.012
  }
  return values
}

function formatCompactUtc(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z').replace('T', '_').replace('Z', '')
}

function generateDeadWaveform(direction, startMs, templates, stats, seedText, windowIndex) {
  const rand = mulberry32(hashSeed(seedText))
  const pool = templates[direction] || []
  const template = pool.length ? pool[Math.floor(rand() * pool.length)] : fallbackWaveNoise(rand)
  const maxOffset = Math.max(1, template.length - WAVEFORM_POINTS)
  const offset = Math.floor(rand() * maxOffset)
  const source = new Array(WAVEFORM_POINTS)
  let sourceSumSq = 0
  for (let i = 0; i < WAVEFORM_POINTS; i += 1) {
    const value = Number(template[(offset + i) % template.length]) || 0
    source[i] = value
    sourceSumSq += value * value
  }
  const sourceRms = Math.sqrt(sourceSumSq / WAVEFORM_POINTS) || 1
  const item = stats[direction] || { rms: 0.25, maxAbs: 0.6 }
  const targetRms = item.rms > 0 ? item.rms * (0.82 + 0.25 * rand()) : 0.25
  const scale = clamp(targetRms / sourceRms, 0.08, 3.5)
  const maxAbs = item.maxAbs > 0 ? item.maxAbs * 1.15 : 2.5
  const values = new Array(WAVEFORM_POINTS)
  let sum = 0
  let sumSq = 0
  let min = Infinity
  let max = -Infinity
  const phase = rand() * Math.PI * 2
  for (let i = 0; i < WAVEFORM_POINTS; i += 1) {
    const slow = 1 + 0.05 * Math.sin((i / WAVEFORM_POINTS) * Math.PI * 4 + phase)
    const noise = gaussian(rand) * 0.0025
    const value = round(clamp(source[i] * scale * slow + noise, -maxAbs, maxAbs), 4)
    values[i] = value
    sum += value
    sumSq += value * value
    if (value < min) min = value
    if (value > max) max = value
  }
  const start = new Date(startMs)
  const end = new Date(startMs + WAVEFORM_DURATION_MS)
  const fileTimeUtc = formatCompactUtc(start)
  return {
    device_id: SEISMIC_DEVICE_ID,
    direction,
    file_name: `deadwave_${direction}_${fileTimeUtc}.csv`,
    file_time_utc: fileTimeUtc,
    start_time: start,
    end_time: end,
    sample_rate_hz: WAVEFORM_SAMPLE_RATE,
    point_count: WAVEFORM_POINTS,
    min_mv: round(min, 4),
    max_mv: round(max, 4),
    mean_mv: round(sum / WAVEFORM_POINTS, 4),
    rms_mv: round(Math.sqrt(sumSq / WAVEFORM_POINTS), 4),
    file_size_bytes: null,
    file_mtime: null,
    waveform_mv: values,
    metadata: {
      generated: true,
      source: 'dead_backfill',
      templateDeviceId: SEISMIC_DEVICE_ID,
      direction,
      windowIndex,
    },
    data_origin: 'generated',
  }
}

async function seedSeismicWaveforms(client) {
  const sourceRows = Number((await client.query(
    `SELECT count(*)::int AS n FROM monitoring_feed_seismic_waveforms WHERE device_id = $1`,
    [SEISMIC_DEVICE_ID],
  )).rows[0]?.n || 0)
  if (!sourceRows) throw new Error('地震动实时波形表为空，无法建立 5200369 死波形数据')

  await client.query(`DELETE FROM ${DEAD_TABLES.seismicSamples}`)
  await client.query(`DELETE FROM ${DEAD_TABLES.seismicWaveforms}`)
  await client.query('DROP TABLE IF EXISTS pg_temp.tmp_dead_seismic_wave_keep')
  await client.query(
    `CREATE TEMP TABLE tmp_dead_seismic_wave_keep ON COMMIT DROP AS
     SELECT id
     FROM (
       SELECT id,
              row_number() OVER (
                PARTITION BY direction,
                             date_bin('10 minutes'::interval, start_time, TIMESTAMPTZ '2000-01-01')
                ORDER BY point_count DESC, start_time ASC, id ASC
              ) AS rn
       FROM monitoring_feed_seismic_waveforms
       WHERE device_id = $1
     ) ranked
     WHERE rn = 1`,
    [SEISMIC_DEVICE_ID],
  )
  const waveformCopyResult = await client.query(
    `INSERT INTO ${DEAD_TABLES.seismicWaveforms}
      (id, device_id, direction, file_name, file_time_utc, start_time, end_time,
       sample_rate_hz, point_count, min_mv, max_mv, mean_mv, rms_mv,
       file_size_bytes, file_mtime, waveform_mv, metadata, created_at, data_origin)
     SELECT w.id, w.device_id, w.direction, w.file_name, w.file_time_utc, w.start_time, w.end_time,
            w.sample_rate_hz, w.point_count, w.min_mv, w.max_mv, w.mean_mv, w.rms_mv,
            w.file_size_bytes, w.file_mtime, NULL::jsonb, w.metadata, w.created_at, 'copied'
     FROM monitoring_feed_seismic_waveforms w
     INNER JOIN tmp_dead_seismic_wave_keep k ON k.id = w.id
     WHERE w.device_id = $1
     ORDER BY w.start_time ASC`,
    [SEISMIC_DEVICE_ID],
  )
  const copiedCount = Number(waveformCopyResult.rowCount || 0)
  await client.query(
    `INSERT INTO ${DEAD_TABLES.seismicSamples}
      (waveform_id, sample_index, sample_time, voltage_mv)
     SELECT s.waveform_id, s.sample_index, s.sample_time, s.voltage_mv
     FROM monitoring_feed_seismic_samples s
     INNER JOIN tmp_dead_seismic_wave_keep k ON k.id = s.waveform_id`,
  )
  await client.query('DROP TABLE IF EXISTS pg_temp.tmp_dead_seismic_wave_keep')

  await client.query(
    `SELECT setval(
       pg_get_serial_sequence('${DEAD_TABLES.seismicWaveforms}', 'id'),
       COALESCE((SELECT max(id) FROM ${DEAD_TABLES.seismicWaveforms}), 0) + 1,
       false
     )`,
  )

  const copiedRows = (await client.query(
    `SELECT direction, start_time, file_name, min_mv, max_mv, rms_mv
     FROM ${DEAD_TABLES.seismicWaveforms}
     WHERE device_id = $1
     ORDER BY start_time ASC`,
    [SEISMIC_DEVICE_ID],
  )).rows.map(row => ({ ...row, ms: asDate(row.start_time).getTime() }))

  const existingBuckets = { X: new Set(), Y: new Set(), Z: new Set() }
  for (const row of copiedRows) {
    if (existingBuckets[row.direction]) {
      existingBuckets[row.direction].add(Math.floor(row.ms / SEISMIC_WAVEFORM_STEP_MS))
    }
  }

  const directionStats = {}
  for (const direction of ['X', 'Y', 'Z']) {
    const rows = copiedRows.filter(row => row.direction === direction)
    const rmsValues = rows.map(row => Number(row.rms_mv)).filter(Number.isFinite)
    const maxValues = rows
      .map(row => Math.max(Math.abs(Number(row.min_mv) || 0), Math.abs(Number(row.max_mv) || 0)))
      .filter(Number.isFinite)
    directionStats[direction] = {
      rms: average(rmsValues, direction === 'Z' ? 0.12 : 0.28),
      maxAbs: average(maxValues, direction === 'Z' ? 0.25 : 0.55),
    }
  }

  const templates = { X: [], Y: [], Z: [] }
  for (const direction of ['X', 'Y', 'Z']) {
    const candidates = copiedRows.filter(row => row.direction === direction).slice(-12).reverse()
    for (const row of candidates) {
      if (templates[direction].length >= 4) break
      const values = loadWaveTemplate(row.file_name)
      if (values) templates[direction].push(values)
    }
  }

  const endMs = copiedRows[copiedRows.length - 1].ms
  const startMs = endMs - HISTORY_MS
  const firstGridMs = Math.ceil(startMs / SEISMIC_WAVEFORM_STEP_MS) * SEISMIC_WAVEFORM_STEP_MS
  const generatedRows = []
  let windowIndex = 0

  for (let timestampMs = firstGridMs; timestampMs <= endMs; timestampMs += SEISMIC_WAVEFORM_STEP_MS) {
    windowIndex += 1
    const bucket = Math.floor(timestampMs / SEISMIC_WAVEFORM_STEP_MS)
    for (const direction of ['X', 'Y', 'Z']) {
      if (existingBuckets[direction].has(bucket)) continue
      generatedRows.push(
        generateDeadWaveform(
          direction,
          timestampMs,
          templates,
          directionStats,
          `${SEISMIC_DEVICE_ID}:dead-wave:${direction}:${timestampMs}:${windowIndex}`,
          windowIndex,
        ),
      )
    }
  }

  const inserted = await insertBatch(
    client,
    DEAD_TABLES.seismicWaveforms,
    SEISMIC_GENERATED_WAVEFORM_COLUMNS,
    generatedRows,
    {
      batchSize: 25,
      jsonColumns: ['waveform_mv', 'metadata'],
      conflictSql: 'ON CONFLICT (file_name) DO NOTHING',
    },
  )
  return {
    table: DEAD_TABLES.seismicWaveforms,
    cadenceMinutes: SEISMIC_WAVEFORM_STEP_MS / 60000,
    copied: copiedCount,
    generated: inserted,
    total: copiedCount + inserted,
    start: beijingDateString(new Date(startMs)),
    end: beijingDateString(new Date(endMs)),
    templates: Object.fromEntries(Object.entries(templates).map(([key, value]) => [key, value.length])),
  }
}
async function resolveGnssTemplate(client, stationId) {
  const fixed = GNSS_FIXED_TEMPLATES[stationId]
  const matched = await client.query(
    `SELECT q, q_label, ns, ratio, age, sigma_2d_mm, sigma_u_mm
     FROM monitoring_feed_gnss_history
     WHERE station_id = $1
       AND de_mm = $2
       AND dn_mm = $3
       AND du_mm = $4
       AND horizontal_displacement_mm = $5
     ORDER BY record_time DESC
     LIMIT 1`,
    [stationId, fixed.de_mm, fixed.dn_mm, fixed.du_mm, fixed.horizontal_displacement_mm],
  )
  const saved = matched.rows[0] || null
  return {
    ...fixed,
    q: saved?.q ?? fixed.q,
    q_label: saved?.q_label ?? fixed.q_label,
    ns: saved?.ns ?? fixed.ns,
    ratio: saved?.ratio ?? fixed.ratio,
    age: saved?.age ?? fixed.age,
    sigma_2d_mm: saved?.sigma_2d_mm ?? fixed.sigma_2d_mm,
    sigma_u_mm: saved?.sigma_u_mm ?? fixed.sigma_u_mm,
  }
}

function buildGnssWeakPulseEvents(stationId, startMs, endMs) {
  const rand = mulberry32(hashSeed(`${stationId}:gnss:weak-pulses:v1`))
  const events = []
  let cursor = startMs + Math.round((4 + rand() * 4) * 60 * 60 * 1000)
  const randomSign = () => (rand() < 0.5 ? -1 : 1)
  while (cursor < endMs - 20 * 60 * 1000) {
    const durationMs = Math.round((30 + rand() * 45) * 60 * 1000)
    events.push({
      startMs: cursor,
      endMs: cursor + durationMs,
      de_mm: round((0.12 + rand() * 0.18) * randomSign(), 2),
      dn_mm: round((0.12 + rand() * 0.18) * randomSign(), 2),
      du_mm: round((0.18 + rand() * 0.27) * randomSign(), 2),
      horizontal_displacement_mm: round((0.10 + rand() * 0.16) * randomSign(), 2),
    })
    cursor += durationMs + Math.round((10 + rand() * 10) * 60 * 60 * 1000)
  }
  return events
}

function gnssWeakPulseAt(events, timestampMs) {
  const pulse = { de_mm: 0, dn_mm: 0, du_mm: 0, horizontal_displacement_mm: 0 }
  for (const event of events) {
    if (timestampMs < event.startMs || timestampMs > event.endMs) continue
    const phase = (timestampMs - event.startMs) / Math.max(1, event.endMs - event.startMs)
    const shape = Math.sin(Math.PI * phase)
    pulse.de_mm += event.de_mm * shape
    pulse.dn_mm += event.dn_mm * shape
    pulse.du_mm += event.du_mm * shape
    pulse.horizontal_displacement_mm += event.horizontal_displacement_mm * shape
  }
  return pulse
}

function gnssRow(stationId, timestampMs, x, y, z, device, template, origin, pulseEvents = []) {
  const pulse = gnssWeakPulseAt(pulseEvents, timestampMs)
  return {
    station_id: stationId,
    record_time: new Date(timestampMs),
    x,
    y,
    z,
    latitude: device.latitude,
    longitude: device.longitude,
    height_m: device.height_m,
    de_mm: round(template.de_mm + pulse.de_mm, 2),
    dn_mm: round(template.dn_mm + pulse.dn_mm, 2),
    du_mm: round(template.du_mm + pulse.du_mm, 2),
    horizontal_displacement_mm: round(template.horizontal_displacement_mm + pulse.horizontal_displacement_mm, 2),
    q: template.q,
    q_label: template.q_label,
    ns: template.ns,
    ratio: template.ratio,
    age: template.age,
    sigma_2d_mm: template.sigma_2d_mm,
    sigma_u_mm: template.sigma_u_mm,
    data_origin: origin,
  }
}

function interpolateGnssCoordinate(prev, next, timestampMs, seed) {
  const gapMs = next.ms - prev.ms
  const fraction = gapMs > 0 ? (timestampMs - prev.ms) / gapMs : 0
  const blend = gapMs <= 60 * 1000 ? fraction : fraction * fraction * (3 - 2 * fraction)
  const fade = Math.sin(Math.PI * fraction)
  const noiseX = deterministicNoise(timestampMs / 1000, seed + 1, 0.0004) * fade
  const noiseY = deterministicNoise(timestampMs / 1000, seed + 2, 0.0004) * fade
  const noiseZ = deterministicNoise(timestampMs / 1000, seed + 3, 0.0006) * fade
  const interpolate = (a, b, noise) => {
    const low = Math.min(a, b) - 0.001
    const high = Math.max(a, b) + 0.001
    return clamp(a + (b - a) * blend + noise, low, high)
  }
  return {
    x: interpolate(prev.x, next.x, noiseX),
    y: interpolate(prev.y, next.y, noiseY),
    z: interpolate(prev.z, next.z, noiseZ),
  }
}

function tailGnssCoordinate(prev, timestampMs, seed) {
  const elapsedSeconds = Math.max(0, (timestampMs - prev.ms) / 1000)
  const ramp = Math.min(1, elapsedSeconds / 60)
  return {
    x: prev.x + deterministicNoise(timestampMs / 1000, seed + 1, 0.0004) * ramp,
    y: prev.y + deterministicNoise(timestampMs / 1000, seed + 2, 0.0004) * ramp,
    z: prev.z + deterministicNoise(timestampMs / 1000, seed + 3, 0.0006) * ramp,
  }
}

function readGnssWorkbook(stationId) {
  const xlsxPath = path.join(GNSS_XLSX_DIR, GNSS_FILES[stationId])
  if (!fs.existsSync(xlsxPath)) throw new Error(`GNSS 表格不存在: ${xlsxPath}`)
  const workbook = XLSX.readFile(xlsxPath, { cellDates: false, raw: true, dense: true })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  if (!sheet) throw new Error(`GNSS 表格没有工作表: ${xlsxPath}`)
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: null })
  if (rows.length < 2) throw new Error(`GNSS 表格没有数据行: ${xlsxPath}`)
  return rows
}

async function seedGnssStation(client, stationId) {
  const device = await loadDevice(client, 'gnss', stationId)
  const template = await resolveGnssTemplate(client, stationId)
  const table = DEAD_TABLES.gnss[stationId]
  const rows = readGnssWorkbook(stationId)
  const seed = hashSeed(`${stationId}:gnss:dead-backfill`)

  await client.query(`DELETE FROM ${table} WHERE station_id = $1`, [stationId])

  let batch = []
  let prev = null
  let firstMs = null
  let pulseEvents = []
  let actualCount = 0
  let generatedCount = 0

  const flush = async () => {
    if (!batch.length) return
    const current = batch
    batch = []
    await insertBatch(client, table, GNSS_COLUMNS, current, {
      batchSize: 1000,
      conflictSql: 'ON CONFLICT (station_id, record_time) DO NOTHING',
    })
  }

  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index]
    if (!row) continue
    const station = String(row[0] || '').trim()
    if (station && station !== stationId) {
      throw new Error(`${GNSS_FILES[stationId]} 第 ${index + 1} 行测站名为 ${station}，期望 ${stationId}`)
    }
    const time = excelTimeToDate(row[1])
    if (!time) throw new Error(`${GNSS_FILES[stationId]} 第 ${index + 1} 行时间无效: ${row[1]}`)
    const x = Number(row[2])
    const y = Number(row[3])
    const z = Number(row[4])
    if (![x, y, z].every(Number.isFinite)) {
      throw new Error(`${GNSS_FILES[stationId]} 第 ${index + 1} 行 ECEF 坐标无效`)
    }
    const timestampMs = time.getTime()
    if (firstMs === null) {
      firstMs = timestampMs
      pulseEvents = buildGnssWeakPulseEvents(stationId, firstMs, firstMs + HISTORY_MS)
    }
    if (prev && timestampMs < prev.ms) {
      throw new Error(`${GNSS_FILES[stationId]} 时间不是递增顺序（第 ${index + 1} 行）`)
    }
    if (prev && timestampMs === prev.ms) continue

    if (prev) {
      for (let gapMs = prev.ms + GNSS_STEP_MS; gapMs < timestampMs; gapMs += GNSS_STEP_MS) {
        const coords = interpolateGnssCoordinate(prev, { ms: timestampMs, x, y, z }, gapMs, seed)
        batch.push(gnssRow(stationId, gapMs, coords.x, coords.y, coords.z, device, template, 'generated', pulseEvents))
        generatedCount += 1
        if (batch.length >= 1000) await flush()
      }
    }

    batch.push(gnssRow(stationId, timestampMs, x, y, z, device, template, 'copied', pulseEvents))
    actualCount += 1
    if (batch.length >= 1000) await flush()
    prev = { ms: timestampMs, x, y, z }
  }

  if (!prev) throw new Error(`GNSS 表格没有有效记录: ${GNSS_FILES[stationId]}`)
  const windowEndMs = Math.max(firstMs + HISTORY_MS - GNSS_STEP_MS, prev.ms)
  for (let gapMs = prev.ms + GNSS_STEP_MS; gapMs <= windowEndMs; gapMs += GNSS_STEP_MS) {
    const coords = tailGnssCoordinate(prev, gapMs, seed)
    batch.push(gnssRow(stationId, gapMs, coords.x, coords.y, coords.z, device, template, 'generated', pulseEvents))
    generatedCount += 1
    if (batch.length >= 1000) await flush()
  }
  await flush()

  const rangeResult = await client.query(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE data_origin = 'generated')::int AS generated,
            min(record_time) AS min_time,
            max(record_time) AS max_time
     FROM ${table}
     WHERE station_id = $1`,
    [stationId],
  )
  return {
    stationId,
    table,
    actual: actualCount,
    generated: generatedCount,
    total: Number(rangeResult.rows[0]?.total || 0),
    generatedInTable: Number(rangeResult.rows[0]?.generated || 0),
    start: rangeResult.rows[0]?.min_time,
    end: rangeResult.rows[0]?.max_time,
  }
}
async function runSection(name, fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    console.log(`[seed-dead] ${name}:`, JSON.stringify(result))
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}

async function main() {
  if (!fs.existsSync(MIGRATION_FILE)) throw new Error(`迁移文件不存在: ${MIGRATION_FILE}`)
  await pool.query(fs.readFileSync(MIGRATION_FILE, 'utf8'))
  console.log(`[seed-dead] 迁移已应用: ${path.basename(MIGRATION_FILE)}`)

  const requested = new Set(
    String(process.env.MONITORING_DEAD_ONLY || '')
      .split(',')
      .map(item => item.trim().toLowerCase())
      .filter(Boolean),
  )
  const enabled = name => !requested.size || requested.has(name)
  const summary = {}

  if (enabled('weather')) {
    summary.weather = await runSection('weather', client => seedWeather(client))
  }
  if (enabled('seismic')) {
    const seismicDevice = await loadDevice(pool, 'seismic', SEISMIC_DEVICE_ID)
    summary.seismicTelemetry = await runSection('seismicTelemetry', client => seedSeismicTelemetry(client, seismicDevice))
    summary.seismicWaveforms = await runSection('seismicWaveforms', client => seedSeismicWaveforms(client))
  }
  if (enabled('gnss')) {
    summary.gnss = []
    for (const stationId of GNSS_STATION_IDS) {
      summary.gnss.push(await runSection(`gnss-${stationId}`, client => seedGnssStation(client, stationId)))
    }
  }

  console.log('[seed-dead] 完成:', JSON.stringify(summary, null, 2))
  return summary
}

try {
  await main()
} catch (error) {
  console.error('[seed-dead] 失败:', error)
  process.exitCode = 1
} finally {
  await pool.end().catch(() => {})
}