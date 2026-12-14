function sampleGrid(grid, cols, rows, x, y) {
  const x0 = Math.max(0, Math.min(cols - 1, Math.floor(x)))
  const y0 = Math.max(0, Math.min(rows - 1, Math.floor(y)))
  const x1 = Math.min(cols - 1, x0 + 1)
  const y1 = Math.min(rows - 1, y0 + 1)
  const tx = Math.min(1, Math.max(0, x - x0))
  const ty = Math.min(1, Math.max(0, y - y0))
  const samples = [
    [grid[y0 * cols + x0], (1 - tx) * (1 - ty)],
    [grid[y0 * cols + x1], tx * (1 - ty)],
    [grid[y1 * cols + x0], (1 - tx) * ty],
    [grid[y1 * cols + x1], tx * ty],
  ]
  let sum = 0
  let weight = 0
  for (const [value, w] of samples) {
    if (!(w > 0) || !Number.isFinite(value)) continue
    sum += value * w
    weight += w
  }
  return weight > 0 ? sum / weight : NaN
}

export function applyBilinearCorrection(
  terrain,
  ncols,
  nrows,
  correction,
  correctionCols,
  correctionRows,
) {
  if (!(ncols > 0 && nrows > 0 && correctionCols > 1 && correctionRows > 1)) {
    throw new Error('terrain correction grid is invalid')
  }
  const out = new Float32Array(ncols * nrows)
  for (let r = 0; r < nrows; r++) {
    const gy = nrows > 1 ? (r / (nrows - 1)) * (correctionRows - 1) : 0
    for (let c = 0; c < ncols; c++) {
      const gx = ncols > 1 ? (c / (ncols - 1)) * (correctionCols - 1) : 0
      const delta = sampleGrid(correction, correctionCols, correctionRows, gx, gy)
      out[r * ncols + c] = terrain[r * ncols + c] + delta
    }
  }
  return out
}
export function mergeTerrainWithSampledGrid(
  terrain,
  ncols,
  nrows,
  sampledHeights,
  sampleCols,
  sampleRows,
) {
  if (!(ncols > 0 && nrows > 0 && sampleCols > 1 && sampleRows > 1)) {
    throw new Error('sampled terrain grid is invalid')
  }
  const sampleCount = sampleCols * sampleRows
  if (!sampledHeights || sampledHeights.length !== sampleCount) {
    throw new Error('sampled terrain heights do not match the sample grid')
  }

  const sampledGrid = new Float32Array(sampleCount)
  const correctionGrid = new Float32Array(sampleCount)
  let correctionSum = 0
  let correctionCount = 0

  for (let row = 0; row < sampleRows; row++) {
    const gy = (row / (sampleRows - 1)) * (nrows - 1)
    for (let col = 0; col < sampleCols; col++) {
      const gx = (col / (sampleCols - 1)) * (ncols - 1)
      const index = row * sampleCols + col
      const sampled = Number(sampledHeights[index])
      const source = sampleGrid(terrain, ncols, nrows, gx, gy)
      sampledGrid[index] = Number.isFinite(sampled) ? sampled : NaN
      if (Number.isFinite(sampled) && Number.isFinite(source)) {
        const delta = sampled - source
        correctionGrid[index] = delta
        correctionSum += delta
        correctionCount += 1
      } else {
        correctionGrid[index] = NaN
      }
    }
  }

  const fallbackCorrection = correctionCount ? correctionSum / correctionCount : 0
  for (let index = 0; index < correctionGrid.length; index++) {
    if (!Number.isFinite(correctionGrid[index])) correctionGrid[index] = fallbackCorrection
  }

  const output = new Float32Array(ncols * nrows)
  for (let row = 0; row < nrows; row++) {
    const gy = nrows > 1 ? (row / (nrows - 1)) * (sampleRows - 1) : 0
    for (let col = 0; col < ncols; col++) {
      const gx = ncols > 1 ? (col / (ncols - 1)) * (sampleCols - 1) : 0
      const index = row * ncols + col
      const source = Number(terrain[index])
      const correction = sampleGrid(correctionGrid, sampleCols, sampleRows, gx, gy)
      const sampled = sampleGrid(sampledGrid, sampleCols, sampleRows, gx, gy)
      output[index] = Number.isFinite(source) ? source + correction : sampled
    }
  }
  return output
}