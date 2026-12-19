import express from 'express'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'
import { pool } from '../db.js'
import {
  DEAD_TABLES,
  GNSS_STATION_IDS,
  getDeadGnssTable,
  getDeviceSourceMode,
  isDeadDevice,
  loadMonitoringFeedDevice,
} from '../monitoringFeedDead.js'
import { resolveSeismicDeviceName } from '../monitoringFeedDeviceLabels.js'

/**
 * 新增监测设备数据只读路由。
 *
 * 读取 backend/hd-mao_0322/data/monitoring_feed 下的采集结果，
 * 并以只读方式查询三个模拟地震站的独立历史表；
 * 不修改原 /weather/*、/dzd/*、/device/* 或 dzd-devices.json。
 */
const router = express.Router()
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_FEED_DIR = path.resolve(
  __dirname,
  '../../../../backend/hd-mao_0322/data/monitoring_feed',
)
const getFeedDir = () => path.resolve(process.env.MONITORING_FEED_DIR || DEFAULT_FEED_DIR)
const WAVE_FILE_PATTERN = /^wave_([XYZ])(?:_(\d{8})_(\d{6})(?:_(\d+))?)?\.csv$/i
const DEFAULT_PREDICT_SCRIPT_DIR = path.resolve(
  __dirname,
  '../../../../backend/hd-mao_0322/suanfa/dzd/scripts',
)

function getPredictSettings() {
  return {
    scriptDir: path.resolve(
      process.env.MONITORING_PREDICT_SCRIPT_DIR ||
        process.env.DZD_SCRIPT_DIR ||
        DEFAULT_PREDICT_SCRIPT_DIR,
    ),
    python: process.env.MONITORING_PREDICT_PYTHON || process.env.DZD_PYTHON || 'python',
    timeoutMs: Math.max(
      10000,
      Number(process.env.MONITORING_PREDICT_TIMEOUT_MS || process.env.DZD_PREDICT_TIMEOUT_MS || 180000),
    ),
  }
}
const CHANNELS = ['Z', 'X', 'Y']
const SYNTHETIC_SEISMIC_TABLES = Object.freeze({
  '5200374': 'monitoring_feed_seismic_history_5200374',
  '5200375': 'monitoring_feed_seismic_history_5200375',
  '5200376': 'monitoring_feed_seismic_history_5200376',
})
const SYNTHETIC_SEISMIC_IDS = Object.keys(SYNTHETIC_SEISMIC_TABLES)
const isSyntheticSeismicId = value =>
  Object.prototype.hasOwnProperty.call(SYNTHETIC_SEISMIC_TABLES, String(value || '').trim())
const syntheticSeismicTable = value =>
  SYNTHETIC_SEISMIC_TABLES[String(value || '').trim()] || ''

function syntheticSeismicDeviceDto(row) {
  const deviceId = String(row.device_id)
  const name = resolveSeismicDeviceName(deviceId, row.name || `地震 ${deviceId}`)
  return {
    deviceId,
    name,
    displayName: name,
    lng: row.longitude == null ? null : Number(row.longitude),
    lat: row.latitude == null ? null : Number(row.latitude),
    height: row.height_m == null ? 0 : Number(row.height_m),
    directions: ['X', 'Y', 'Z'],
    synthetic: true,
    source: 'synthetic_history',
  }
}

async function loadSyntheticSeismicDevices() {
  const { rows } = await pool.query(
    `SELECT device_id, name, longitude, latitude, height_m
     FROM monitoring_feed_devices
     WHERE device_type = 'seismic' AND device_id = ANY($1::text[]) AND active = true
     ORDER BY device_id`,
    [SYNTHETIC_SEISMIC_IDS],
  )
  return rows.map(syntheticSeismicDeviceDto)
}

function liveSeismicDeviceDto(status, rawDevice) {
  const deviceId = String(rawDevice?.deviceId || status?.primaryDeviceId || 5200369)
  const telemetry = status?.telemetry?.[deviceId] || {}
  const name = resolveSeismicDeviceName(
    deviceId,
    rawDevice?.name || `地震动监测站-${deviceId.slice(-2)}`,
  )
  return {
    ...(rawDevice || {}),
    deviceId,
    name,
    displayName: name,
    lng: rawDevice?.lng ?? telemetry.longitude,
    lat: rawDevice?.lat ?? telemetry.latitude,
    height: rawDevice?.height ?? telemetry.height,
    directions: rawDevice?.directions || ['X', 'Y', 'Z'],
    synthetic: false,
    source: 'live',
  }
}

