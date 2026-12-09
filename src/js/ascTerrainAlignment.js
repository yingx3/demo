function sampleGrid(grid, cols, rows, x, y) {
  const x0 = Math.max(0, Math.min(cols - 1, Math.floor(x)))
  const y0 = Math.max(0, Math.min(rows - 1, Math.floor(y)))
  const x1 = Math.min(cols - 1, x0 + 1)
  const y1 = Math.min(rows - 1, y0 + 1)
  const tx = Math.min(1, Math.max(0, x - x0))
  const ty = Math.min(1, Math.max(0, y - y0))
  const v00 = grid[y0 * cols + x0]
  const v10 = grid[y0 * cols + x1]
  const v01 = grid[y1 * cols + x0]
  const v11 = grid[y1 * cols + x1]
  return (v00 * (1 - tx) + v10 * tx) * (1 - ty) +
    (v01 * (1 - tx) + v11 * tx) * ty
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