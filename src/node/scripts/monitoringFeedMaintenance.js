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
const MIGRATION_FILES = [
  path.join(__dirname, '../migrations/2026-12-17_monitoring_feed_history.sql'),
  path.join(__dirname, '../migrations/2026-12-18_synthetic_seismic_history.sql'),
  path.join(__dirname, '../migrations/2026-12-19_monitoring_feed_dead_sources.sql'),
  path.join(__dirname, '../migrations/2026-12-20_rename_seismic_devices.sql'),
]
const RETENTION_DAYS = Math.max(1, Number(process.env.MONITORING_RETENTION_DAYS || 7))
const RETENTION_MS = RETENTION_DAYS * 24 * 3600 * 1000
const SYNC_INTERVAL_MS = Math.max(3000, Number(process.env.MONITORING_SYNC_INTERVAL_MS || 12000))
const WEATHER_SYNC_INTERVAL_MS = Math.max(
  30000,
  Number(process.env.MONITORING_WEATHER_SYNC_MS || 60000),
)
const CLEANUP_INTERVAL_MS = Math.max(
  60000,
  Number(process.env.MONITORING_CLEANUP_INTERVAL_MS || 600000),
)
const WAVE_FILE_PATTERN = /^wave_([XYZ])(?:_(\d{8})_(\d{6})(?:_(\d+))?)?\.csv$/i
const GNSS_PATTERN = /^epochs_\d{8}\.jsonl$/
const TELEMETRY_PATTERN = /^telemetry_\d{8}\.jsonl$/
const WAVEFORM_PATTERN = /^waveforms_\d{8}\.jsonl$/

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