async function buildSyntheticSeismicResponse(device) {
  const table = syntheticSeismicTable(device.deviceId)
  if (!table) throw new Error(`未配置模拟地震设备历史表: ${device.deviceId}`)
  const latestResult = await pool.query(
    `SELECT recorded_at, battery_v, tilt_deg, latitude, longitude, height_m,
            signal_intensity_dbm, sinr_db, gps_intensity, memory_value,
            charging_status, charging_value
     FROM ${table}
     WHERE record_type = 'telemetry'
     ORDER BY recorded_at DESC
     LIMIT 1`,
  )
  const latest = latestResult.rows[0] || {}
  const telemetry = {
    battery: latest.battery_v ?? null,
    tilt: latest.tilt_deg ?? null,
    latitude: latest.latitude ?? device.lat,
    longitude: latest.longitude ?? device.lng,
    height: latest.height_m ?? device.height,
    signalIntensity: latest.signal_intensity_dbm ?? null,
    sinr: latest.sinr_db ?? null,
    gpsIntensity: latest.gps_intensity ?? null,
    memory: latest.memory_value ?? null,
    chargingStatus: latest.charging_status ?? null,
    chargingValue: latest.charging_value ?? null,
  }
  const waveformResult = await pool.query(
    `SELECT DISTINCT ON (direction)
            id, direction, file_name, start_time, end_time, sample_rate_hz, point_count
     FROM ${table}
     WHERE record_type = 'waveform' AND direction IN ('X', 'Y', 'Z')
     ORDER BY direction, start_time DESC`,
  )
  const files = waveformResult.rows.map(row => {
    const startMs = new Date(row.start_time).getTime()
    const fileTimeUtc =
      (String(row.file_name || '').match(/^wave_[XYZ]_(\d{8}_\d{6})/i) || [])[1] || null
    return {
      id: Number(row.id),
      name: row.file_name,
      direction: row.direction,
      points: Number(row.point_count) || 0,
      mtime: Number.isFinite(startMs) ? startMs : 0,
      startTime: Number.isFinite(startMs) ? startMs : null,
      fileTimeUtc,
      sizeBytes: null,
    }
  })
  const preferredFiles = Object.fromEntries(files.map(file => [file.direction, file.name]))
  return {
    ok: true,
    synthetic: true,
    source: 'synthetic_history',
    device,
    status: {
      generatedAt: latest.recorded_at || null,
      sampleRate: 250,
      primaryDeviceId: device.deviceId,
      connected: false,
      synthetic: true,
      telemetry: { [device.deviceId]: telemetry },
    },
    preferredFiles,
    files,
  }
}

function toIsoDate(value) {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function formatBeijingMinute(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Date(date.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 16).replace('T', ' ')
}

function normalizeWaveformValues(value) {
  if (Array.isArray(value)) return value.map(Number).filter(Number.isFinite)
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : []
    } catch (error) {
      return []
    }
  }
  return []
}

async function buildDeadWeatherResponse(device) {
  const latestResult = await pool.query(
    `SELECT obs_time, temperature_c, humidity_pct, pressure_hpa, light_lux, wind_speed_ms,
            wind_direction_deg, precipitation_mm, rain_total_mm, source
     FROM ${DEAD_TABLES.weather}
     WHERE station_id = 'CHGS01'
     ORDER BY obs_time DESC
     LIMIT 1`,
  )
  const historyResult = await pool.query(
    `SELECT obs_time, temperature_c, humidity_pct, pressure_hpa, light_lux, wind_speed_ms,
            wind_direction_deg, precipitation_mm, rain_total_mm
     FROM ${DEAD_TABLES.weather}
     WHERE station_id = 'CHGS01'
     ORDER BY obs_time DESC
     LIMIT 288`,
  )
  const latestRow = latestResult.rows[0] || null
  const historyRows = historyResult.rows.reverse()
  const deviceName = device?.name || 'CHGS01'
  const longitude = device?.longitude ?? null
  const latitude = device?.latitude ?? null
  const height = device?.height_m ?? null
  const deviceEui = device?.metadata?.deviceEui || null
  const station = {
    ID: 'CHGS01',
    NAME: deviceName,
    COUNTYNAME: '',
    LON: longitude,
    LAT: latitude,
    height,
    deviceEui,
    deviceName,
  }
  const latest = latestRow ? {
    deviceName,
    deviceEui,
    channelIndex: device?.metadata?.channelIndex || null,
    latitude,
    longitude,
    height,
    observedAt: toIsoDate(latestRow.obs_time),
    metrics: {
      temperature_c: latestRow.temperature_c,
      humidity_pct: latestRow.humidity_pct,
      light_lux: latestRow.light_lux,
      pressure_hpa: latestRow.pressure_hpa,
      wind_direction_deg: latestRow.wind_direction_deg,
      wind_speed_ms: latestRow.wind_speed_ms,
      rain_hourly_mm: latestRow.precipitation_mm,
      rain_total_mm: latestRow.rain_total_mm,
    },
    metricUnits: {
      temperature_c: '℃',
      humidity_pct: '%',
      light_lux: 'Lux',
      pressure_hpa: 'hPa',
      wind_direction_deg: '°',
      wind_speed_ms: 'm/s',
      rain_hourly_mm: 'mm/h',
      rain_total_mm: 'mm',
    },
  } : null
  const realtime = latestRow ? {
    station_id: 'CHGS01',
    obs_time_display: formatBeijingMinute(latestRow.obs_time),
    temperature_c: latestRow.temperature_c,
    precipitation_mm: latestRow.precipitation_mm,
    wind_speed_ms: latestRow.wind_speed_ms,
    wind_direction_deg: latestRow.wind_direction_deg,
    humidity_pct: latestRow.humidity_pct,
    weather_code: null,
    source: latestRow.source || 'dead',
    collected_at: toIsoDate(latestRow.obs_time),
  } : null
  return {
    ok: true,
    dead: true,
    source: 'dead',
    station,
    realtime,
    latest,
    history: historyRows.map(row => ({
      time: toIsoDate(row.obs_time),
      temperature_c: row.temperature_c,
      humidity_pct: row.humidity_pct,
      pressure_hpa: row.pressure_hpa,
      light_lux: row.light_lux,
      wind_speed_ms: row.wind_speed_ms,
      wind_direction_deg: row.wind_direction_deg,
      precipitation_mm: row.precipitation_mm,
      rain_total_mm: row.rain_total_mm,
    })),
  }
}

