export function buildWetSampleMask(grids, ncols, nrows, threshold = 0.02, padding = 0) {
  const wet = new Uint8Array(ncols * nrows)
  for (const grid of grids || []) {
    if (!grid || grid.length !== wet.length) continue
    for (let index = 0; index < wet.length; index++) {
      if (Number(grid[index]) > threshold) wet[index] = 1
    }
  }

  const pad = Math.max(0, Math.floor(Number(padding) || 0))
  const mask = new Uint8Array(wet)
  if (pad > 0) {
    for (let row = 0; row < nrows; row++) {
      for (let col = 0; col < ncols; col++) {
        if (!wet[row * ncols + col]) continue
        for (let dr = -pad; dr <= pad; dr++) {
          for (let dc = -pad; dc <= pad; dc++) {
            const rr = row + dr
            const cc = col + dc
            if (rr >= 0 && cc >= 0 && rr < nrows && cc < ncols) {
              mask[rr * ncols + cc] = 1
            }
          }
        }
      }
    }
  }

  const indices = []
  for (let index = 0; index < mask.length; index++) {
    if (mask[index]) indices.push(index)
  }
  return { mask, indices, count: indices.length }
}

export function applySampledTerrainCells(terrain, mask, sampledHeights) {
  const values = new Float32Array(terrain)
  let sampleIndex = 0
  let missing = 0
  for (let index = 0; index < mask.length; index++) {
    if (!mask[index]) continue
    const height = Number(sampledHeights[sampleIndex++])
    if (Number.isFinite(height)) {
      values[index] = height
    } else {
      missing += 1
    }
  }
  return { values, missing }
}