import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

const { default: pool } = await import('../db.js')
const { DEAD_TABLES, GNSS_STATION_IDS } = await import('../monitoringFeedDead.js')

const BACKEND_ROOT = path.resolve(__dirname, '../../../../backend/hd-mao_0322')
const WAVE_DIR = path.join(BACKEND_ROOT, 'data/monitoring_feed/seismic/dzd')
const WEATHER_STEP_MS = 5 * 60 * 1000
const SEISMIC_TELEMETRY_STEP_MS = 15 * 1000
const SEISMIC_WAVEFORM_STEP_MS = 10 * 60 * 1000
const WAVEFORM_SAMPLE_RATE = 250
const WAVEFORM_POINTS = 2048
const WAVEFORM_DURATION_MS = Math.round(((WAVEFORM_POINTS - 1) * 1000) / WAVEFORM_SAMPLE_RATE)
const GNSS_STEP_MS = 1000
const WEATHER_STATION_ID = 'CHGS01'
const SEISMIC_DEVICE_ID = '5200369'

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
  'device_id', 'direction', 'file_name', 'file_time_utc', 'start_time', 'end_time',
  'sample_rate_hz', 'point_count', 'min_mv', 'max_mv', 'mean_mv', 'rms_mv',
  'file_size_bytes', 'file_mtime', 'waveform_mv', 'metadata', 'data_origin',
]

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

function deterministicNoise(timestampMs, seed, scale) {
  const seconds = timestampMs / 1000
  return ((Math.sin(seconds * 0.017 + seed) + 0.5 * Math.sin(seconds * 0.071 + seed * 1.7)) / 1.5) * scale
}

function metricStats(rows, key) {
  const values = rows.map(row => Number(row[key])).filter(Number.isFinite)
  return {
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null,
    mean: average(values, null),
  }
}