async function upsertRows(table, columns, conflictColumns, rows, options = {}) {
  if (!Array.isArray(rows) || !rows.length) return 0
  const deduped = new Map()
  for (const row of rows) {
    const key = conflictColumns
      .map(column => {
        const value = row[column]
        return value instanceof Date ? value.toISOString() : String(value ?? '')
      })
      .join('\u0001')
    deduped.set(key, row)
  }
  const uniqueRows = Array.from(deduped.values())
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
  for (let offset = 0; offset < uniqueRows.length; offset += batchSize) {
    const batch = uniqueRows.slice(offset, offset + batchSize)
    const params = []
    const groups = []
    for (const row of batch) {
      const placeholders = columns.map(column => {
        let value = row[column] === undefined ? null : row[column]
        if (jsonColumns.has(column) && value !== null) value = JSON.stringify(value)
        params.push(value)
        return `$${params.length}${jsonColumns.has(column) ? '::jsonb' : ''}`
      })
      groups.push(`(${placeholders.join(', ')})`)
    }
    await pool.query(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${groups.join(', ')} ${conflictSql}`,
      params,
    )
    processed += batch.length
  }
  return processed
}

async function getIngestState(sourceName) {
  const result = await pool.query(
    'SELECT file_name, byte_offset FROM monitoring_feed_ingest_state WHERE source_name = $1',
    [sourceName],
  )
  return result.rows[0] || null
}

async function setIngestState(sourceName, fileName, byteOffset) {
  await pool.query(
    `INSERT INTO monitoring_feed_ingest_state (source_name, file_name, byte_offset, updated_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (source_name) DO UPDATE SET
       file_name = EXCLUDED.file_name,
       byte_offset = EXCLUDED.byte_offset,
       updated_at = now()`,
    [sourceName, fileName, byteOffset],
  )
}

function readCompleteLines(filePath, offset) {
  const fd = fs.openSync(filePath, 'r')
  try {
    const stat = fs.fstatSync(fd)
    if (stat.size <= offset) return { lines: [], nextOffset: offset }
    const length = stat.size - offset
    const buffer = Buffer.alloc(length)
    fs.readSync(fd, buffer, 0, length, offset)
    const newlineIndex = buffer.lastIndexOf(0x0a)
    if (newlineIndex < 0) return { lines: [], nextOffset: offset }
    const text = buffer.subarray(0, newlineIndex + 1).toString('utf8')
    return {
      lines: text.split('\n').filter(line => line.trim()),
      nextOffset: offset + newlineIndex + 1,
    }
  } finally {
    fs.closeSync(fd)
  }
}

async function processDailyJsonl(sourceName, directory, pattern, handler) {
  if (!fs.existsSync(directory)) return 0
  const files = fs
    .readdirSync(directory)
    .filter(name => pattern.test(name))
    .sort()
  if (!files.length) return 0
  let state = await getIngestState(sourceName)
  let startIndex = 0
  if (state?.file_name) {
    const index = files.indexOf(state.file_name)
    if (index >= 0) startIndex = index
  }
  let processed = 0
  for (let index = startIndex; index < files.length; index += 1) {
    const fileName = files[index]
    const offset = state?.file_name === fileName ? Number(state.byte_offset || 0) : 0
    const { lines, nextOffset } = readCompleteLines(path.join(directory, fileName), offset)
    if (!lines.length) {
      if (state?.file_name !== fileName) {
        state = { file_name: fileName, byte_offset: offset }
      }
      continue
    }
    const records = []
    for (const line of lines) {
      try {
        const parsed = JSON.parse(line)
        if (parsed) records.push(parsed)
      } catch (error) {
        // Ignore a malformed line; subsequent sync cycles continue after it.
      }
    }
    if (records.length) processed += await handler(records)
    await setIngestState(sourceName, fileName, nextOffset)
    state = { file_name: fileName, byte_offset: nextOffset }
  }
  return processed
}

async function ingestGnssRecords(records) {
  const columns = [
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
  ]
  const rows = []
  for (const item of records) {
    const recordTime = toDate(item.timestamp_utc)
    if (!recordTime || !item.station_id || item.station_id === 'ZMN00') continue
    rows.push({
      station_id: String(item.station_id),
      record_time: recordTime,
      time_gpst: item.time_gpst || null,
      latitude: toNumber(item.lat),
      longitude: toNumber(item.lon),
      height_m: toNumber(item.height),
      x: toNumber(item.x),
      y: toNumber(item.y),
      z: toNumber(item.z),
      de_mm: toNumber(item.de_mm),
      dn_mm: toNumber(item.dn_mm),
      du_mm: toNumber(item.du_mm),
      horizontal_displacement_mm: toNumber(item.horizontal_displacement_mm),
      q: toNumber(item.q) === null ? null : Math.trunc(toNumber(item.q)),
      q_label: item.q_label || null,
      ns: toNumber(item.ns) === null ? null : Math.trunc(toNumber(item.ns)),
      ratio: toNumber(item.ratio),
      age: toNumber(item.age),
      sigma_2d_mm: toNumber(item.sigma_2d_mm),
      sigma_u_mm: toNumber(item.sigma_u_mm),
    })
  }
  return upsertRows(
    'monitoring_feed_gnss_history',
    columns,
    ['station_id', 'record_time'],
    rows,
    { updateCollectedAt: true, batchSize: 200 },
  )
}

async function ingestTelemetryRecords(records) {
  const columns = [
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
  ]
  const rows = []
  for (const item of records) {
    const recordedAt = toDate(item.recorded_at)
    if (!recordedAt || !item.device_id) continue
    rows.push({
      device_id: String(item.device_id),
      recorded_at: recordedAt,
      battery_v: toNumber(item.battery_v),
      tilt_deg: toNumber(item.tilt_deg),
      latitude: toNumber(item.latitude),
      longitude: toNumber(item.longitude),
      height_m: toNumber(item.height_m),
      signal_intensity_dbm: toNumber(item.signal_intensity_dbm),
      sinr_db: toNumber(item.sinr_db),
      gps_intensity: toNumber(item.gps_intensity),
      memory_value: toNumber(item.memory_value),
      charging_status:
        item.charging_status === null || item.charging_status === undefined
          ? null
          : String(item.charging_status),
      charging_value: toNumber(item.charging_value),
      raw: item.raw || null,
    })
  }
  return upsertRows(
    'monitoring_feed_seismic_telemetry',
    columns,
    ['device_id', 'recorded_at'],
    rows,
    { jsonColumns: ['raw'], batchSize: 200 },
  )
}

async function ingestWaveformRecords(records) {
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
  const rows = []
  for (const item of records) {
    const direction = String(item.direction || '').toUpperCase()
    const startMs = toNumber(item.start_time_ms)
    const endMs = toNumber(item.end_time_ms)
    if (!item.file_name || !['X', 'Y', 'Z'].includes(direction)) continue
    if (startMs === null || endMs === null) continue
    const mtime = toNumber(item.file_mtime_ms)
    rows.push({
      device_id: String(item.device_id || '5200369'),
      direction,
      file_name: String(item.file_name),
      file_time_utc: item.file_time_utc || null,
      start_time: new Date(startMs),
      end_time: new Date(endMs),
      sample_rate_hz: toNumber(item.sample_rate_hz) || 250,
      point_count: toNumber(item.point_count) || 0,
      min_mv: toNumber(item.min_mv),
      max_mv: toNumber(item.max_mv),
      mean_mv: toNumber(item.mean_mv),
      rms_mv: toNumber(item.rms_mv),
      file_size_bytes: toNumber(item.file_size_bytes),
      file_mtime: mtime === null ? null : new Date(mtime),
      metadata: item.metadata || {},
    })
  }
  return upsertRows(
    'monitoring_feed_seismic_waveforms',
    columns,
    ['file_name'],
    rows,
    { jsonColumns: ['metadata'], batchSize: 100 },
  )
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
      metadata: { ref_baseline: meta.ref_baseline || null, source: 'rtkrcv' },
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

async function syncWaveformManifest() {
  const manifest = readJson('seismic/dzd_files_manifest.json') || {}
  const status = readJson('seismic/seismic_status.json') || {}
  const files = Array.isArray(manifest.data) ? manifest.data : []
  const deviceId = String(status.primaryDeviceId || '5200369')
  const sampleRate = toNumber(status.sampleRate) || 250
  let inserted = 0
  for (const file of files) {
    const fileName = String(file.name || '').trim()
    const direction = String(file.direction || '').toUpperCase()
    const startMs = toNumber(file.startTime)
    const endMs = toNumber(file.endTime)
    if (!fileName || !['X', 'Y', 'Z'].includes(direction)) continue
    if (startMs === null || endMs === null) continue
    const mtime = toNumber(file.mtime)
    const result = await pool.query(
      `INSERT INTO monitoring_feed_seismic_waveforms
         (device_id, direction, file_name, file_time_utc, start_time, end_time,
          sample_rate_hz, point_count, file_size_bytes, file_mtime, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
       ON CONFLICT (file_name) DO NOTHING`,
      [
        deviceId,
        direction,
        fileName,
        file.fileTimeUtc || null,
        new Date(startMs),
        new Date(endMs),
        sampleRate,
        toNumber(file.points) || 0,
        toNumber(file.sizeBytes),
        mtime === null ? null : new Date(mtime),
        JSON.stringify({ source: 'live_manifest', header: file.header || null }),
      ],
    )
    inserted += result.rowCount || 0
  }
  return inserted
}

async function cleanupExpired() {
  const cutoff = new Date(Date.now() - RETENTION_MS)
  const cutoffMs = cutoff.getTime()
  const summary = {
    cutoff: cutoff.toISOString(),
    deletedWaveFiles: 0,
    deletedSpoolFiles: 0,
    deletedRows: {},
  }

  const expired = await pool.query(
    'SELECT file_name FROM monitoring_feed_seismic_waveforms WHERE start_time < $1',
    [cutoff],
  )
  const waveDir = path.join(FEED_DIR, 'seismic', 'dzd')
  if (fs.existsSync(waveDir)) {
    const deleteFile = filePath => {
      try {
        const stat = fs.statSync(filePath)
        if (stat.mtimeMs < cutoffMs) {
          fs.unlinkSync(filePath)
          summary.deletedWaveFiles += 1
        }
      } catch (error) {
        // Ignore files already removed by another process.
      }
    }
    for (const row of expired.rows) {
      if (row.file_name && path.basename(row.file_name) === row.file_name) {
        deleteFile(path.join(waveDir, row.file_name))
      }
    }
    for (const name of fs.readdirSync(waveDir)) {
      if (!WAVE_FILE_PATTERN.test(name)) continue
      deleteFile(path.join(waveDir, name))
    }
  }

  for (const directory of [path.join(FEED_DIR, 'gnss'), path.join(FEED_DIR, 'seismic')]) {
    if (!fs.existsSync(directory)) continue
    for (const name of fs.readdirSync(directory)) {
      if (
        !GNSS_PATTERN.test(name) &&
        !TELEMETRY_PATTERN.test(name) &&
        !WAVEFORM_PATTERN.test(name)
      ) {
        continue
      }
      const full = path.join(directory, name)
      try {
        if (fs.statSync(full).mtimeMs < cutoffMs) {
          fs.unlinkSync(full)
          summary.deletedSpoolFiles += 1
        }
      } catch (error) {
        // Ignore files already removed.
      }
    }
  }

  const deletes = [
    ['weather', 'DELETE FROM monitoring_feed_weather_history WHERE obs_time < $1'],
    ['telemetry', 'DELETE FROM monitoring_feed_seismic_telemetry WHERE recorded_at < $1'],
    ['gnss', 'DELETE FROM monitoring_feed_gnss_history WHERE record_time < $1'],
    ['samples', 'DELETE FROM monitoring_feed_seismic_samples WHERE sample_time < $1'],
    ['waveforms', 'DELETE FROM monitoring_feed_seismic_waveforms WHERE start_time < $1'],
    ['synthetic_5200374', 'DELETE FROM monitoring_feed_seismic_history_5200374 WHERE recorded_at < $1'],
    ['synthetic_5200375', 'DELETE FROM monitoring_feed_seismic_history_5200375 WHERE recorded_at < $1'],
    ['synthetic_5200376', 'DELETE FROM monitoring_feed_seismic_history_5200376 WHERE recorded_at < $1'],
  ]
  for (const [key, sql] of deletes) {
    const result = await pool.query(sql, [cutoff])
    summary.deletedRows[key] = result.rowCount || 0
  }
  return summary
}

let schemaReady = false
let running = false
let lastDeviceSync = 0
let lastWeatherSync = 0
let lastManifestSync = 0
let lastCleanup = 0

async function maintenanceTick() {
  if (running) return
  running = true
  try {
    if (!schemaReady) {
      for (const migrationFile of MIGRATION_FILES) {
        await pool.query(fs.readFileSync(migrationFile, 'utf8'))
      }
      schemaReady = true
      console.log(`[monitoring-feed-maintenance] schema ready, feedDir=${FEED_DIR}`)
    }
    const now = Date.now()
    const gnssRows = await processDailyJsonl(
      'gnss_jsonl',
      path.join(FEED_DIR, 'gnss'),
      GNSS_PATTERN,
      ingestGnssRecords,
    )
    const telemetryRows = await processDailyJsonl(
      'seismic_telemetry_jsonl',
      path.join(FEED_DIR, 'seismic'),
      TELEMETRY_PATTERN,
      ingestTelemetryRecords,
    )
    const waveformRows = await processDailyJsonl(
      'seismic_waveforms_jsonl',
      path.join(FEED_DIR, 'seismic'),
      WAVEFORM_PATTERN,
      ingestWaveformRecords,
    )

    let weatherRows = 0
    if (now - lastWeatherSync >= WEATHER_SYNC_INTERVAL_MS) {
      weatherRows = await syncWeather()
      lastWeatherSync = now
    }
    let deviceRows = 0
    if (now - lastDeviceSync >= 5 * 60 * 1000) {
      deviceRows = await syncDeviceRegistry()
      lastDeviceSync = now
    }
    let manifestRows = 0
    if (now - lastManifestSync >= 60 * 1000) {
      manifestRows = await syncWaveformManifest()
      lastManifestSync = now
    }
    let cleanup = null
    if (now - lastCleanup >= CLEANUP_INTERVAL_MS) {
      cleanup = await cleanupExpired()
      lastCleanup = now
      console.log(
        `[monitoring-feed-maintenance] cleanup ${RETENTION_DAYS}d: ` +
          `waveFiles=${cleanup.deletedWaveFiles}, spoolFiles=${cleanup.deletedSpoolFiles}, ` +
          `rows=${JSON.stringify(cleanup.deletedRows)}`,
      )
    }
    if (gnssRows || telemetryRows || waveformRows || weatherRows || deviceRows || manifestRows) {
      console.log(
        `[monitoring-feed-maintenance] synced gnss=${gnssRows}, telemetry=${telemetryRows}, ` +
          `waveforms=${waveformRows}, weather=${weatherRows}, devices=${deviceRows}, manifest=${manifestRows}`,
      )
    }
  } catch (error) {
    console.error('[monitoring-feed-maintenance] tick failed:', error.message || error)
  } finally {
    running = false
  }
}

let intervalHandle = null
let shuttingDown = false

async function shutdown() {
  if (shuttingDown) return
  shuttingDown = true
  if (intervalHandle) clearInterval(intervalHandle)
  try {
    await pool.end()
  } catch (error) {
    // Ignore pool shutdown errors.
  }
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

await maintenanceTick()
intervalHandle = setInterval(maintenanceTick, SYNC_INTERVAL_MS)
console.log(`[monitoring-feed-maintenance] running every ${SYNC_INTERVAL_MS}ms (retention ${RETENTION_DAYS}d)`)