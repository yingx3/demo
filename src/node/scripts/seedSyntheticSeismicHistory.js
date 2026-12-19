import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })
const { default: pool } = await import('../db.js')

const ROOT = path.resolve(__dirname, '../../..')
const BACKEND_ROOT = path.resolve(__dirname, '../../../../backend/hd-mao_0322')
const WAVE_DIR = path.join(BACKEND_ROOT, 'data/monitoring_feed/seismic/dzd')
const MIGRATION_FILE = path.join(__dirname, '../migrations/2026-12-18_synthetic_seismic_history.sql')

const SAMPLE_RATE = 250
const WINDOW_POINTS = 2048
const WINDOW_DURATION_MS = Math.round((WINDOW_POINTS - 1) * 1000 / SAMPLE_RATE)
const TELEMETRY_STEP_MS = 5 * 60 * 1000
const WAVEFORM_STEP_MS = 10 * 60 * 1000
const HISTORY_DAYS = 7
const HISTORY_MS = HISTORY_DAYS * 24 * 60 * 60 * 1000

const STATIONS = [
  {
    deviceId: '5200374',
    name: '色东普374站',
    longitude: 94.92959444,
    latitude: 29.77321667,
    height: 3149,
    table: 'monitoring_feed_seismic_history_5200374',
    seed: 5200374,
    batteryOffset: -0.035,
    tiltOffset: -0.32,
    amplitudeScale: 0.84,
  },
  {
    deviceId: '5200375',
    name: '色东普375站',
    longitude: 94.93275833,
    latitude: 29.76556111,
    height: 3059,
    table: 'monitoring_feed_seismic_history_5200375',
    seed: 5200375,
    batteryOffset: 0.048,
    tiltOffset: 0.46,
    amplitudeScale: 1.0,
  },
  {
    deviceId: '5200376',
    name: '色东普376站',
    longitude: 94.92926389,
    latitude: 29.76200278,
    height: 3089,
    table: 'monitoring_feed_seismic_history_5200376',
    seed: 5200376,
    batteryOffset: 0.012,
    tiltOffset: 0.08,
    amplitudeScale: 1.12,
  },
]

const TEMPLATE_FILES = {
  X: [
    'wave_X_20261218_132543.csv',
    'wave_X_20261218_123943.csv',
    'wave_X_20261218_122743.csv',
    'wave_X_20261218_133143.csv',
  ],
  Y: [
    'wave_Y_20261218_132543.csv',
    'wave_Y_20261218_123943.csv',
    'wave_Y_20261218_122743.csv',
    'wave_Y_20261218_133143.csv',
  ],
  Z: [
    'wave_Z_20261218_123943.csv',
    'wave_Z_20261218_132543.csv',
    'wave_Z_20261218_122743.csv',
    'wave_Z_20261218_133143.csv',
  ],
}

const COLUMNS = [
  'device_id', 'record_type', 'recorded_at',
  'battery_v', 'tilt_deg', 'latitude', 'longitude', 'height_m',
  'signal_intensity_dbm', 'sinr_db', 'gps_intensity', 'memory_value',
  'charging_status', 'charging_value',
  'direction', 'file_name', 'file_time_utc', 'start_time', 'end_time',
  'sample_rate_hz', 'point_count', 'min_mv', 'max_mv', 'mean_mv', 'rms_mv',
  'waveform_mv', 'raw', 'metadata',
]
const CONFLICT_COLUMNS = ['device_id', 'record_type', 'recorded_at', 'direction']

