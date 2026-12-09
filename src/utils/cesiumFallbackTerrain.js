const HEADER_KEYS = new Set([
  'ncols',
  'nrows',
  'xllcorner',
  'yllcorner',
  'xllcenter',
  'yllcenter',
  'cellsize',
  'nodata_value',
])

export function parseAsciiGrid(text) {
  const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/)
  const header = {}
  if (!lines.length) throw new Error('ASC 内容为空')
  const rows = []
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) continue
    const parts = line.split(/\s+/)
    const key = parts[0].toLowerCase()
    if (!rows.length && HEADER_KEYS.has(key)) {
      if (parts.length < 2) throw new Error(`ASC 头缺少 ${key} 的值`)
      header[key] = Number(parts[1])
      continue
    }
    for (const token of parts) {
      const value = Number(token)
      if (Number.isFinite(value)) rows.push(value)
    }
  }
  const ncols = Math.floor(Number(header.ncols))
  const nrows = Math.floor(Number(header.nrows))
  const cellsize = Number(header.cellsize)
  if (!(ncols > 0 && nrows > 0 && cellsize > 0)) {
    throw new Error('ASC 头缺少有效的 ncols / nrows / cellsize')
  }
  if (rows.length !== ncols * nrows) {
    throw new Error(`ASC 数据量与头部不一致：${rows.length} != ${ncols * nrows}`)
  }
  const xllcorner = Number.isFinite(header.xllcorner)
    ? header.xllcorner
    : header.xllcenter - cellsize / 2
  const yllcorner = Number.isFinite(header.yllcorner)
    ? header.yllcorner
    : header.yllcenter - cellsize / 2
  if (!(Number.isFinite(xllcorner) && Number.isFinite(yllcorner))) {
    throw new Error('ASC 头缺少有效的地理角点')
  }
  const nodata = Number.isFinite(header.nodata_value) ? header.nodata_value : null
  const values = rows.map(value => (nodata !== null && value === nodata ? NaN : value))
  return {
    ncols,
    nrows,
    xllcorner,
    yllcorner,
    cellsize,
    nodata,
    values,
  }
}

export function serializeAsciiGrid({ ncols, nrows, xllcorner, yllcorner, cellsize, values, nodata = -9999 }) {
  const count = Number(ncols) * Number(nrows)
  if (!(ncols > 0 && nrows > 0 && cellsize > 0)) throw new Error('无效的 ASC 网格尺寸')
  if (!values || values.length !== count) throw new Error('ASC 数据量与网格尺寸不一致')
  const lines = [
    `ncols ${Math.floor(ncols)}`,
    `nrows ${Math.floor(nrows)}`,
    `xllcorner ${Number(xllcorner).toFixed(6)}`,
    `yllcorner ${Number(yllcorner).toFixed(6)}`,
    `cellsize ${Number(cellsize).toFixed(6)}`,
    `NODATA_value ${Number(nodata)}`,
  ]
  for (let row = 0; row < nrows; row++) {
    const start = row * ncols
    const rowValues = []
    for (let col = 0; col < ncols; col++) {
      const value = Number(values[start + col])
      rowValues.push(Number.isFinite(value) ? value.toFixed(3) : String(nodata))
    }
    lines.push(rowValues.join(' '))
  }
  return lines.join('\n') + '\n'
}

export function computeDirectionalPadding(spanMaxM, flowAzimuth = null, downstreamExtensionM = null) {
  const span = Math.max(Number(spanMaxM) || 0, 1)
  const upstream = Math.max(1000, 0.5 * span)
  const lateral = Math.max(3000, span)
  let downstream = Math.max(8000, 3.5 * span)
  const requested = Number(downstreamExtensionM)
  if (Number.isFinite(requested) && requested > 0) downstream = requested

  const azimuth = Number(flowAzimuth)
  if (!Number.isFinite(azimuth)) {
    const fallback = Math.max(5000, 1.6 * span)
    return { east: fallback, west: fallback, north: fallback, south: fallback, downstream }
  }
  const rad = (azimuth * Math.PI) / 180
  const dx = Math.sin(rad)
  const dy = Math.cos(rad)
  const floor = 5000
  return {
    east: Math.max(floor, downstream * Math.max(dx, 0) + upstream * Math.max(-dx, 0) + lateral * Math.abs(dy)),
    west: Math.max(floor, downstream * Math.max(-dx, 0) + upstream * Math.max(dx, 0) + lateral * Math.abs(dy)),
    north: Math.max(floor, downstream * Math.max(dy, 0) + upstream * Math.max(-dy, 0) + lateral * Math.abs(dx)),
    south: Math.max(floor, downstream * Math.max(-dy, 0) + upstream * Math.max(dy, 0) + lateral * Math.abs(dx)),
    downstream,
  }
}

