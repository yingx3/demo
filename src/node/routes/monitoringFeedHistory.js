import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { pool } from '../db.js'

const router = express.Router()
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_FEED_DIR = path.resolve(
  __dirname,
  '../../../../backend/hd-mao_0322/data/monitoring_feed',
)
const getFeedDir = () => path.resolve(process.env.MONITORING_FEED_DIR || DEFAULT_FEED_DIR)
const WAVE_FILE_PATTERN = /^wave_([XYZ])(?:_(\d{8})_(\d{6})(?:_(\d+))?)?\.csv$/i
const BUCKET_SQL = {
  '1m': '1 minute',
  '5m': '5 minutes',
  '1h': '1 hour',
}
const SYNTHETIC_SEISMIC_TABLES = Object.freeze({
  '5200374': 'monitoring_feed_seismic_history_5200374',
  '5200375': 'monitoring_feed_seismic_history_5200375',
  '5200376': 'monitoring_feed_seismic_history_5200376',
})
const syntheticSeismicTable = value =>
  SYNTHETIC_SEISMIC_TABLES[String(value || '').trim()] || ''

router.use('/monitoring-feed/history', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

function parseDate(value, fallback) {
  if (!value) return fallback
  const date = new Date(String(value))
  return Number.isNaN(date.getTime()) ? fallback : date
}

function parseRange(req, defaultHours = 24) {
  const now = new Date()
  const to = parseDate(req.query.to, now)
  const from = parseDate(req.query.from, new Date(to.getTime() - defaultHours * 3600 * 1000))
  return from <= to ? { from, to } : { from: to, to: from }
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
  if (!lines.length) return { header: [], direction: null, points: [], totalPoints: 0 }
  const header = lines.shift().split(',').map(item => item.trim())
  const timeIndex = header.findIndex(item => /timestamp/i.test(item))
  let voltageIndex = header.findIndex(item => /voltage/i.test(item))
  if (voltageIndex < 0) voltageIndex = header.length - 1
  const directionIndex = header.findIndex(item => /direction/i.test(item))
  let direction = null
  const points = []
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
    if (directionIndex >= 0 && cols[directionIndex] && !direction) {
      direction = String(cols[directionIndex]).trim().toUpperCase()
    }
    points.push({ t: timestamp, v: voltage })
  })
  const sampled = decimate(points, maxPoints)
  return {
    header,
    direction,
    totalPoints: points.length,
    points: sampled,
    startTime: points.length ? points[0].t : null,
    endTime: points.length ? points[points.length - 1].t : null,
  }
}

