import express from 'express'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'
import { pool } from '../db.js'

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
  const name = row.name || `地震 ${deviceId}`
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
  return {
    ...(rawDevice || {}),
    deviceId,
    name: rawDevice?.name || `地震动监测站-${deviceId.slice(-2)}`,
    displayName: `地震 ${deviceId}`,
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

async function runSyntheticSeismicPrediction(deviceId, fileId) {
  const table = syntheticSeismicTable(deviceId)
  if (!table) return { status: 400, body: { ok: false, error: '模拟地震设备不存在' } }
  const { rows } = await pool.query(
    `SELECT id, device_id, direction, file_name, start_time, sample_rate_hz, point_count, waveform_mv
     FROM ${table}
     WHERE id = $1 AND device_id = $2 AND record_type = 'waveform'`,
    [fileId, deviceId],
  )
  const record = rows[0]
  if (!record || !Array.isArray(record.waveform_mv) || !record.waveform_mv.length) {
    return { status: 404, body: { ok: false, error: '波形记录不存在' } }
  }
  const direction = String(record.direction || '').toUpperCase()
  if (direction !== 'Z') {
    return { status: 400, body: { ok: false, error: '深度学习识别仅支持 Z 通道波形' } }
  }
  const values = record.waveform_mv.map(Number).filter(Number.isFinite)
  if (!values.length) return { status: 404, body: { ok: false, error: '波形数据为空' } }

  const sampleRate = Number(record.sample_rate_hz) || 250
  const totalPoints = Number(record.point_count) || values.length
  const startMs = new Date(record.start_time).getTime()
  const tempFile = path.join(
    os.tmpdir(),
    `monitoring-feed-${deviceId}-${fileId}-${process.pid}-${Date.now()}.csv`,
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
        body: {
          ok: false,
          error: '未找到深度学习识别脚本 transformer1d.py',
          script: scriptPath,
        },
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
        synthetic: true,
        file: record.file_name,
        fileId: Number(record.id),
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

router.get('/monitoring-feed/weather', (req, res) => {
  try {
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
      const record = rows[0]
      if (!record || !Array.isArray(record.waveform_mv) || !record.waveform_mv.length) {
        return res.status(404).json({ ok: false, error: '波形记录不存在' })
      }
      const values = record.waveform_mv.map(Number).filter(Number.isFinite)
      const sampleRate = Number(record.sample_rate_hz) || 250
      const startMs = new Date(record.start_time).getTime()
      const endMs = new Date(record.end_time).getTime()
      const maxPoints = Math.max(100, Math.min(Number(req.query.max) || 4000, 30000))
      const points = values.map((value, index) => ({
        t: startMs + Math.round((index * 1000) / sampleRate),
        v: value,
      }))
      const sampled = decimate(points, maxPoints)
      return res.json({
        ok: true,
        fileId: record.id,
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
      })
    }

    const requested = String(req.query.file || '').trim()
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
    const status = readJson('seismic/seismic_status.json')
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
router.get('/monitoring-feed/gnss', (req, res) => {
  try {
    const stationsDoc = readJson('gnss/stations.json')
    const latestDoc = readJson('gnss/latest.json')
    const historyDoc = readJson('gnss/gnss_history.json')
    const missing = okOrMissing(
      res,
      stationsDoc || latestDoc || historyDoc,
      '尚未找到 GNSS 采集数据，请先运行 monitoring_feed 采集脚本',
    )
    if (missing) return missing

    res.json({
      ok: true,
      generatedAt: historyDoc?.generatedAt || latestDoc?.generatedAt || null,
      stations: stationsDoc?.stations || {},
      latest: latestDoc?.stations || {},
      history: historyDoc?.stations || {},
      stationErrors: historyDoc?.stationErrors || {},
    })
  } catch (error) {
    console.error('[monitoring-feed] gnss 读取失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

export default router