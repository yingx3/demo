import { resolveSeismicDeviceName } from '../monitoringFeedDeviceLabels.js'
import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })
const { default: pool } = await import('../db.js')

const DEFAULT_FEED_DIR = path.resolve(
  __dirname,
  '../../../../backend/hd-mao_0322/data/monitoring_feed',
)
const FEED_DIR = path.resolve(process.env.MONITORING_FEED_DIR || DEFAULT_FEED_DIR)
const MIGRATION_FILE = path.join(
  __dirname,
  '../migrations/2026-12-17_monitoring_feed_history.sql',
)
const WAVE_FILE_PATTERN = /^wave_([XYZ])(?:_(\d{8})_(\d{6})(?:_(\d+))?)?\.csv$/i
const args = new Set(process.argv.slice(2))
const skipSamples = args.has('--skip-samples')
const schemaOnly = args.has('--schema-only')

function readJson(relativePath) {
  const fullPath = path.join(FEED_DIR, relativePath)
  if (!fs.existsSync(fullPath)) return null
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'))
}

function toNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function toDate(value) {
  if (value === null || value === undefined || value === '') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

async function applySchema() {
  const sql = fs.readFileSync(MIGRATION_FILE, 'utf8')
  await pool.query(sql)
}

async function upsertRows(table, columns, conflictColumns, rows, options = {}) {
  if (!Array.isArray(rows) || !rows.length) return 0
  const batchSize = Number(options.batchSize) || 200
  const jsonColumns = new Set(options.jsonColumns || [])
  const updateColumns = columns.filter(column => !conflictColumns.includes(column))
  const setClauses = updateColumns.map(column => `${column} = EXCLUDED.${column}`)
  if (options.updateCollectedAt) setClauses.push('collected_at = now()')
  if (options.extraUpdate) setClauses.push(options.extraUpdate)
  const conflictSql = setClauses.length
    ? `ON CONFLICT (${conflictColumns.join(', ')}) DO UPDATE SET ${setClauses.join(', ')}`
    : `ON CONFLICT (${conflictColumns.join(', ')}) DO NOTHING`

  let processed = 0
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const batch = rows.slice(offset, offset + batchSize)
    const params = []
    const valueGroups = []
    for (const row of batch) {
      const placeholders = columns.map(column => {
        let value = row[column] === undefined ? null : row[column]
        if (jsonColumns.has(column) && value !== null) value = JSON.stringify(value)
        params.push(value)
        return `$${params.length}${jsonColumns.has(column) ? '::jsonb' : ''}`
      })
      valueGroups.push(`(${placeholders.join(', ')})`)
    }
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${valueGroups.join(', ')} ${conflictSql}`
    await pool.query(sql, params)
    processed += batch.length
  }
  return processed
}

async function syncDeviceRegistry() {
  const rows = []
  const weatherStation = readJson('weather/weather_station.json') || {}
  const weatherLatest = readJson('weather/weather_latest_full.json') || {}
  const weatherId = String(weatherStation.ID || weatherLatest.deviceName || 'CHGS01')
  rows.push({
    device_type: 'weather',
    device_id: weatherId,
    name: weatherStation.NAME || weatherLatest.deviceName || weatherId,
    longitude: toNumber(weatherStation.LON ?? weatherLatest.longitude),
    latitude: toNumber(weatherStation.LAT ?? weatherLatest.latitude),
    height_m: null,
    metadata: {
      deviceEui: weatherStation.deviceEui || weatherLatest.deviceEui || null,
      channelIndex: weatherStation.channelIndex || weatherLatest.channelIndex || null,
      source: 'sensecap-chgs01',
    },
    active: true,
  })

  const dzdDevice = readJson('seismic/dzd-device.json') || {}
  const seismicStatus = readJson('seismic/seismic_status.json') || {}
  const seismicId = String(dzdDevice.deviceId || seismicStatus.primaryDeviceId || '5200369')
  const telemetry = seismicStatus.telemetry?.[seismicId] || {}
  rows.push({
    device_type: 'seismic',
    device_id: seismicId,
    name: resolveSeismicDeviceName(
      seismicId,
      dzdDevice.name || `地震动监测站-${seismicId.slice(-2)}`,
    ),
    longitude: toNumber(dzdDevice.lng ?? telemetry.longitude),
    latitude: toNumber(dzdDevice.lat ?? telemetry.latitude),
    height_m: toNumber(dzdDevice.height ?? telemetry.height),
    metadata: {
      sampleRate: toNumber(seismicStatus.sampleRate) || 250,
      directions: dzdDevice.directions || ['X', 'Y', 'Z'],
      source: 'seismic-tcp',
    },
    active: true,
  })

  const gnssStations = readJson('gnss/stations.json')?.stations || {}
  for (const [stationId, meta] of Object.entries(gnssStations)) {
    if (stationId === 'ZMN00') continue
    rows.push({
      device_type: 'gnss',
      device_id: stationId,
      name: meta.name || stationId,
      longitude: toNumber(meta.lng),
      latitude: toNumber(meta.lat),
      height_m: toNumber(meta.height),
      metadata: {
        ref_baseline: meta.ref_baseline || null,
        source: 'rtkrcv',
      },
      active: true,
    })
  }

  return upsertRows(
    'monitoring_feed_devices',
    ['device_type', 'device_id', 'name', 'longitude', 'latitude', 'height_m', 'metadata', 'active'],
    ['device_type', 'device_id'],
    rows,
    { jsonColumns: ['metadata'], extraUpdate: 'updated_at = now()' },
  )
}

async function syncWeather() {
  const ingest = readJson('weather/weather_ingest.json') || {}
  const observations = Array.isArray(ingest.observations) ? ingest.observations : []
  const rows = []
  for (const observation of observations) {
    const obsTime = toDate(observation.obs_time)
    if (!obsTime) continue
    const measurements = observation.raw?.measurements || {}
    rows.push({
      station_id: String(observation.station_id || ingest.station_id || 'CHGS01'),
      obs_time: obsTime,
      temperature_c: toNumber(observation.temperature_c),
      humidity_pct: toNumber(observation.humidity_pct),
      pressure_hpa: toNumber(measurements['4101']?.value),
      light_lux: toNumber(measurements['4099']?.value),
      wind_speed_ms: toNumber(observation.wind_speed_ms),
      wind_direction_deg: toNumber(observation.wind_direction_deg),
      precipitation_mm: toNumber(observation.precipitation_mm),
      rain_total_mm: toNumber(measurements['4213']?.value),
      source: String(observation.source || 'sensecap-chgs01'),
      raw: observation.raw || null,
    })
  }
  return upsertRows(
    'monitoring_feed_weather_history',
    [
      'station_id',
      'obs_time',
      'temperature_c',
      'humidity_pct',
      'pressure_hpa',
      'light_lux',
      'wind_speed_ms',
      'wind_direction_deg',
      'precipitation_mm',
      'rain_total_mm',
      'source',
      'raw',
    ],
    ['station_id', 'obs_time'],
    rows,
    { jsonColumns: ['raw'], updateCollectedAt: true },
  )
}

async function syncSeismicTelemetry() {
  const status = readJson('seismic/seismic_status.json') || {}
  const telemetry = status.telemetry || {}
  const recordedAt = toDate(status.generatedAt) || new Date()
  const rows = []
  for (const [deviceId, item] of Object.entries(telemetry)) {
    rows.push({
      device_id: String(deviceId),
      recorded_at: recordedAt,
      battery_v: toNumber(item.battery),
      tilt_deg: toNumber(item.tilt),
      latitude: toNumber(item.latitude),
      longitude: toNumber(item.longitude),
      height_m: toNumber(item.height),
      signal_intensity_dbm: toNumber(item.signalIntensity),
      sinr_db: toNumber(item.sinr),
      gps_intensity: toNumber(item.gpsIntensity),
      memory_value: toNumber(item.memory),
      charging_status:
        item.chargingStatus === null || item.chargingStatus === undefined
          ? null
          : String(item.chargingStatus),
      charging_value: toNumber(item.chargingValue),
      raw: item,
    })
  }
  return upsertRows(
    'monitoring_feed_seismic_telemetry',
    [
      'device_id',
      'recorded_at',
      'battery_v',
      'tilt_deg',
      'latitude',
      'longitude',
      'height_m',
      'signal_intensity_dbm',
      'sinr_db',
      'gps_intensity',
      'memory_value',
      'charging_status',
      'charging_value',
      'raw',
    ],
    ['device_id', 'recorded_at'],
    rows,
    { jsonColumns: ['raw'] },
  )
}

function parseWaveFile(filePath, fallbackStartMs, fallbackEndMs, sampleRate) {
  const text = fs.readFileSync(filePath, 'utf8')
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== '')
  if (!lines.length) return null
  const header = lines.shift().split(',').map(item => item.trim())
  const timeIndex = header.findIndex(item => /timestamp/i.test(item))
  let voltageIndex = header.findIndex(item => /voltage/i.test(item))
  if (voltageIndex < 0) voltageIndex = header.length - 1
  const directionIndex = header.findIndex(item => /direction/i.test(item))
  const startedAt = toNumber(fallbackStartMs) ?? Date.now()
  const points = []
  let direction = null
  let minMv = Infinity
  let maxMv = -Infinity
  let sum = 0
  let sumSquares = 0

  lines.forEach((line, index) => {
    const cols = line.split(',')
    const voltage = Number(cols[voltageIndex])
    if (!Number.isFinite(voltage)) return
    let timestamp = null
    if (timeIndex >= 0) {
      const raw = Number(cols[timeIndex])
      if (Number.isFinite(raw)) timestamp = raw
    }
    if (timestamp === null) {
      timestamp = startedAt + Math.round((index * 1000) / sampleRate)
    }
    if (directionIndex >= 0 && cols[directionIndex] && !direction) {
      direction = String(cols[directionIndex]).trim().toUpperCase()
    }
    points.push({ t: timestamp, v: voltage })
    minMv = Math.min(minMv, voltage)
    maxMv = Math.max(maxMv, voltage)
    sum += voltage
    sumSquares += voltage * voltage
  })

  if (!points.length) return null
  return {
    header,
    direction,
    points,
    startTime: points[0].t,
    endTime: points[points.length - 1].t,
    minMv,
    maxMv,
    meanMv: sum / points.length,
    rmsMv: Math.sqrt(sumSquares / points.length),
  }
}

async function upsertWaveformRow(row) {
  const columns = [
    'device_id',
    'direction',
    'file_name',
    'file_time_utc',
    'start_time',
    'end_time',
    'sample_rate_hz',
    'point_count',
    'min_mv',
    'max_mv',
    'mean_mv',
    'rms_mv',
    'file_size_bytes',
    'file_mtime',
    'metadata',
  ]
  const params = columns.map(column => {
    if (column === 'metadata') return JSON.stringify(row[column] || {})
    return row[column] === undefined ? null : row[column]
  })
  const placeholders = columns.map(
    (column, index) => `$${index + 1}${column === 'metadata' ? '::jsonb' : ''}`,
  )
  const updateColumns = columns.filter(column => column !== 'file_name')
  const sql = `
    INSERT INTO monitoring_feed_seismic_waveforms (${columns.join(', ')})
    VALUES (${placeholders.join(', ')})
    ON CONFLICT (file_name) DO UPDATE SET
      ${updateColumns.map(column => `${column} = EXCLUDED.${column}`).join(', ')}
    RETURNING id
  `
  const result = await pool.query(sql, params)
  return result.rows[0].id
}

async function syncSeismicWaveforms() {
  const status = readJson('seismic/seismic_status.json') || {}
  const device = readJson('seismic/dzd-device.json') || {}
  const manifest = readJson('seismic/dzd_files_manifest.json') || {}
  const files = Array.isArray(manifest.data) ? manifest.data : []
  const deviceId = String(device.deviceId || status.primaryDeviceId || 5200369)
  const sampleRate = toNumber(status.sampleRate) || 250
  const waveDir = path.join(FEED_DIR, 'seismic', 'dzd')
  let waveformCount = 0
  let sampleCount = 0

  for (const file of files) {
    const fileName = String(file.name || '').trim()
    if (!fileName || path.basename(fileName) !== fileName || !WAVE_FILE_PATTERN.test(fileName)) continue
    const fullPath = path.join(waveDir, fileName)
    if (!fs.existsSync(fullPath)) continue

    const parsed = parseWaveFile(fullPath, file.startTime, file.endTime, sampleRate)
    if (!parsed) continue
    const direction = String(
      parsed.direction || file.direction || (WAVE_FILE_PATTERN.exec(fileName) || [])[1] || 'Z',
    ).toUpperCase()
    if (!['X', 'Y', 'Z'].includes(direction)) continue
    const startTime = toNumber(parsed.startTime) ?? toNumber(file.startTime)
    const endTime = toNumber(parsed.endTime) ?? toNumber(file.endTime)
    if (startTime === null || endTime === null) continue
    const fileMtime = toNumber(file.mtime)

    const waveformId = await upsertWaveformRow({
      device_id: deviceId,
      direction,
      file_name: fileName,
      file_time_utc: file.fileTimeUtc || null,
      start_time: new Date(startTime),
      end_time: new Date(endTime),
      sample_rate_hz: sampleRate,
      point_count: parsed.points.length || toNumber(file.points) || 0,
      min_mv: parsed.minMv,
      max_mv: parsed.maxMv,
      mean_mv: parsed.meanMv,
      rms_mv: parsed.rmsMv,
      file_size_bytes: toNumber(file.sizeBytes) || fs.statSync(fullPath).size,
      file_mtime: fileMtime === null ? null : new Date(fileMtime),
      metadata: { header: parsed.header, manifest: file },
    })
    waveformCount += 1

    if (!skipSamples) {
      await pool.query('DELETE FROM monitoring_feed_seismic_samples WHERE waveform_id = $1', [waveformId])
      const batchSize = 1000
      for (let offset = 0; offset < parsed.points.length; offset += batchSize) {
        const batch = parsed.points.slice(offset, offset + batchSize)
        const params = [waveformId]
        const valueGroups = []
        batch.forEach((point, batchIndex) => {
          params.push(offset + batchIndex, new Date(point.t), point.v)
          const length = params.length
          valueGroups.push(`($1,$${length - 2},$${length - 1},$${length})`)
        })
        await pool.query(
          `INSERT INTO monitoring_feed_seismic_samples
             (waveform_id, sample_index, sample_time, voltage_mv)
           VALUES ${valueGroups.join(', ')}
           ON CONFLICT (waveform_id, sample_index) DO UPDATE SET
             sample_time = EXCLUDED.sample_time,
             voltage_mv = EXCLUDED.voltage_mv`,
          params,
        )
        sampleCount += batch.length
      }
    }
  }

  return { waveforms: waveformCount, samples: sampleCount }
}

async function syncGnss() {
  const historyDoc = readJson('gnss/gnss_history.json') || {}
  const stations = historyDoc.stations || {}
  const rows = []
  for (const [stationId, epochs] of Object.entries(stations)) {
    if (stationId === 'ZMN00' || !Array.isArray(epochs)) continue
    for (const epoch of epochs) {
      const recordTime = toDate(epoch.timestamp_utc)
      if (!recordTime) continue
      rows.push({
        station_id: stationId,
        record_time: recordTime,
        time_gpst: epoch.time_gpst || null,
        latitude: toNumber(epoch.lat),
        longitude: toNumber(epoch.lon),
        height_m: toNumber(epoch.height),
        x: toNumber(epoch.x),
        y: toNumber(epoch.y),
        z: toNumber(epoch.z),
        de_mm: toNumber(epoch.de_mm),
        dn_mm: toNumber(epoch.dn_mm),
        du_mm: toNumber(epoch.du_mm),
        horizontal_displacement_mm: toNumber(epoch.horizontal_displacement_mm),
        q: toNumber(epoch.q) === null ? null : Math.trunc(toNumber(epoch.q)),
        q_label: epoch.q_label || null,
        ns: toNumber(epoch.ns) === null ? null : Math.trunc(toNumber(epoch.ns)),
        ratio: toNumber(epoch.ratio),
        age: toNumber(epoch.age),
        sigma_2d_mm: toNumber(epoch.sigma_2d_mm),
        sigma_u_mm: toNumber(epoch.sigma_u_mm),
      })
    }
  }
  return upsertRows(
    'monitoring_feed_gnss_history',
    [
      'station_id',
      'record_time',
      'time_gpst',
      'latitude',
      'longitude',
      'height_m',
      'x',
      'y',
      'z',
      'de_mm',
      'dn_mm',
      'du_mm',
      'horizontal_displacement_mm',
      'q',
      'q_label',
      'ns',
      'ratio',
      'age',
      'sigma_2d_mm',
      'sigma_u_mm',
    ],
    ['station_id', 'record_time'],
    rows,
    { updateCollectedAt: true },
  )
}

async function main() {
  const started = Date.now()
  await applySchema()
  if (schemaOnly) {
    console.log(JSON.stringify({ ok: true, schemaOnly: true, database: 'postgres' }, null, 2))
    return
  }

  const summary = {
    devices: await syncDeviceRegistry(),
    weatherRows: await syncWeather(),
    seismicTelemetryRows: await syncSeismicTelemetry(),
    ...(await syncSeismicWaveforms()),
    gnssRows: await syncGnss(),
  }
  console.log(
    JSON.stringify(
      {
        ok: true,
        feedDir: FEED_DIR,
        skipSamples,
        elapsedMs: Date.now() - started,
        summary,
      },
      null,
      2,
    ),
  )
}

try {
  await main()
} catch (error) {
  console.error('[sync-monitoring-feed] 失败:', error)
  process.exitCode = 1
} finally {
  await pool.end().catch(() => {})
}