function deadSeismicDeviceDto(device) {
  const deviceId = String(device?.device_id || '5200369')
  const name = resolveSeismicDeviceName(deviceId, device?.name || '地震动监测站-69')
  return {
    deviceId,
    name,
    displayName: name,
    lng: device?.longitude == null ? null : Number(device.longitude),
    lat: device?.latitude == null ? null : Number(device.latitude),
    height: device?.height_m == null ? null : Number(device.height_m),
    directions: ['X', 'Y', 'Z'],
    synthetic: false,
    source: 'dead',
  }
}

async function buildDeadSeismic5200369Response(deviceRow) {
  const device = deadSeismicDeviceDto(deviceRow)
  const telemetryResult = await pool.query(
    `SELECT recorded_at, battery_v, tilt_deg, signal_intensity_dbm, sinr_db,
            gps_intensity, memory_value, charging_status, charging_value
     FROM ${DEAD_TABLES.seismicTelemetry}
     WHERE device_id = $1
     ORDER BY recorded_at DESC
     LIMIT 50`,
    [device.deviceId],
  )
  const telemetryRows = telemetryResult.rows
  const telemetryRow = telemetryRows[0] || {}
  const latestValue = key => telemetryRows.find(row => row[key] !== null && row[key] !== undefined)?.[key] ?? null
  const waveformResult = await pool.query(
    `SELECT id, direction, file_name, start_time, end_time, sample_rate_hz, point_count,
            file_size_bytes, data_origin
     FROM ${DEAD_TABLES.seismicWaveforms}
     WHERE device_id = $1
     ORDER BY start_time DESC
     LIMIT 120`,
    [device.deviceId],
  )
  const files = waveformResult.rows.map(row => {
    const startMs = new Date(row.start_time).getTime()
    const match = String(row.file_name || '').match(/(\d{8})_(\d{6})/)
    return {
      id: Number(row.id),
      name: row.file_name,
      direction: row.direction,
      points: Number(row.point_count) || 0,
      mtime: Number.isFinite(startMs) ? startMs : 0,
      startTime: Number.isFinite(startMs) ? startMs : null,
      fileTimeUtc: match ? `${match[1]}_${match[2]}` : null,
      sizeBytes: row.file_size_bytes == null ? null : Number(row.file_size_bytes),
    }
  })
  const preferredFiles = {}
  for (const row of waveformResult.rows) {
    if (!preferredFiles[row.direction]) preferredFiles[row.direction] = row.file_name
  }
  const telemetry = {
    battery: latestValue('battery_v'),
    tilt: latestValue('tilt_deg'),
    latitude: device.lat,
    longitude: device.lng,
    height: device.height,
    signalIntensity: latestValue('signal_intensity_dbm'),
    sinr: latestValue('sinr_db'),
    gpsIntensity: latestValue('gps_intensity'),
    memory: latestValue('memory_value'),
    chargingStatus: latestValue('charging_status'),
    chargingValue: latestValue('charging_value'),
  }
  return {
    ok: true,
    dead: true,
    source: 'dead',
    device,
    status: {
      generatedAt: toIsoDate(telemetryRow.recorded_at),
      sampleRate: 250,
      primaryDeviceId: device.deviceId,
      connected: false,
      synthetic: false,
      source: 'dead',
      telemetry: { [device.deviceId]: telemetry },
    },
    preferredFiles,
    files,
  }
}

function mapDeadGnssRow(row, meta) {
  const timestamp = new Date(row.record_time)
  return {
    station_id: row.station_id,
    station_name: meta.name,
    time_gpst: null,
    timestamp_utc: Number.isNaN(timestamp.getTime()) ? null : timestamp.toISOString(),
    timestamp_utc_ms: timestamp.getTime(),
    q: row.q,
    q_label: row.q_label,
    ns: row.ns,
    ratio: row.ratio,
    age: row.age,
    x: row.x,
    y: row.y,
    z: row.z,
    lat: row.latitude ?? meta.lat,
    lon: row.longitude ?? meta.lng,
    height: row.height_m ?? meta.height,
    de_mm: row.de_mm,
    dn_mm: row.dn_mm,
    du_mm: row.du_mm,
    horizontal_displacement_mm: row.horizontal_displacement_mm,
    displacement: row.horizontal_displacement_mm,
    sigma_2d_mm: row.sigma_2d_mm,
    sigma_u_mm: row.sigma_u_mm,
  }
}