router.get('/monitoring-feed/history/weather', async (req, res) => {
  try {
    const stationId = String(req.query.stationId || 'CHGS01').trim()
    const { from, to } = parseRange(req, 24)
    const interval = String(req.query.interval || 'raw').toLowerCase()
    if (interval === '1h') {
      const result = await pool.query(
        `SELECT date_bin('1 hour'::interval, obs_time, TIMESTAMPTZ '2000-01-01') AS time,
                avg(temperature_c) AS temperature_c,
                avg(humidity_pct) AS humidity_pct,
                avg(pressure_hpa) AS pressure_hpa,
                avg(light_lux) AS light_lux,
                avg(wind_speed_ms) AS wind_speed_ms,
                avg(wind_direction_deg) AS wind_direction_deg,
                sum(precipitation_mm) AS precipitation_mm,
                max(rain_total_mm) AS rain_total_mm,
                count(*)::int AS sample_count
         FROM monitoring_feed_weather_history
         WHERE station_id = $1 AND obs_time >= $2 AND obs_time <= $3
         GROUP BY 1 ORDER BY 1 ASC`,
        [stationId, from, to],
      )
      return res.json({ ok: true, stationId, interval: '1h', rows: result.rows })
    }
    const result = await pool.query(
      `SELECT obs_time AS time, temperature_c, humidity_pct, pressure_hpa, light_lux,
              wind_speed_ms, wind_direction_deg, precipitation_mm, rain_total_mm
       FROM monitoring_feed_weather_history
       WHERE station_id = $1 AND obs_time >= $2 AND obs_time <= $3
       ORDER BY obs_time ASC LIMIT 20000`,
      [stationId, from, to],
    )
    res.json({ ok: true, stationId, interval: 'raw', rows: result.rows })
  } catch (error) {
    console.error('[monitoring-feed] history/weather 失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

router.get('/monitoring-feed/history/seismic/telemetry', async (req, res) => {
  try {
    const deviceId = String(req.query.deviceId || '5200369').trim()
    const table = syntheticSeismicTable(deviceId) || 'monitoring_feed_seismic_telemetry'
    const syntheticFilter = table === 'monitoring_feed_seismic_telemetry' ? '' : " AND record_type = 'telemetry'"
    const { from, to } = parseRange(req, 24)
    let interval = String(req.query.interval || '').toLowerCase()
    if (!['raw', '5m', '1h'].includes(interval)) {
      interval = to.getTime() - from.getTime() <= 24 * 3600 * 1000 ? 'raw' : '5m'
    }
    if (interval === 'raw') {
      const result = await pool.query(
        `SELECT recorded_at AS time, battery_v, tilt_deg, latitude, longitude, height_m,
                signal_intensity_dbm, sinr_db, gps_intensity, memory_value,
                charging_status, charging_value
         FROM ${table}
         WHERE device_id = $1${syntheticFilter} AND recorded_at >= $2 AND recorded_at <= $3
         ORDER BY recorded_at ASC LIMIT 20000`,
        [deviceId, from, to],
      )
      return res.json({ ok: true, deviceId, interval: 'raw', rows: result.rows })
    }
    const bucket = BUCKET_SQL[interval]
    const result = await pool.query(
      `SELECT date_bin('${bucket}'::interval, recorded_at, TIMESTAMPTZ '2000-01-01') AS time,
              avg(battery_v) AS battery_v, avg(tilt_deg) AS tilt_deg,
              avg(latitude) AS latitude, avg(longitude) AS longitude, avg(height_m) AS height_m,
              avg(signal_intensity_dbm) AS signal_intensity_dbm,
              avg(sinr_db) AS sinr_db, avg(gps_intensity) AS gps_intensity,
              avg(memory_value) AS memory_value, count(*)::int AS sample_count
       FROM ${table}
       WHERE device_id = $1${syntheticFilter} AND recorded_at >= $2 AND recorded_at <= $3
       GROUP BY 1 ORDER BY 1 ASC`,
      [deviceId, from, to],
    )
    res.json({ ok: true, deviceId, interval, rows: result.rows })
  } catch (error) {
    console.error('[monitoring-feed] history/seismic/telemetry 失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

router.get('/monitoring-feed/history/seismic/waveforms', async (req, res) => {
  try {
    const deviceId = String(req.query.deviceId || '5200369').trim()
    const table = syntheticSeismicTable(deviceId) || 'monitoring_feed_seismic_waveforms'
    const isSynthetic = table !== 'monitoring_feed_seismic_waveforms'
    const direction = String(req.query.direction || '').toUpperCase()
    const { from, to } = parseRange(req, 24 * 7)
    const limit = Math.max(1, Math.min(Number(req.query.limit) || 20, 200))
    const offset = Math.max(0, Number(req.query.offset) || 0)
    const params = [deviceId, from, to]
    const where = ['device_id = $1', 'start_time >= $2', 'start_time <= $3']
    if (isSynthetic) where.push("record_type = 'waveform'")
    if (['X', 'Y', 'Z'].includes(direction)) {
      params.push(direction)
      where.push(`direction = $${params.length}`)
    }
    const whereSql = where.join(' AND ')
    const totalResult = await pool.query(
      `SELECT count(*)::int AS total FROM ${table} WHERE ${whereSql}`,
      params,
    )
    const listParams = [...params, limit, offset]
    const result = await pool.query(
      `SELECT id, device_id, direction, file_name, file_time_utc, start_time, end_time,
              sample_rate_hz, point_count, min_mv, max_mv, mean_mv, rms_mv,
              ${isSynthetic ? 'NULL::bigint AS file_size_bytes' : 'file_size_bytes'}
       FROM ${table}
       WHERE ${whereSql}
       ORDER BY start_time DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams,
    )
    res.json({
      ok: true,
      deviceId,
      direction: direction || null,
      total: totalResult.rows[0]?.total || 0,
      limit,
      offset,
      rows: result.rows,
    })
  } catch (error) {
    console.error('[monitoring-feed] history/seismic/waveforms 失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

router.get('/monitoring-feed/history/seismic/wave', async (req, res) => {
  try {
    const deviceId = String(req.query.deviceId || '').trim()
    const syntheticTable = syntheticSeismicTable(deviceId)
    if (syntheticTable) {
      const fileId = Number(req.query.fileId)
      if (!Number.isInteger(fileId) || fileId <= 0) {
        return res.status(400).json({ ok: false, error: 'fileId 参数不合法' })
      }
      const result = await pool.query(
        `SELECT id, device_id, direction, file_name, start_time, end_time,
                sample_rate_hz, point_count, waveform_mv
         FROM ${syntheticTable}
         WHERE id = $1 AND device_id = $2 AND record_type = 'waveform'`,
        [fileId, deviceId],
      )
      const syntheticRecord = result.rows[0]
      if (!syntheticRecord || !Array.isArray(syntheticRecord.waveform_mv) || !syntheticRecord.waveform_mv.length) {
        return res.status(404).json({ ok: false, error: '波形记录不存在' })
      }
      const values = syntheticRecord.waveform_mv.map(Number).filter(Number.isFinite)
      if (!values.length) return res.status(404).json({ ok: false, error: '波形数据为空' })
      const sampleRate = Number(syntheticRecord.sample_rate_hz) || 250
      const startMs = new Date(syntheticRecord.start_time).getTime()
      const endMs = new Date(syntheticRecord.end_time).getTime()
      const maxPoints = Math.max(100, Math.min(Number(req.query.max) || 4000, 30000))
      const points = values.map((value, index) => ({
        t: startMs + Math.round((index * 1000) / sampleRate),
        v: value,
      }))
      const sampled = decimate(points, maxPoints)
      return res.json({
        ok: true,
        fileId: syntheticRecord.id,
        file: syntheticRecord.file_name,
        direction: syntheticRecord.direction,
        sampleRate,
        totalPoints: Number(syntheticRecord.point_count) || values.length,
        count: sampled.length,
        decimated: sampled.length !== values.length,
        startTime: startMs,
        endTime: Number.isFinite(endMs) ? endMs : points.length ? points[points.length - 1].t : startMs,
        header: ['Timestamp', 'Direction', 'Voltage_mV'],
        time: sampled.map(point => point.t),
        value: sampled.map(point => point.v),
      })
    }

    const fileId = String(req.query.fileId || '').trim()
    let fileName = String(req.query.file || '').trim()
    let record = null
    if (fileId) {
      const result = await pool.query(
        'SELECT id, file_name, direction FROM monitoring_feed_seismic_waveforms WHERE id = $1',
        [fileId],
      )
      record = result.rows[0] || null
      if (!record) return res.status(404).json({ ok: false, error: '波形记录不存在' })
      fileName = record.file_name
    }
    if (!fileName || path.basename(fileName) !== fileName || !WAVE_FILE_PATTERN.test(fileName)) {
      return res.status(400).json({ ok: false, error: 'file 参数不合法' })
    }
    const fullPath = path.join(getFeedDir(), 'seismic', 'dzd', fileName)
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ ok: false, error: `波形文件不存在: ${fileName}` })
    }
    const maxPoints = Math.max(100, Math.min(Number(req.query.max) || 4000, 30000))
    const parsed = parseWaveCsv(fullPath, maxPoints)
    const direction = parsed.direction || record?.direction || (WAVE_FILE_PATTERN.exec(fileName) || [])[1] || null
    res.json({
      ok: true,
      fileId: record?.id || null,
      file: fileName,
      direction,
      sampleRate: 250,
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
    console.error('[monitoring-feed] history/seismic/wave 失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

router.get('/monitoring-feed/history/gnss', async (req, res) => {
  try {
    const stationId = String(req.query.stationId || '').trim()
    const { from, to } = parseRange(req, 24)
    let interval = String(req.query.interval || 'auto').toLowerCase()
    if (!['raw', '1m', '5m', '1h'].includes(interval)) {
      const span = to.getTime() - from.getTime()
      if (span <= 3600 * 1000) interval = 'raw'
      else if (span <= 24 * 3600 * 1000) interval = '1m'
      else if (span <= 7 * 24 * 3600 * 1000) interval = '5m'
      else interval = '1h'
    }
    const params = [from, to]
    let stationWhere = ''
    if (stationId) {
      params.push(stationId)
      stationWhere = ` AND station_id = $${params.length}`
    }
    if (interval === 'raw') {
      const result = await pool.query(
        `SELECT station_id, record_time AS time, latitude, longitude, height_m,
                de_mm, dn_mm, du_mm, horizontal_displacement_mm,
                q, q_label, ns, sigma_2d_mm, sigma_u_mm
         FROM monitoring_feed_gnss_history
         WHERE record_time >= $1 AND record_time <= $2${stationWhere}
         ORDER BY station_id ASC, record_time ASC LIMIT 30000`,
        params,
      )
      return res.json({ ok: true, stationId: stationId || null, interval: 'raw', rows: result.rows })
    }
    const bucket = BUCKET_SQL[interval]
    const result = await pool.query(
      `SELECT station_id,
              date_bin('${bucket}'::interval, record_time, TIMESTAMPTZ '2000-01-01') AS time,
              avg(de_mm) AS de_mm, avg(dn_mm) AS dn_mm, avg(du_mm) AS du_mm,
              avg(horizontal_displacement_mm) AS horizontal_displacement_mm,
              avg(sigma_2d_mm) AS sigma_2d_mm, avg(sigma_u_mm) AS sigma_u_mm,
              min(horizontal_displacement_mm) AS min_horizontal_mm,
              max(horizontal_displacement_mm) AS max_horizontal_mm,
              count(*)::int AS sample_count,
              sum(CASE WHEN q = 1 THEN 1 ELSE 0 END)::int AS fix_count,
              sum(CASE WHEN q = 2 THEN 1 ELSE 0 END)::int AS float_count,
              CASE WHEN sum(CASE WHEN q = 1 THEN 1 ELSE 0 END) > 0 THEN 'FIX' ELSE 'FLOAT' END AS q_label,
              max(record_time) AS latest_record_time
       FROM monitoring_feed_gnss_history
       WHERE record_time >= $1 AND record_time <= $2${stationWhere}
       GROUP BY station_id, 2
       ORDER BY station_id ASC, 2 ASC`,
      params,
    )
    res.json({ ok: true, stationId: stationId || null, interval, rows: result.rows })
  } catch (error) {
    console.error('[monitoring-feed] history/gnss 失败:', error)
    res.status(500).json({ ok: false, error: error.message })
  }
})

export default router