function hashSeed(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function gaussian(rand) {
  let u = 0
  let v = 0
  while (u === 0) u = rand()
  while (v === 0) v = rand()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function round4(value) {
  return Math.round(value * 10000) / 10000
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function loadTemplate(fileName) {
  const fullPath = path.join(WAVE_DIR, fileName)
  if (!fs.existsSync(fullPath)) return null
  try {
    const text = fs.readFileSync(fullPath, 'utf8')
    const lines = text.split(/\r?\n/).filter(line => line.trim())
    if (!lines.length) return null
    const header = lines[0].split(',').map(item => item.trim())
    let voltageIndex = header.findIndex(item => /voltage/i.test(item))
    if (voltageIndex < 0) voltageIndex = header.length - 1
    const values = []
    for (let i = 1; i < lines.length; i += 1) {
      const value = Number(lines[i].split(',')[voltageIndex])
      if (Number.isFinite(value)) values.push(value)
    }
    return values.length >= WINDOW_POINTS ? values : null
  } catch (error) {
    console.warn(`[seed-synthetic-seismic] 无法读取模板 ${fileName}: ${error.message}`)
    return null
  }
}

function buildTemplatePools() {
  const pools = {}
  for (const direction of ['X', 'Y', 'Z']) {
    pools[direction] = TEMPLATE_FILES[direction].map(loadTemplate).filter(Boolean)
    console.log(`[seed-synthetic-seismic] ${direction} 模板 ${pools[direction].length} 个`)
  }
  return pools
}

function fallbackNoise(rand) {
  const values = new Array(30000)
  let current = 0
  for (let i = 0; i < values.length; i += 1) {
    current = current * 0.994 + (rand() - 0.5) * 0.035
    values[i] = current + (rand() - 0.5) * 0.012
  }
  return values
}

function generateWaveform(station, stationIndex, windowIndex, direction, timestampMs, pools) {
  const rand = mulberry32(hashSeed(`${station.deviceId}:${windowIndex}:${direction}`))
  const pool = pools[direction]
  const template = pool.length
    ? pool[Math.floor(rand() * pool.length)]
    : fallbackNoise(rand)
  const maxOffset = Math.max(1, template.length - WINDOW_POINTS)
  const offset = Math.floor(rand() * maxOffset)
  const directionScale = { X: 1.0, Y: 0.94, Z: 0.82 }[direction] || 1.0
  const baseScale = station.amplitudeScale * directionScale * (0.82 + 0.36 * rand())
  const phase = rand() * Math.PI * 2
  const burstWindow = windowIndex % 12 === 5
  const burstCenter = WINDOW_POINTS * (0.34 + 0.3 * rand())
  const values = new Array(WINDOW_POINTS)
  let sum = 0
  let sumSq = 0
  let min = Infinity
  let max = -Infinity

  for (let i = 0; i < WINDOW_POINTS; i += 1) {
    const source = template[(offset + i) % template.length]
    const slowWave = 1 + 0.10 * Math.sin((i / WINDOW_POINTS) * Math.PI * 4 + phase)
    const burst = burstWindow
      ? 1 + 0.75 * Math.exp(-Math.pow((i - burstCenter) / (WINDOW_POINTS * 0.11), 2))
      : 1
    const drift = 0.008 * Math.sin((i / WINDOW_POINTS) * Math.PI * 2 + phase)
      + 0.006 * (i / WINDOW_POINTS - 0.5)
    const noise = gaussian(rand) * (direction === 'Z' ? 0.0045 : 0.007)
    const value = round4(clamp(source * baseScale * slowWave * burst + drift + noise, -2.5, 2.5))
    values[i] = value
    sum += value
    sumSq += value * value
    if (value < min) min = value
    if (value > max) max = value
  }

  const mean = sum / WINDOW_POINTS
  const rms = Math.sqrt(sumSq / WINDOW_POINTS)
  const start = new Date(timestampMs)
  const end = new Date(timestampMs + WINDOW_DURATION_MS)
  const compact = start.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const fileTimeUtc = compact.replace('T', '_').replace('Z', '')
  const fileName = `wave_${direction}_${fileTimeUtc}.csv`

  return {
    id: null,
    device_id: station.deviceId,
    record_type: 'waveform',
    recorded_at: start,
    direction,
    file_name: fileName,
    file_time_utc: fileTimeUtc,
    start_time: start,
    end_time: end,
    sample_rate_hz: SAMPLE_RATE,
    point_count: WINDOW_POINTS,
    min_mv: min,
    max_mv: max,
    mean_mv: round4(mean),
    rms_mv: round4(rms),
    waveform_mv: values,
    metadata: {
      source: 'synthetic_history',
      templateDeviceId: '5200369',
      templateFiles: TEMPLATE_FILES[direction],
      stationIndex,
      windowIndex,
      synthetic: true,
    },
  }
}

function makeTelemetrySnapshot(station, stationIndex, index, total, timestampMs, recordType = 'telemetry') {
  const rand = mulberry32(hashSeed(`${station.deviceId}:telemetry:${index}`))
  const f = total > 1 ? index / (total - 1) : 0
  const phase = stationIndex * 1.7
  const battery = 8.25 + station.batteryOffset - 0.055 * f
    + 0.018 * Math.sin(f * Math.PI * 5 + phase) + gaussian(rand) * 0.004
  const tilt = 4.55 + station.tiltOffset + 0.34 * Math.sin(f * Math.PI * 7 + phase)
    + gaussian(rand) * 0.16
  const signal = -78 + 1.8 * Math.sin(f * Math.PI * 4 + phase) + gaussian(rand) * 1.15
  const sinr = 19.1 + 1.4 * Math.sin(f * Math.PI * 3 + phase) + gaussian(rand) * 0.75
  const gps = 40.0 + 1.6 * Math.sin(f * Math.PI * 2 + phase) + gaussian(rand) * 0.9
  const memory = 230 + 3.5 * Math.sin(f * Math.PI * 2 + phase) + gaussian(rand) * 0.8
  return {
    device_id: station.deviceId,
    record_type: recordType,
    recorded_at: new Date(timestampMs),
    battery_v: round4(clamp(battery, 7.9, 8.5)),
    tilt_deg: round4(clamp(tilt, 2.8, 6.2)),
    latitude: station.latitude,
    longitude: station.longitude,
    height_m: station.height ?? null,
    signal_intensity_dbm: round4(clamp(signal, -90, -68)),
    sinr_db: round4(clamp(sinr, 12, 26)),
    gps_intensity: round4(clamp(gps, 33, 48)),
    memory_value: round4(clamp(memory, 218, 240)),
    charging_status: '7',
    charging_value: 0,
    raw: {
      source: 'synthetic_history',
      templateDeviceId: '5200369',
      station: station.name,
      sequence: index,
    },
  }
}

function buildTelemetryRow(station, stationIndex, index, total, timestampMs) {
  return {
    ...makeTelemetrySnapshot(station, stationIndex, index, total, timestampMs, 'telemetry'),
    direction: '',
    file_name: null,
    file_time_utc: null,
    start_time: null,
    end_time: null,
    sample_rate_hz: SAMPLE_RATE,
    point_count: 0,
    min_mv: null,
    max_mv: null,
    mean_mv: null,
    rms_mv: null,
    waveform_mv: null,
    metadata: {
      source: 'synthetic_history',
      templateDeviceId: '5200369',
      station: station.name,
      synthetic: true,
    },
  }
}

function attachWaveformTelemetry(waveformRow, station, stationIndex, telemetryIndex, telemetryTotal) {
  const snapshot = makeTelemetrySnapshot(
    station,
    stationIndex,
    telemetryIndex,
    telemetryTotal,
    waveformRow.start_time.getTime(),
    'waveform',
  )
  return {
    ...snapshot,
    direction: waveformRow.direction,
    file_name: waveformRow.file_name,
    file_time_utc: waveformRow.file_time_utc,
    start_time: waveformRow.start_time,
    end_time: waveformRow.end_time,
    sample_rate_hz: waveformRow.sample_rate_hz,
    point_count: waveformRow.point_count,
    min_mv: waveformRow.min_mv,
    max_mv: waveformRow.max_mv,
    mean_mv: waveformRow.mean_mv,
    rms_mv: waveformRow.rms_mv,
    waveform_mv: waveformRow.waveform_mv,
    metadata: waveformRow.metadata,
  }
}
async function upsertRows(client, table, rows, batchSize, jsonColumns) {
  if (!Array.isArray(rows) || !rows.length) return 0
  const updateColumns = COLUMNS.filter(column => !CONFLICT_COLUMNS.includes(column))
  const setSql = updateColumns.map(column => `${column} = EXCLUDED.${column}`).join(', ')
  const conflictSql = setSql
    ? `ON CONFLICT (${CONFLICT_COLUMNS.join(', ')}) DO UPDATE SET ${setSql}`
    : `ON CONFLICT (${CONFLICT_COLUMNS.join(', ')}) DO NOTHING`
  let processed = 0
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const batch = rows.slice(offset, offset + batchSize)
    const params = []
    const groups = []
    for (const row of batch) {
      const placeholders = COLUMNS.map(column => {
        let value = row[column] === undefined ? null : row[column]
        if (jsonColumns.has(column) && value !== null) value = JSON.stringify(value)
        params.push(value)
        return `$${params.length}${jsonColumns.has(column) ? '::jsonb' : ''}`
      })
      groups.push(`(${placeholders.join(', ')})`)
    }
    await client.query(
      `INSERT INTO ${table} (${COLUMNS.join(', ')}) VALUES ${groups.join(', ')} ${conflictSql}`,
      params,
    )
    processed += batch.length
  }
  return processed
}

async function seedStation(client, station, stationIndex, endMs, pools) {
  const startMs = endMs - HISTORY_MS
  const telemetryTotal = Math.floor((endMs - startMs) / TELEMETRY_STEP_MS) + 1
  const telemetryRows = []
  for (let i = 0; i < telemetryTotal; i += 1) {
    const timestampMs = startMs + i * TELEMETRY_STEP_MS
    telemetryRows.push(buildTelemetryRow(station, stationIndex, i, telemetryTotal, timestampMs))
  }

  const waveformRows = []
  const firstWindow = Math.ceil(startMs / WAVEFORM_STEP_MS) * WAVEFORM_STEP_MS
  let windowIndex = 0
  for (
    let timestampMs = firstWindow;
    timestampMs + WINDOW_DURATION_MS <= endMs;
    timestampMs += WAVEFORM_STEP_MS
  ) {
    const telemetryIndex = Math.round((timestampMs - startMs) / TELEMETRY_STEP_MS)
    for (const direction of ['X', 'Y', 'Z']) {
      const waveform = generateWaveform(station, stationIndex, windowIndex, direction, timestampMs, pools)
      waveformRows.push(
        attachWaveformTelemetry(waveform, station, stationIndex, telemetryIndex, telemetryTotal),
      )
    }
    windowIndex += 1
  }

  await client.query(`TRUNCATE TABLE ${station.table} RESTART IDENTITY`)
  const telemetryInserted = await upsertRows(
    client,
    station.table,
    telemetryRows,
    200,
    new Set(['raw', 'metadata']),
  )
  const waveformInserted = await upsertRows(
    client,
    station.table,
    waveformRows,
    12,
    new Set(['waveform_mv', 'raw', 'metadata']),
  )
  return {
    deviceId: station.deviceId,
    name: station.name,
    table: station.table,
    telemetryRows: telemetryInserted,
    waveformRows: waveformInserted,
    startTime: new Date(startMs).toISOString(),
    endTime: new Date(endMs).toISOString(),
  }
}

async function main() {
  if (!fs.existsSync(MIGRATION_FILE)) {
    throw new Error(`迁移文件不存在: ${MIGRATION_FILE}`)
  }
  await pool.query(fs.readFileSync(MIGRATION_FILE, 'utf8'))
  const pools = buildTemplatePools()
  const endMs = Math.floor(Date.now() / TELEMETRY_STEP_MS) * TELEMETRY_STEP_MS
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const summary = []
    for (let index = 0; index < STATIONS.length; index += 1) {
      const station = STATIONS[index]
      const result = await seedStation(client, station, index, endMs, pools)
      summary.push(result)
      console.log(
        `[seed-synthetic-seismic] ${station.name} (${station.deviceId}) telemetry=${result.telemetryRows} waveform=${result.waveformRows} range=${result.startTime}..${result.endTime}`,
      )
    }
    await client.query('COMMIT')
    console.log(JSON.stringify({ ok: true, endTime: new Date(endMs).toISOString(), stations: summary }, null, 2))
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}

try {
  await main()
} catch (error) {
  console.error('[seed-synthetic-seismic] 失败:', error)
  process.exitCode = 1
} finally {
  await pool.end().catch(() => {})
}