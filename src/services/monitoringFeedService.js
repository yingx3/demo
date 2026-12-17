import axios from 'axios'

const BASE = '/node/monitoring-feed'

export async function fetchMonitoringWeather() {
  const { data } = await axios.get(`${BASE}/weather`)
  return data
}

export async function fetchMonitoringSeismic() {
  const { data } = await axios.get(`${BASE}/seismic`)
  return data
}

export async function fetchMonitoringSeismicWave(file, max = 4000) {
  const { data } = await axios.get(`${BASE}/seismic/wave`, {
    params: { file, max },
  })
  return data
}

export async function fetchMonitoringGnss() {
  const { data } = await axios.get(`${BASE}/gnss`)
  return data
}
export async function predictMonitoringSeismic(file) {
  const { data } = await axios.post(`${BASE}/seismic/predict`, { file })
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

export async function fetchMonitoringGnssHistory(params) {
  const { data } = await axios.get(`${BASE}/history/gnss`, { params })
  return data
}