async function buildDeadGnssStationPayload(stationId, deviceRow) {
  const table = getDeadGnssTable(stationId)
  if (!table) return null
  const meta = {
    id: stationId,
    name: deviceRow?.name || stationId,
    lng: deviceRow?.longitude ?? null,
    lat: deviceRow?.latitude ?? null,
    height: deviceRow?.height_m ?? null,
    ref_baseline: deviceRow?.metadata?.ref_baseline || null,
  }
  const result = await pool.query(
    `SELECT station_id, record_time, x, y, z, latitude, longitude, height_m,
            de_mm, dn_mm, du_mm, horizontal_displacement_mm, q, q_label, ns,
            ratio, age, sigma_2d_mm, sigma_u_mm
     FROM ${table}
     WHERE station_id = $1
     ORDER BY record_time DESC
     LIMIT 60`,
    [stationId],
  )
  const historyRows = result.rows.reverse()
  const latestRow = historyRows[historyRows.length - 1] || null
  return {
    meta,
    latest: latestRow ? mapDeadGnssRow(latestRow, meta) : null,
    history: historyRows.map(row => mapDeadGnssRow(row, meta)),
    maxTime: latestRow ? new Date(latestRow.record_time) : null,
  }
}

function parsePredictionStdout(stdout) {
  const probMatch = /Sigmoid possibility:\s*([0-9.eE+-]+)/.exec(stdout)
  const classMatch = /pred_class:\s*(\d+)/.exec(stdout)
  const probability = probMatch ? Number(probMatch[1]) : null
  const detected = classMatch ? classMatch[1] === '1' : null
  return {
    probability: Number.isFinite(probability) ? probability : null,
    detected,
  }
}

async function runStoredWavePrediction(record, options = {}) {
  if (!record) return { status: 404, body: { ok: false, error: '波形记录不存在' } }
  const direction = String(record.direction || '').toUpperCase()
  if (direction !== 'Z') {
    return { status: 400, body: { ok: false, error: '深度学习识别仅支持 Z 通道波形' } }
  }
  const values = normalizeWaveformValues(record.waveform_mv)
  if (!values.length) return { status: 404, body: { ok: false, error: '波形数据为空' } }

  const sampleRate = Number(record.sample_rate_hz) || 250
  const totalPoints = Number(record.point_count) || values.length
  const startMs = new Date(record.start_time).getTime()
  const tempFile = path.join(
    os.tmpdir(),
    `monitoring-feed-${record.device_id || '5200369'}-${record.id || 'file'}-${process.pid}-${Date.now()}.csv`,
  )
  const lines = ['Timestamp,Direction,Voltage_mV']
  values.forEach((value, index) => {
    const timestamp = Number.isFinite(startMs)
      ? startMs + Math.round((index * 1000) / sampleRate)
      : index
    lines.push(`${timestamp},${direction},${value}`)
  })
  fs.writeFileSync(tempFile, lines.join('\n'), 'utf8')

  try {
    const { scriptDir, python, timeoutMs } = getPredictSettings()
    const scriptPath = path.join(scriptDir, 'transformer1d.py')
    if (!fs.existsSync(scriptPath)) {
      return {
        status: 500,
        body: { ok: false, error: '未找到深度学习识别脚本 transformer1d.py', script: scriptPath },
      }
    }
    const started = Date.now()
    const processResult = await new Promise(resolve => {
      const child = spawn(python, [scriptPath, tempFile], {
        cwd: scriptDir,
        windowsHide: true,
      })
      let stdout = ''
      let stderr = ''
      let finished = false
      const finish = payload => {
        if (finished) return
        finished = true
        clearTimeout(timer)
        resolve(payload)
      }
      const timer = setTimeout(() => {
        try {
          child.kill()
        } catch (error) {}
        finish({ timedOut: true, stdout, stderr, elapsedMs: Date.now() - started })
      }, timeoutMs)
      child.stdout.on('data', chunk => {
        stdout += chunk.toString('utf8')
      })
      child.stderr.on('data', chunk => {
        stderr += chunk.toString('utf8')
      })
      child.on('error', error => {
        finish({ spawnError: error, stdout, stderr, elapsedMs: Date.now() - started })
      })
      child.on('close', code => {
        finish({ code, stdout, stderr, elapsedMs: Date.now() - started })
      })
    })

    if (processResult.timedOut) {
      return { status: 504, body: { ok: false, error: '深度学习识别超时', timeoutMs } }
    }
    if (processResult.spawnError) {
      return {
        status: 500,
        body: {
          ok: false,
          error: '无法启动 Python 识别进程',
          details: processResult.spawnError.message,
          python,
        },
      }
    }
    const { probability, detected } = parsePredictionStdout(processResult.stdout)
    const ok = processResult.code === 0 && probability !== null && detected !== null
    return {
      status: ok ? 200 : 500,
      body: {
        ok,
        synthetic: Boolean(options.synthetic),
        ...(options.dead ? { dead: true } : {}),
        source: options.source || (options.synthetic ? 'synthetic_history' : 'dead'),
        file: record.file_name,
        fileId: record.id == null ? null : Number(record.id),
        direction,
        sampleRate,
        totalPoints,
        enoughPoints: totalPoints >= 30000,
        probability,
        detected,
        label:
          detected === null
            ? '未知'
            : detected
              ? '检测到泥石流风险'
              : '未检测到泥石流',
        exitCode: processResult.code,
        elapsedMs: processResult.elapsedMs,
        stdoutTail: String(processResult.stdout || '').split(/\r?\n/).filter(Boolean).slice(-6),
        stderrTail: String(processResult.stderr || '').split(/\r?\n/).filter(Boolean).slice(-4),
      },
    }
  } finally {
    try {
      fs.unlinkSync(tempFile)
    } catch (error) {}
  }
}

