export function normalizeRasterValues(values, min, max) {
  const output = new Float32Array(values?.length || 0)
  const low = Number(min)
  const high = Number(max)
  const span = high - low
  for (let index = 0; index < output.length; index++) {
    const value = Number(values[index])
    if (!Number.isFinite(value)) continue
    output[index] = span > 1e-6
      ? Math.min(1, Math.max(0, (value - low) / span))
      : 0
  }
  return output
}
function finiteNumber(value, label) {
  const number = Number(value)
  if (!Number.isFinite(number)) {
    throw new Error(`ASC volume requires a finite ${label}`)
  }
  return number
}

function joinUrl(base, name) {
  return String(base).replace(/\/$/, '') + '/' + encodeURIComponent(name)
}

export function buildAscVolumeModel(result, options = {}) {
  if (!result || typeof result !== 'object') {
    throw new Error('ASC volume result is required')
  }
  if (!result.terrainAsc) {
    throw new Error('ASC volume terrain ASC is required')
  }

  const meta = result.meta || {}
  const ncols = finiteNumber(meta.ncols, 'ncols')
  const nrows = finiteNumber(meta.nrows, 'nrows')
  const cellsize = finiteNumber(meta.cellsize, 'cellsize')
  const globalMax = Math.max(0, finiteNumber(meta.globalMax, 'globalMax'))
  const terrainMin = finiteNumber(meta.terrainMin, 'terrainMin')
  const terrainMax = finiteNumber(meta.terrainMax, 'terrainMax')
  const volumeMin = Number.isFinite(Number(meta.volumeMin))
    ? Number(meta.volumeMin)
    : terrainMin
  const volumeMax = Number.isFinite(Number(meta.volumeMax))
    ? Number(meta.volumeMax)
    : terrainMax + globalMax
  const verticalSpan = volumeMax - volumeMin
  if (!(verticalSpan > 0)) {
    throw new Error('ASC volume range must be greater than zero')
  }
  if (!(ncols > 0 && nrows > 0 && cellsize > 0)) {
    throw new Error('ASC volume grid dimensions are invalid')
  }

  const maxDimension = Math.max(2, Number(options.maxDimension) || 512)
  const scale = Math.max(1, Math.max(ncols, nrows) / maxDimension)
  const width = Math.max(2, Math.round(ncols / scale))
  const height = Math.max(2, Math.round(nrows / scale))
  const frameFiles = Array.isArray(result.frameFiles) ? result.frameFiles : []
  if (!frameFiles.length || !result.ascBase) {
    throw new Error('ASC volume frames are required')
  }

  const bbox = Array.isArray(result.bbox) ? result.bbox.map(Number) : []
  if (bbox.length !== 4 || !bbox.every(Number.isFinite)) {
    throw new Error('ASC volume bbox is required')
  }
  const frameLabels = Array.isArray(meta.frameLabels)
    ? meta.frameLabels.map(Number).filter(Number.isFinite)
    : []

  return {
    ncols,
    nrows,
    cellsize,
    width,
    height,
    textureScale: scale,
    globalMax,
    terrainMin,
    terrainMax,
    volumeMin,
    volumeMax,
    verticalSpan,
    widthMeters: ncols * cellsize,
    heightMeters: nrows * cellsize,
    centerLon: finiteNumber(meta.centerLon, 'centerLon'),
    centerLat: finiteNumber(meta.centerLat, 'centerLat'),
    bbox,
    terrainUrl: result.terrainAsc,
    frameFiles,
    frameLabels,
    frameUrls: frameFiles.map(name => joinUrl(result.ascBase, name)),
  }
}
