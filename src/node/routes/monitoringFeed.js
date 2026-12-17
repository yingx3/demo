import express from 'express'
import fs from 'fs'
import path from 'path'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'

/**
 * 新增监测设备数据只读路由。
 *
 * 仅读取 backend/hd-mao_0322/data/monitoring_feed 下的采集结果，
 * 不访问数据库，不修改原 /weather/*、/dzd/*、/device/* 或 dzd-devices.json。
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

router.get('/monitoring-feed/seismic', (req, res) => {
  try {
    const status = readJson('seismic/seismic_status.json')
    const device = readJson('seismic/dzd-device.json')
    const manifest = readJson('seismic/dzd_files_manifest.json')
    const missing = okOrMissing(
      res,
      status || device || manifest,
      '尚未找到地震动设备 5200369 采集数据，请先运行 monitoring_feed 采集脚本',
    )
    if (missing) return missing

    const files = Array.isArray(manifest?.data) ? manifest.data : []
    const preferredFiles = choosePreferredFiles(files, status?.preferredFiles)
    res.json({
      ok: true,
      device: device || {
        deviceId: status?.primaryDeviceId || 5200369,
        name: `地震动监测站-${String(status?.primaryDeviceId || 5200369).slice(-2)}`,
      },
      status,
      preferredFiles,
      files,
    })
  } catch (error) {
    console.error('[monitoring-feed] seismic 读取失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

router.get('/monitoring-feed/seismic/wave', (req, res) => {
  try {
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

router.post('/monitoring-feed/seismic/predict', (req, res) => {
  try {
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