async function runSyntheticSeismicPrediction(deviceId, fileId) {
  const table = syntheticSeismicTable(deviceId)
  if (!table) return { status: 400, body: { ok: false, error: '模拟地震设备不存在' } }
  const { rows } = await pool.query(
    `SELECT id, device_id, direction, file_name, start_time, sample_rate_hz, point_count, waveform_mv
     FROM ${table}
     WHERE id = $1 AND device_id = $2 AND record_type = 'waveform'`,
    [fileId, deviceId],
  )
  return runStoredWavePrediction(rows[0], { synthetic: true, source: 'synthetic_history' })
}

async function runDeadSeismicPrediction(record) {
  return runStoredWavePrediction(record, { dead: true, source: 'dead' })
}

router.use('/monitoring-feed', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

function readJson(relativePath) {
  const fullPath = path.join(getFeedDir(), relativePath)
  if (!fs.existsSync(fullPath)) return null
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'))
}

function decimate(points, maxPoints) {
  if (!Array.isArray(points) || !Number.isFinite(maxPoints) || maxPoints <= 0 || points.length <= maxPoints) {
    return points
  }
  const step = points.length / maxPoints
  const out = []
  for (let i = 0; i < maxPoints; i++) {
    out.push(points[Math.min(points.length - 1, Math.floor(i * step))])
  }
  return out
}

function parseWaveCsv(filePath, maxPoints) {
  const text = fs.readFileSync(filePath, 'utf8')
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== '')
  if (!lines.length) return { header: [], points: [], totalPoints: 0 }

  const header = lines.shift().split(',').map(item => item.trim())
  const timeIndex = header.findIndex(item => /timestamp/i.test(item))
  let voltageIndex = header.findIndex(item => /voltage/i.test(item))
  if (voltageIndex < 0) voltageIndex = header.length - 1
  const directionIndex = header.findIndex(item => /direction/i.test(item))
  const points = []
  let direction = null

  lines.forEach((line, index) => {
    const cols = line.split(',')
    const voltage = Number(cols[voltageIndex])
    if (!Number.isFinite(voltage)) return
    let timestamp = null
    if (timeIndex >= 0) {
      const raw = Number(cols[timeIndex])
      if (Number.isFinite(raw)) timestamp = raw
    }
    if (timestamp === null) timestamp = Math.round((index * 1000) / 250)
    if (directionIndex >= 0 && cols[directionIndex]) {
      direction = String(cols[directionIndex]).trim().toUpperCase()
    }
    points.push({ t: timestamp, v: voltage })
  })

  const sampled = decimate(points, maxPoints)
  return {
    header,
    direction,
    points: sampled,
    totalPoints: points.length,
    startTime: points.length ? points[0].t : null,
    endTime: points.length ? points[points.length - 1].t : null,
  }
}

function buildStoredWaveformResponse(record, maxPointsValue) {
  const values = normalizeWaveformValues(record?.waveform_mv)
  if (!values.length) return null
  const sampleRate = Number(record.sample_rate_hz) || 250
  const startMs = new Date(record.start_time).getTime()
  const endMs = new Date(record.end_time).getTime()
  const maxPoints = Math.max(100, Math.min(Number(maxPointsValue) || 4000, 30000))
  const points = values.map((value, index) => ({
    t: startMs + Math.round((index * 1000) / sampleRate),
    v: value,
  }))
  const sampled = decimate(points, maxPoints)
  return {
    ok: true,
    fileId: record.id == null ? null : Number(record.id),
    file: record.file_name,
    direction: record.direction,
    sampleRate,
    totalPoints: Number(record.point_count) || values.length,
    count: sampled.length,
    decimated: sampled.length !== values.length,
    startTime: startMs,
    endTime: Number.isFinite(endMs) ? endMs : points.length ? points[points.length - 1].t : startMs,
    header: ['Timestamp', 'Direction', 'Voltage_mV'],
    time: sampled.map(point => point.t),
    value: sampled.map(point => point.v),
  }
}

function choosePreferredFiles(files, preferredFiles) {
  const result = {}
  for (const channel of CHANNELS) {
    const preferred = preferredFiles?.[channel]
    if (preferred && files.some(file => file.name === preferred)) {
      result[channel] = preferred
      continue
    }
    const candidates = files
      .filter(file => file.direction === channel)
      .sort((a, b) => {
        const pointsDiff = Number(b.points || 0) - Number(a.points || 0)
        if (pointsDiff !== 0) return pointsDiff
        return Number(b.mtime || 0) - Number(a.mtime || 0)
      })
    if (candidates.length) result[channel] = candidates[0].name
  }
  return result
}

function okOrMissing(res, data, missingMessage) {
  if (!data) {
    return res.status(200).json({ ok: false, error: missingMessage })
  }
  return null
}

router.get('/monitoring-feed/status', (req, res) => {
  const feedDir = getFeedDir()
  const weather = fs.existsSync(path.join(feedDir, 'weather', 'weather_latest_full.json'))
  const seismic = fs.existsSync(path.join(feedDir, 'seismic', 'seismic_status.json'))
  const gnss = fs.existsSync(path.join(feedDir, 'gnss', 'gnss_history.json'))
  res.json({
    ok: weather || seismic || gnss,
    feedDir,
    modules: { weather, seismic, gnss },
  })
})