export function computeCesiumFallbackPlan(sourceAscOrGrid, options = {}) {
  const grid = typeof sourceAscOrGrid === 'string'
    ? parseAsciiGrid(sourceAscOrGrid)
    : sourceAscOrGrid?.ascText
      ? parseAsciiGrid(sourceAscOrGrid.ascText)
      : sourceAscOrGrid
  if (!grid?.values || !(grid.ncols > 0 && grid.nrows > 0)) throw new Error('缺少有效源区 ASC')

  let minRow = Infinity
  let maxRow = -Infinity
  let minCol = Infinity
  let maxCol = -Infinity
  for (let row = 0; row < grid.nrows; row++) {
    for (let col = 0; col < grid.ncols; col++) {
      const value = Number(grid.values[row * grid.ncols + col])
      if (!(value > 0)) continue
      if (row < minRow) minRow = row
      if (row > maxRow) maxRow = row
      if (col < minCol) minCol = col
      if (col > maxCol) maxCol = col
    }
  }
  if (!Number.isFinite(minRow)) throw new Error('源区 ASC 没有正厚度格点')

  const sourceX0 = grid.xllcorner + minCol * grid.cellsize
  const sourceX1 = grid.xllcorner + (maxCol + 1) * grid.cellsize
  const sourceY0 = grid.yllcorner + (grid.nrows - maxRow - 1) * grid.cellsize
  const sourceY1 = grid.yllcorner + (grid.nrows - minRow) * grid.cellsize
  const sourceWidth = Math.max(grid.cellsize, sourceX1 - sourceX0)
  const sourceHeight = Math.max(grid.cellsize, sourceY1 - sourceY0)
  const spanMax = Math.max(sourceWidth, sourceHeight, grid.cellsize)

  const requestedCell = Number(options.cellSize)
  const cellSize = Math.max(30, Number.isFinite(requestedCell) && requestedCell > 0
    ? requestedCell
    : grid.cellsize)
  const padding = computeDirectionalPadding(
    spanMax,
    options.flowAzimuth,
    options.downstreamExtensionM,
  )
  const maxDomainCells = Math.max(10000, Math.floor(Number(options.maxDomainCells) || 150000))
  const anchorX = grid.xllcorner
  const anchorY = grid.yllcorner
  const snapFloor = (value, base) => base + Math.floor((value - base) / cellSize + 1e-9) * cellSize
  const snapCeil = (value, base) => base + Math.ceil((value - base) / cellSize - 1e-9) * cellSize

  const buildBounds = scale => ({
    x0: snapFloor(sourceX0 - padding.west * scale, anchorX),
    y0: snapFloor(sourceY0 - padding.south * scale, anchorY),
    x1: snapCeil(sourceX1 + padding.east * scale, anchorX),
    y1: snapCeil(sourceY1 + padding.north * scale, anchorY),
  })
  const countOf = bounds => {
    const ncols = Math.max(1, Math.round((bounds.x1 - bounds.x0) / cellSize))
    const nrows = Math.max(1, Math.round((bounds.y1 - bounds.y0) / cellSize))
    return { ncols, nrows, cellCount: ncols * nrows }
  }
  let scale = 1
  let bounds = buildBounds(scale)
  let dimensions = countOf(bounds)
  if (dimensions.cellCount > maxDomainCells) {
    const sourceCells = Math.ceil(sourceWidth / cellSize) * Math.ceil(sourceHeight / cellSize)
    if (sourceCells > maxDomainCells) {
      throw new Error(`源区本身 ${sourceCells} 个格点，已超过计算域上限 ${maxDomainCells}`)
    }
    while (dimensions.cellCount > maxDomainCells && scale > 0.02) {
      scale *= 0.9
      bounds = buildBounds(scale)
      dimensions = countOf(bounds)
    }
    if (dimensions.cellCount > maxDomainCells) {
      throw new Error(`无法在 ${maxDomainCells} 个格点内覆盖源区计算域`)
    }
  }

  return {
    ncols: dimensions.ncols,
    nrows: dimensions.nrows,
    xllcorner: bounds.x0,
    yllcorner: bounds.y0,
    cellsize: cellSize,
    sourceCellsize: grid.cellsize,
    sourceCrsCellsize: grid.cellsize,
    cellCount: dimensions.cellCount,
    source: { x0: sourceX0, y0: sourceY0, x1: sourceX1, y1: sourceY1 },
    domain: bounds,
    padding: {
      east: padding.east * scale,
      west: padding.west * scale,
      north: padding.north * scale,
      south: padding.south * scale,
      downstream: padding.downstream * scale,
      scale,
    },
    maxDomainCells,
  }
}

export function fillMissingHeights(values, nrows, ncols, maxPasses = 16) {
  const rows = Math.floor(Number(nrows))
  const cols = Math.floor(Number(ncols))
  if (!(rows > 0 && cols > 0)) throw new Error('无效的地形网格尺寸')
  if (!values || values.length !== rows * cols) throw new Error('地形采样值与网格尺寸不一致')
  const output = Float64Array.from(values, value => Number.isFinite(Number(value)) ? Number(value) : NaN)
  const missing = () => {
    let count = 0
    for (const value of output) if (!Number.isFinite(value)) count += 1
    return count
  }
  const initialMissing = missing()
  if (initialMissing === output.length) throw new Error('Cesium 地形采样没有得到任何有效高程')
  if (output.length >= 32 && initialMissing / output.length > 0.25) {
    throw new Error(`Cesium 地形有效覆盖率不足：${initialMissing}/${output.length} 个格点为空`)
  }

  for (let pass = 0; pass < maxPasses; pass++) {
    const source = Float64Array.from(output)
    let changed = 0
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const index = row * cols + col
        if (Number.isFinite(source[index])) continue
        let sum = 0
        let count = 0
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue
            const nr = row + dr
            const nc = col + dc
            if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue
            const value = source[nr * cols + nc]
            if (!Number.isFinite(value)) continue
            sum += value
            count += 1
          }
        }
        if (count) {
          output[index] = sum / count
          changed += 1
        }
      }
    }
    if (!changed) break
  }

  let lastValid = NaN
  for (let index = 0; index < output.length; index++) {
    if (Number.isFinite(output[index])) lastValid = output[index]
    else if (Number.isFinite(lastValid)) output[index] = lastValid
  }
  let nextValid = NaN
  for (let index = output.length - 1; index >= 0; index--) {
    if (Number.isFinite(output[index])) nextValid = output[index]
    else if (Number.isFinite(nextValid)) output[index] = nextValid
  }
  if (missing()) throw new Error('Cesium 地形空洞无法自动补齐')
  return Array.from(output)
}