import axios from 'axios'

const BASE = '/node/monitoring-feed'

export async function fetchMonitoringWeather() {
  const { data } = await axios.get(`${BASE}/weather`)
  return data
}

export async function fetchMonitoringSeismic(deviceId) {
  const params = deviceId ? { deviceId } : {}
  const { data } = await axios.get(`${BASE}/seismic`, { params })
  return data
}

export async function fetchMonitoringSeismicWave(file, max = 4000, options = {}) {
  const params = { file, max }
  if (options?.deviceId) params.deviceId = options.deviceId
  if (options?.fileId) params.fileId = options.fileId
  const { data } = await axios.get(`${BASE}/seismic/wave`, { params })
  return data
}

export async function fetchMonitoringGnss() {
  const { data } = await axios.get(`${BASE}/gnss`)
  return data
}
export async function predictMonitoringSeismic(file, options = {}) {
  const payload = { file }
  if (options?.deviceId) payload.deviceId = options.deviceId
  if (options?.fileId) payload.fileId = options.fileId
  const { data } = await axios.post(`${BASE}/seismic/predict`, payload)
  return data
}
export async function fetchMonitoringWeatherHistory(params) {
  const { data } = await axios.get(`${BASE}/history/weather`, { params })
  return data
}

export async function fetchMonitoringSeismicTelemetryHistory(params) {
  const { data } = await axios.get(`${BASE}/history/seismic/telemetry`, { params })
  return data
}

export async function fetchMonitoringSeismicWaveformHistory(params) {
  const { data } = await axios.get(`${BASE}/history/seismic/waveforms`, { params })
  return data
}

export async function fetchMonitoringSeismicHistoryWave(params) {
  const { data } = await axios.get(`${BASE}/history/seismic/wave`, { params })
  return data
}

export async function fetchMonitoringSeismicHistoryOverview(params) {
  const { data } = await axios.get(`${BASE}/history/seismic/overview`, { params })
  return data
}

export async function fetchMonitoringGnssHistory(params) {
  const { data } = await axios.get(`${BASE}/history/gnss`, { params })
  return data
}