router.get('/monitoring-feed/weather', async (req, res) => {
  try {
    if (await isDeadDevice('weather', 'CHGS01')) {
      const device = await loadMonitoringFeedDevice('weather', 'CHGS01')
      return res.json(await buildDeadWeatherResponse(device))
    }

    const station = readJson('weather/weather_station.json')
    const realtimeEnvelope = readJson('weather/weather_realtime.json')
    const latest = readJson('weather/weather_latest_full.json')
    const ingest = readJson('weather/weather_ingest.json')
    const missing = okOrMissing(
      res,
      station || latest || realtimeEnvelope || ingest,
      '尚未找到 CHGS01 气象采集数据，请先运行 monitoring_feed 采集脚本',
    )
    if (missing) return missing

    const observations = Array.isArray(ingest?.observations) ? ingest.observations : []
    const history = observations.map(obs => {
      const measurements = obs?.raw?.measurements || {}
      return {
        time: obs.obs_time,
        temperature_c: obs.temperature_c,
        humidity_pct: obs.humidity_pct,
        pressure_hpa: measurements['4101']?.value ?? null,
        light_lux: measurements['4099']?.value ?? null,
        wind_speed_ms: obs.wind_speed_ms,
        wind_direction_deg: obs.wind_direction_deg,
        precipitation_mm: obs.precipitation_mm,
        rain_total_mm: measurements['4213']?.value ?? null,
      }
    })

    const stationMeta = station || {
      ID: latest?.deviceName || realtimeEnvelope?.observation?.station_id || 'CHGS01',
      NAME: latest?.deviceName || 'CHGS01',
      LON: latest?.longitude,
      LAT: latest?.latitude,
      deviceEui: latest?.deviceEui,
    }

    res.json({
      ok: true,
      station: stationMeta,
      realtime: realtimeEnvelope?.observation || null,
      latest,
      history,
    })
  } catch (error) {
    console.error('[monitoring-feed] weather 读取失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

router.get('/monitoring-feed/seismic', async (req, res) => {
  try {
    const requestedId = String(req.query.deviceId || '').trim()
    const syntheticDevices = await loadSyntheticSeismicDevices()
    if (requestedId && isSyntheticSeismicId(requestedId)) {
      const device = syntheticDevices.find(item => String(item.deviceId) === requestedId)
      if (!device) return res.status(404).json({ ok: false, error: `未找到地震设备 ${requestedId}` })
      return res.json(await buildSyntheticSeismicResponse(device))
    }

    if (!requestedId || requestedId === '5200369') {
      if (await isDeadDevice('seismic', '5200369')) {
        const deviceRow = await loadMonitoringFeedDevice('seismic', '5200369')
        const deadResponse = await buildDeadSeismic5200369Response(deviceRow)
        if (requestedId === '5200369') return res.json(deadResponse)
        return res.json({
          ok: true,
          dead: true,
          source: 'dead',
          device: deadResponse.device,
          devices: [deadResponse.device, ...syntheticDevices],
          status: deadResponse.status,
          preferredFiles: deadResponse.preferredFiles,
          files: deadResponse.files,
        })
      }
    }

    const status = readJson('seismic/seismic_status.json')
    const rawDevice = readJson('seismic/dzd-device.json')
    const manifest = readJson('seismic/dzd_files_manifest.json')
    const missing = okOrMissing(
      res,
      status || rawDevice || manifest || syntheticDevices.length,
      '尚未找到地震动设备 5200369 采集数据，请先运行 monitoring_feed 采集脚本',
    )
    if (missing) return missing

    const files = Array.isArray(manifest?.data) ? manifest.data : []
    const preferredFiles = choosePreferredFiles(files, status?.preferredFiles)
    const liveDevice = status || rawDevice ? liveSeismicDeviceDto(status, rawDevice) : null
    const devices = liveDevice ? [liveDevice, ...syntheticDevices] : syntheticDevices
    const legacyDevice = liveDevice || devices.find(item => String(item.deviceId) === '5200369') || null
    res.json({
      ok: true,
      device: legacyDevice,
      devices,
      status: status || null,
      preferredFiles,
      files,
    })
  } catch (error) {
    console.error('[monitoring-feed] seismic 读取失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

router.get('/monitoring-feed/seismic/wave', async (req, res) => {
  try {
    const deviceId = String(req.query.deviceId || '').trim()
    if (isSyntheticSeismicId(deviceId)) {
      const table = syntheticSeismicTable(deviceId)
      const fileId = Number(req.query.fileId)
      if (!Number.isInteger(fileId) || fileId <= 0) {
        return res.status(400).json({ ok: false, error: 'fileId 参数不合法' })
      }
      const { rows } = await pool.query(
        `SELECT id, device_id, direction, file_name, start_time, end_time,
                sample_rate_hz, point_count, waveform_mv
         FROM ${table}
         WHERE id = $1 AND device_id = $2 AND record_type = 'waveform'`,
        [fileId, deviceId],
      )
      const payload = buildStoredWaveformResponse(rows[0], req.query.max)
      if (!payload) return res.status(404).json({ ok: false, error: '波形记录不存在' })
      return res.json(payload)
    }

    let requested = String(req.query.file || '').trim()
    const dead5200369 = await isDeadDevice('seismic', '5200369')
    if (dead5200369 && (!deviceId || deviceId === '5200369')) {
      const fileId = Number(req.query.fileId)
      let record = null
      if (Number.isInteger(fileId) && fileId > 0) {
        const result = await pool.query(
          `SELECT id, device_id, direction, file_name, start_time, end_time,
                  sample_rate_hz, point_count, waveform_mv
           FROM ${DEAD_TABLES.seismicWaveforms}
           WHERE id = $1 AND device_id = $2
           LIMIT 1`,
          [fileId, '5200369'],
        )
        record = result.rows[0] || null
        if (!record) return res.status(404).json({ ok: false, error: '死数据波形记录不存在' })
      } else if (requested && path.basename(requested) === requested) {
        const result = await pool.query(
          `SELECT id, device_id, direction, file_name, start_time, end_time,
                  sample_rate_hz, point_count, waveform_mv
           FROM ${DEAD_TABLES.seismicWaveforms}
           WHERE device_id = $1 AND file_name = $2
           LIMIT 1`,
          ['5200369', requested],
        )
        record = result.rows[0] || null
      }

      if (record) {
        const payload = buildStoredWaveformResponse(record, req.query.max)
        if (payload) return res.json(payload)
        requested = String(record.file_name || requested || '').trim()
        if (!WAVE_FILE_PATTERN.test(requested)) {
          return res.status(404).json({ ok: false, error: '死数据波形内容不可用' })
        }
      } else if (requested && !WAVE_FILE_PATTERN.test(requested)) {
        return res.status(404).json({ ok: false, error: '死数据波形记录不存在' })
      }
    }

    if (!requested || path.basename(requested) !== requested || !WAVE_FILE_PATTERN.test(requested)) {
      return res.status(400).json({ ok: false, error: 'file 参数不合法' })
    }
    const waveDir = path.join(getFeedDir(), 'seismic', 'dzd')
    const fullPath = path.join(waveDir, requested)
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ ok: false, error: `波形文件不存在: ${requested}` })
    }
    const maxPoints = Math.max(100, Math.min(Number(req.query.max) || 4000, 30000))
    const parsed = parseWaveCsv(fullPath, maxPoints)
    const status = dead5200369 ? null : readJson('seismic/seismic_status.json')
    const direction = parsed.direction || (WAVE_FILE_PATTERN.exec(requested) || [])[1] || null
    res.json({
      ok: true,
      file: requested,
      direction,
      sampleRate: Number(status?.sampleRate) || 250,
      totalPoints: parsed.totalPoints,
      count: parsed.points.length,
      decimated: parsed.points.length !== parsed.totalPoints,
      startTime: parsed.startTime,
      endTime: parsed.endTime,
      header: parsed.header,
      time: parsed.points.map(point => point.t),
      value: parsed.points.map(point => point.v),
    })
  } catch (error) {
    console.error('[monitoring-feed] seismic/wave 读取失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

router.post('/monitoring-feed/seismic/predict', async (req, res) => {
  try {
    const deviceId = String(req.body?.deviceId || req.query.deviceId || '').trim()
    if (isSyntheticSeismicId(deviceId)) {
      const fileId = Number(req.body?.fileId || req.query.fileId)
      if (!Number.isInteger(fileId) || fileId <= 0) {
        return res.status(400).json({ ok: false, error: 'fileId 参数不合法' })
      }
      try {
        const result = await runSyntheticSeismicPrediction(deviceId, fileId)
        return res.status(result.status).json(result.body)
      } catch (error) {
        console.error('[monitoring-feed] synthetic seismic/predict 失败:', error)
        return res.status(500).json({ ok: false, error: error.message })
      }
    }
    const requested = String(req.body?.file || req.query.file || '').trim()
    if (await isDeadDevice('seismic', '5200369') && (!deviceId || deviceId === '5200369')) {
      if (requested) {
        const result = await pool.query(
          `SELECT id, device_id, direction, file_name, start_time, sample_rate_hz,
                  point_count, waveform_mv
           FROM ${DEAD_TABLES.seismicWaveforms}
           WHERE device_id = $1 AND file_name = $2
           LIMIT 1`,
          ['5200369', requested],
        )
        const record = result.rows[0] || null
        if (record && normalizeWaveformValues(record.waveform_mv).length) {
          try {
            const prediction = await runDeadSeismicPrediction(record)
            return res.status(prediction.status).json(prediction.body)
          } catch (error) {
            console.error('[monitoring-feed] dead seismic/predict 失败:', error)
            return res.status(500).json({ ok: false, error: error.message })
          }
        }
        if (!record && !WAVE_FILE_PATTERN.test(requested)) {
          return res.status(404).json({ ok: false, error: '死数据波形记录不存在' })
        }
        if (record && !WAVE_FILE_PATTERN.test(requested)) {
          return res.status(404).json({ ok: false, error: '死数据波形内容不可用' })
        }
      }
    }

    if (!requested || path.basename(requested) !== requested || !WAVE_FILE_PATTERN.test(requested)) {
      return res.status(400).json({ ok: false, error: 'file 参数不合法' })
    }
    const waveDir = path.join(getFeedDir(), 'seismic', 'dzd')
    const fullPath = path.join(waveDir, requested)
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ ok: false, error: `波形文件不存在: ${requested}` })
    }

    const { scriptDir, python, timeoutMs } = getPredictSettings()
    const scriptPath = path.join(scriptDir, 'transformer1d.py')
    if (!fs.existsSync(scriptPath)) {
      return res.status(500).json({
        ok: false,
        error: '未找到深度学习识别脚本 transformer1d.py',
        script: scriptPath,
      })
    }

    const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/).filter(line => line.trim())
    const totalPoints = Math.max(0, lines.length - 1)
    const started = Date.now()
    const child = spawn(python, [scriptPath, fullPath], {
      cwd: scriptDir,
      windowsHide: true,
    })
    let stdout = ''
    let stderr = ''
    let finished = false

    const timer = setTimeout(() => {
      if (finished) return
      finished = true
      try {
        child.kill()
      } catch (error) {}
      res.status(504).json({ ok: false, error: '深度学习识别超时', timeoutMs })
    }, timeoutMs)

    child.stdout.on('data', chunk => {
      stdout += chunk.toString('utf8')
    })
    child.stderr.on('data', chunk => {
      stderr += chunk.toString('utf8')
    })
    child.on('error', error => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      res.status(500).json({
        ok: false,
        error: '无法启动 Python 识别进程',
        details: error.message,
        python,
      })
    })
    child.on('close', code => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      const probMatch = /Sigmoid possibility:\s*([0-9.eE+-]+)/.exec(stdout)
      const classMatch = /pred_class:\s*(\d+)/.exec(stdout)
      const probability = probMatch ? Number(probMatch[1]) : null
      const detected = classMatch ? classMatch[1] === '1' : null
      const ok = code === 0 && probability !== null && Number.isFinite(probability) && detected !== null
      const status = readJson('seismic/seismic_status.json')
      res.status(ok ? 200 : 500).json({
        ok,
        file: requested,
        direction: (WAVE_FILE_PATTERN.exec(requested) || [])[1] || null,
        sampleRate: Number(status?.sampleRate) || 250,
        totalPoints,
        enoughPoints: totalPoints >= 30000,
        probability,
        detected,
        label:
          detected === null
            ? '未知'
            : detected
              ? '检测到泥石流风险'
              : '未检测到泥石流',
        exitCode: code,
        elapsedMs: Date.now() - started,
        stdoutTail: stdout.split(/\r?\n/).filter(Boolean).slice(-6),
        stderrTail: stderr ? stderr.split(/\r?\n/).filter(Boolean).slice(-4) : [],
      })
    })
  } catch (error) {
    console.error('[monitoring-feed] seismic/predict 失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})
router.get('/monitoring-feed/gnss', async (req, res) => {
  try {
    const stationsDoc = readJson('gnss/stations.json')
    const latestDoc = readJson('gnss/latest.json')
    const historyDoc = readJson('gnss/gnss_history.json')

    const deviceResult = await pool.query(
      `SELECT device_id, name, longitude, latitude, height_m, metadata
       FROM monitoring_feed_devices
       WHERE device_type = 'gnss' AND device_id = ANY($1::text[])`,
      [GNSS_STATION_IDS],
    )
    const deviceMap = new Map(deviceResult.rows.map(row => [String(row.device_id), row]))
    const stationIds = new Set([
      ...GNSS_STATION_IDS,
      ...Object.keys(stationsDoc?.stations || {}),
      ...Object.keys(latestDoc?.stations || {}),
      ...Object.keys(historyDoc?.stations || {}),
    ])
    const stations = {}
    const latest = {}
    const history = {}
    const stationErrors = {}
    let anyData = false
    let deadLatestTime = null

    for (const stationId of stationIds) {
      const deadTable = getDeadGnssTable(stationId)
      const sourceMode = deadTable ? await getDeviceSourceMode('gnss', stationId) : 'live'
      if (sourceMode === 'dead' && deadTable) {
        const payload = await buildDeadGnssStationPayload(stationId, deviceMap.get(stationId))
        if (payload) {
          stations[stationId] = payload.meta
          if (payload.latest) {
            latest[stationId] = payload.latest
            anyData = true
            if (payload.maxTime && (!deadLatestTime || payload.maxTime > deadLatestTime)) {
              deadLatestTime = payload.maxTime
            }
          }
          if (payload.history.length) history[stationId] = payload.history
        }
        continue
      }

      if (stationsDoc?.stations?.[stationId]) stations[stationId] = stationsDoc.stations[stationId]
      if (latestDoc?.stations?.[stationId]) latest[stationId] = latestDoc.stations[stationId]
      if (historyDoc?.stations?.[stationId]) history[stationId] = historyDoc.stations[stationId]
      if (historyDoc?.stationErrors?.[stationId]) {
        stationErrors[stationId] = historyDoc.stationErrors[stationId]
      }
      if (stations[stationId] || latest[stationId] || history[stationId]) anyData = true
    }

    if (!anyData) {
      return okOrMissing(
        res,
        null,
        '尚未找到 GNSS 采集数据，请先运行 monitoring_feed 采集脚本',
      )
    }

    const liveGeneratedAt = historyDoc?.generatedAt || latestDoc?.generatedAt || null
    const liveGeneratedMs = liveGeneratedAt ? new Date(liveGeneratedAt).getTime() : NaN
    const generatedAt = deadLatestTime && (!Number.isFinite(liveGeneratedMs) || deadLatestTime.getTime() > liveGeneratedMs)
      ? deadLatestTime.toISOString()
      : liveGeneratedAt

    res.json({
      ok: true,
      generatedAt,
      stations,
      latest,
      history,
      stationErrors,
    })
  } catch (error) {
    console.error('[monitoring-feed] gnss 读取失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

export default router