async function insertBatch(client, table, columns, rows, options = {}) {
  if (!Array.isArray(rows) || !rows.length) return 0
  const batchSize = Math.max(1, Number(options.batchSize) || 1000)
  const jsonColumns = new Set(options.jsonColumns || [])
  const conflictSql = options.conflictSql || 'ON CONFLICT DO NOTHING'
  let inserted = 0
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
    const result = await client.query(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${groups.join(', ')} ${conflictSql}`,
      params,
    )
    inserted += Number(result.rowCount || 0)
  }
  return inserted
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
    const rainMin = stats.rain_total_mm?.min
    const rainMax = stats.rain_total_mm?.max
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
      row.rain_total_mm = rainMin ?? 0
    }
  }
  row.precipitation_mm = 0
  row.light_lux = Math.max(0, Number(row.light_lux) || 0)
  row.wind_speed_ms = Math.max(0, Number(row.wind_speed_ms) || 0)
  return row
}

async function topUpWeather(client, nowMs) {
  const table = DEAD_TABLES.weather
  const maxResult = await client.query(
    `SELECT max(obs_time) AS max_time FROM ${table} WHERE station_id = $1`,
    [WEATHER_STATION_ID],
  )
  const oldMax = asDate(maxResult.rows[0]?.max_time)
  if (!oldMax) throw new Error('气象死数据表为空，无法续补')
  const oldMaxMs = oldMax.getTime()
  const firstMs = Math.ceil((oldMaxMs + 1) / WEATHER_STEP_MS) * WEATHER_STEP_MS
  const lastMs = Math.floor(nowMs / WEATHER_STEP_MS) * WEATHER_STEP_MS
  if (firstMs > lastMs) {
    return { table, oldMax: oldMax.toISOString(), newMax: oldMax.toISOString(), inserted: 0 }
  }

  const rowsResult = await client.query(
    `SELECT station_id, obs_time, temperature_c, humidity_pct, pressure_hpa, light_lux,
            wind_speed_ms, wind_direction_deg, precipitation_mm, rain_total_mm, data_origin
     FROM ${table}
     WHERE station_id = $1
     ORDER BY obs_time ASC`,
    [WEATHER_STATION_ID],
  )
  const rows = rowsResult.rows.map(row => ({ ...row, ms: asDate(row.obs_time).getTime() }))
  const copiedRows = rows.filter(row => row.data_origin === 'copied')
  const basisRows = copiedRows.length >= 24 ? copiedRows : rows
  const template = buildHourlyWeatherTemplate(basisRows)
  const stats = {}
  const keys = ['temperature_c', 'humidity_pct', 'pressure_hpa', 'light_lux', 'wind_speed_ms', 'wind_direction_deg']
  for (const key of keys) stats[key] = metricStats(basisRows, key)
  stats.rain_total_mm = metricStats(basisRows, 'rain_total_mm')
  const seed = hashSeed(`${WEATHER_STATION_ID}:dead-backfill`)
  const prev = rows[rows.length - 1]
  const generatedRows = []
  for (let timestampMs = firstMs; timestampMs <= lastMs; timestampMs += WEATHER_STEP_MS) {
    generatedRows.push(buildGeneratedWeatherRow(timestampMs, prev, null, template, stats, seed))
  }
  const inserted = await insertBatch(client, table, WEATHER_COLUMNS, generatedRows, {
    batchSize: 500,
    jsonColumns: ['raw'],
    conflictSql: 'ON CONFLICT (station_id, obs_time) DO NOTHING',
  })
  return {
    table,
    oldMax: oldMax.toISOString(),
    newMax: new Date(lastMs).toISOString(),
    rangeStart: new Date(firstMs).toISOString(),
    generated: generatedRows.length,
    inserted,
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

async function topUpSeismicTelemetry(client, device, nowMs) {
  const table = DEAD_TABLES.seismicTelemetry
  const maxResult = await client.query(
    `SELECT max(recorded_at) AS max_time FROM ${table} WHERE device_id = $1`,
    [SEISMIC_DEVICE_ID],
  )
  const oldMax = asDate(maxResult.rows[0]?.max_time)
  if (!oldMax) throw new Error('地震动死数据遥测表为空，无法续补')
  const oldMaxMs = oldMax.getTime()
  const firstMs = Math.ceil((oldMaxMs + 1) / SEISMIC_TELEMETRY_STEP_MS) * SEISMIC_TELEMETRY_STEP_MS
  const lastMs = Math.floor(nowMs / SEISMIC_TELEMETRY_STEP_MS) * SEISMIC_TELEMETRY_STEP_MS
  if (firstMs > lastMs) {
    return { table, oldMax: oldMax.toISOString(), newMax: oldMax.toISOString(), inserted: 0 }
  }

  const rowsResult = await client.query(
    `SELECT recorded_at, battery_v, tilt_deg, signal_intensity_dbm, sinr_db,
            gps_intensity, memory_value, data_origin
     FROM ${table}
     WHERE device_id = $1
     ORDER BY recorded_at ASC`,
    [SEISMIC_DEVICE_ID],
  )
  const rows = rowsResult.rows.map(row => ({ ...row, ms: asDate(row.recorded_at).getTime() }))
  const copiedRows = rows.filter(row => row.data_origin === 'copied')
  const basisRows = copiedRows.length ? copiedRows : rows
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
    const item = metricStats(basisRows, key)
    stats[key] = Number.isFinite(item.min) && Number.isFinite(item.max) ? item : fallback[key]
  }
  const seed = hashSeed(`${SEISMIC_DEVICE_ID}:telemetry:dead-backfill`)
  const generatedRows = []
  for (let timestampMs = firstMs; timestampMs <= lastMs; timestampMs += SEISMIC_TELEMETRY_STEP_MS) {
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
  const inserted = await insertBatch(client, table, SEISMIC_TELEMETRY_COLUMNS, generatedRows, {
    batchSize: 1000,
    jsonColumns: ['raw'],
    conflictSql: 'ON CONFLICT (device_id, recorded_at) DO NOTHING',
  })
  return {
    table,
    oldMax: oldMax.toISOString(),
    newMax: new Date(lastMs).toISOString(),
    rangeStart: new Date(firstMs).toISOString(),
    generated: generatedRows.length,
    inserted,
  }
}

async function topUpSeismicWaveforms(client, nowMs) {
  const table = DEAD_TABLES.seismicWaveforms
  const rangeResult = await client.query(
    `SELECT min(start_time) AS min_time, max(start_time) AS max_time
     FROM ${table} WHERE device_id = $1`,
    [SEISMIC_DEVICE_ID],
  )
  const oldMin = asDate(rangeResult.rows[0]?.min_time)
  const oldMax = asDate(rangeResult.rows[0]?.max_time)
  if (!oldMin || !oldMax) throw new Error('地震动死数据波形表为空，无法续补')
  const oldMaxMs = oldMax.getTime()
  const firstGridMs = Math.ceil((oldMaxMs + 1) / SEISMIC_WAVEFORM_STEP_MS) * SEISMIC_WAVEFORM_STEP_MS
  const lastGridMs = Math.floor((nowMs - WAVEFORM_DURATION_MS) / SEISMIC_WAVEFORM_STEP_MS) * SEISMIC_WAVEFORM_STEP_MS
  if (firstGridMs > lastGridMs) {
    return { table, oldMax: oldMax.toISOString(), newMax: oldMax.toISOString(), inserted: 0 }
  }

  const rowsResult = await client.query(
    `SELECT direction, start_time, file_name, min_mv, max_mv, rms_mv, waveform_mv, data_origin
     FROM ${table}
     WHERE device_id = $1
     ORDER BY start_time ASC`,
    [SEISMIC_DEVICE_ID],
  )
  const rows = rowsResult.rows.map(row => ({ ...row, ms: asDate(row.start_time).getTime() }))
  const copiedRows = rows.filter(row => row.data_origin === 'copied')
  const basisRows = copiedRows.length ? copiedRows : rows
  const existingBuckets = { X: new Set(), Y: new Set(), Z: new Set() }
  for (const row of rows) {
    if (existingBuckets[row.direction]) {
      existingBuckets[row.direction].add(Math.floor(row.ms / SEISMIC_WAVEFORM_STEP_MS))
    }
  }
  const directionStats = {}
  for (const direction of ['X', 'Y', 'Z']) {
    const directionRows = basisRows.filter(row => row.direction === direction)
    const rmsValues = directionRows.map(row => Number(row.rms_mv)).filter(Number.isFinite)
    const maxValues = directionRows
      .map(row => Math.max(Math.abs(Number(row.min_mv) || 0), Math.abs(Number(row.max_mv) || 0)))
      .filter(Number.isFinite)
    directionStats[direction] = {
      rms: average(rmsValues, direction === 'Z' ? 0.12 : 0.28),
      maxAbs: average(maxValues, direction === 'Z' ? 0.25 : 0.55),
    }
  }
  const templates = { X: [], Y: [], Z: [] }
  for (const direction of ['X', 'Y', 'Z']) {
    const candidates = basisRows.filter(row => row.direction === direction).slice(-12).reverse()
    for (const row of candidates) {
      if (templates[direction].length >= 4) break
      let values = loadWaveTemplate(row.file_name)
      if (!values && Array.isArray(row.waveform_mv)) {
        const parsed = row.waveform_mv.map(Number).filter(Number.isFinite)
        if (parsed.length >= WAVEFORM_POINTS) values = parsed
      }
      if (values) templates[direction].push(values)
    }
  }

  const originGridMs = Math.ceil(oldMin.getTime() / SEISMIC_WAVEFORM_STEP_MS) * SEISMIC_WAVEFORM_STEP_MS
  const generatedRows = []
  for (let timestampMs = firstGridMs; timestampMs <= lastGridMs; timestampMs += SEISMIC_WAVEFORM_STEP_MS) {
    const bucket = Math.floor(timestampMs / SEISMIC_WAVEFORM_STEP_MS)
    const windowIndex = Math.max(1, Math.floor((timestampMs - originGridMs) / SEISMIC_WAVEFORM_STEP_MS) + 1)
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
  const inserted = await insertBatch(client, table, SEISMIC_WAVEFORM_COLUMNS, generatedRows, {
    batchSize: 25,
    jsonColumns: ['waveform_mv', 'metadata'],
    conflictSql: 'ON CONFLICT (file_name) DO NOTHING',
  })
  const newMax = generatedRows.length
    ? new Date(Math.max(...generatedRows.map(row => row.start_time.getTime()))).toISOString()
    : oldMax.toISOString()
  return {
    table,
    oldMax: oldMax.toISOString(),
    newMax,
    rangeStart: new Date(firstGridMs).toISOString(),
    generated: generatedRows.length,
    inserted,
    templates: Object.fromEntries(Object.entries(templates).map(([key, value]) => [key, value.length])),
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

function tailGnssCoordinate(prev, timestampMs, seed) {
  const elapsedSeconds = Math.max(0, (timestampMs - prev.ms) / 1000)
  const ramp = Math.min(1, elapsedSeconds / 60)
  return {
    x: prev.x + deterministicNoise(timestampMs / 1000, seed + 1, 0.0004) * ramp,
    y: prev.y + deterministicNoise(timestampMs / 1000, seed + 2, 0.0004) * ramp,
    z: prev.z + deterministicNoise(timestampMs / 1000, seed + 3, 0.0006) * ramp,
  }
}

async function resolveGnssTemplate(client, stationId, table) {
  const fixed = GNSS_FIXED_TEMPLATES[stationId]
  const matched = await client.query(
    `SELECT q, q_label, ns, ratio, age, sigma_2d_mm, sigma_u_mm
     FROM ${table}
     WHERE station_id = $1
       AND data_origin = 'copied'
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

async function topUpGnssStation(client, stationId, nowMs) {
  const table = DEAD_TABLES.gnss[stationId]
  const device = await loadDevice(client, 'gnss', stationId)
  const rangeResult = await client.query(
    `SELECT min(record_time) AS min_time, max(record_time) AS max_time
     FROM ${table} WHERE station_id = $1`,
    [stationId],
  )
  const oldMin = asDate(rangeResult.rows[0]?.min_time)
  const oldMax = asDate(rangeResult.rows[0]?.max_time)
  if (!oldMin || !oldMax) throw new Error(`GNSS 死数据表为空: ${stationId}`)
  const oldMaxMs = oldMax.getTime()
  const firstMs = Math.ceil((oldMaxMs + 1) / GNSS_STEP_MS) * GNSS_STEP_MS
  const lastMs = Math.floor(nowMs / GNSS_STEP_MS) * GNSS_STEP_MS
  if (firstMs > lastMs) {
    return { table, stationId, oldMax: oldMax.toISOString(), newMax: oldMax.toISOString(), inserted: 0 }
  }

  const anchorResult = await client.query(
    `SELECT record_time, x, y, z
     FROM ${table}
     WHERE station_id = $1 AND data_origin = 'copied'
     ORDER BY record_time DESC
     LIMIT 1`,
    [stationId],
  )
  const anchorRow = anchorResult.rows[0] || (await client.query(
    `SELECT record_time, x, y, z
     FROM ${table}
     WHERE station_id = $1
     ORDER BY record_time DESC
     LIMIT 1`,
    [stationId],
  )).rows[0]
  const anchor = {
    ms: asDate(anchorRow.record_time).getTime(),
    x: Number(anchorRow.x),
    y: Number(anchorRow.y),
    z: Number(anchorRow.z),
  }
  const template = await resolveGnssTemplate(client, stationId, table)
  const seed = hashSeed(`${stationId}:gnss:dead-backfill`)
  const pulseEvents = buildGnssWeakPulseEvents(stationId, oldMin.getTime(), lastMs)
  let inserted = 0
  let batch = []
  const flush = async () => {
    if (!batch.length) return
    const current = batch
    batch = []
    inserted += await insertBatch(client, table, GNSS_COLUMNS, current, {
      batchSize: 1000,
      conflictSql: 'ON CONFLICT (station_id, record_time) DO NOTHING',
    })
  }

  for (let timestampMs = firstMs; timestampMs <= lastMs; timestampMs += GNSS_STEP_MS) {
    const coords = tailGnssCoordinate(anchor, timestampMs, seed)
    batch.push(gnssRow(stationId, timestampMs, coords.x, coords.y, coords.z, device, template, 'generated', pulseEvents))
    if (batch.length >= 1000) await flush()
  }
  await flush()
  return {
    table,
    stationId,
    oldMax: oldMax.toISOString(),
    newMax: new Date(lastMs).toISOString(),
    rangeStart: new Date(firstMs).toISOString(),
    inserted,
  }
}

async function runSection(name, fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    console.log(`[topup-dead] ${name}:`, JSON.stringify(result))
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}

async function main() {
  const nowMs = Date.now()
  const requested = new Set(
    String(process.env.MONITORING_TOPUP_ONLY || '')
      .split(',')
      .map(item => item.trim().toLowerCase())
      .filter(Boolean),
  )
  const enabled = name => !requested.size || requested.has(name)
  const summary = {
    now: new Date(nowMs).toISOString(),
    nowBeijing: beijingDateString(new Date(nowMs)),
  }

  if (enabled('weather')) {
    summary.weather = await runSection('weather', client => topUpWeather(client, nowMs))
  }
  if (enabled('seismic')) {
    const device = await loadDevice(pool, 'seismic', SEISMIC_DEVICE_ID)
    summary.seismicTelemetry = await runSection('seismicTelemetry', client => topUpSeismicTelemetry(client, device, nowMs))
    summary.seismicWaveforms = await runSection('seismicWaveforms', client => topUpSeismicWaveforms(client, nowMs))
  }
  if (enabled('gnss')) {
    summary.gnss = []
    for (const stationId of GNSS_STATION_IDS) {
      summary.gnss.push(await runSection(`gnss-${stationId}`, client => topUpGnssStation(client, stationId, nowMs)))
    }
  }

  console.log('[topup-dead] 完成:', JSON.stringify(summary, null, 2))
}

try {
  await main()
} catch (error) {
  console.error('[topup-dead] 失败:', error)
  process.exitCode = 1
} finally {
  await pool.end().catch(() => {})
}
