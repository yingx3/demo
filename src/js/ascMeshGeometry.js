export function localNorthSouthCoordinate(row, cellsize, nrows) {
  return row * cellsize - (nrows * cellsize) / 2
}
function cornerValue(cells, row, col, ncols, nrows) {
  let sum = 0
  let count = 0
  for (let r = row - 1; r <= row; r++) {
    for (let c = col - 1; c <= col; c++) {
      if (r < 0 || c < 0 || r >= nrows || c >= ncols) continue
      sum += Number(cells[r * ncols + c]) || 0
      count += 1
    }
  }
  return count ? sum / count : 0
}

function subtract(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function normalized(value) {
  const length = Math.hypot(value[0], value[1], value[2])
  if (!(length > 1e-9)) return [0, 1, 0]
  return [value[0] / length, value[1] / length, value[2] / length]
}

export function buildAscMeshGeometry({
  terrain,
  depth,
  ncols,
  nrows,
  cellsize,
  terrainMin,
  globalMax,
  verticalExaggeration = 3,
  threshold = 0.01,
}) {
  if (!(ncols > 0 && nrows > 0 && cellsize > 0)) {
    throw new Error('ASC mesh grid is invalid')
  }
  if (terrain?.length !== ncols * nrows || depth?.length !== ncols * nrows) {
    throw new Error('ASC mesh arrays do not match the grid dimensions')
  }

  const positions = []
  const normals = []
  const depths = []
  const width = ncols * cellsize
  const height = nrows * cellsize
  const safeMax = Math.max(Number(globalMax) || 0, 1e-6)
  const verticalScale = Math.max(1, Number(verticalExaggeration) || 1)
  const cornerCount = (nrows + 1) * (ncols + 1)
  const corners = new Array(cornerCount)
  const wetCells = new Uint8Array(ncols * nrows)

  for (let r = 0; r < nrows; r++) {
    for (let c = 0; c < ncols; c++) {
      wetCells[r * ncols + c] = depth[r * ncols + c] > threshold ? 1 : 0
    }
  }

  for (let r = 0; r <= nrows; r++) {
    for (let c = 0; c <= ncols; c++) {
      const terrainY = cornerValue(terrain, r, c, ncols, nrows)
      const depthValue = cornerValue(depth, r, c, ncols, nrows)
      const index = r * (ncols + 1) + c
      corners[index] = {
        x: c * cellsize - width / 2,
        z: localNorthSouthCoordinate(r, cellsize, nrows),
        bottomY: terrainY - terrainMin,
        topY: terrainY - terrainMin + depthValue * verticalScale,
        depthNorm: Math.min(1, Math.max(0, depthValue / safeMax)),
        wet: depthValue > threshold,
      }
    }
  }

  const addTriangle = (a, b, c, hint = null) => {
    let normal = [
      (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y),
      (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z),
      (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x),
    ]
    const length = Math.hypot(normal[0], normal[1], normal[2])
    if (!(length > 1e-9)) return
    normal = normalized(normal)
    if (hint && dot(normal, hint) < 0) normal = [-normal[0], -normal[1], -normal[2]]
    if (!hint && normal[1] < 0) normal = [-normal[0], -normal[1], -normal[2]]
    for (const point of [a, b, c]) {
      positions.push(point.x, point.y, point.z)
      normals.push(normal[0], normal[1], normal[2])
      depths.push(point.depthNorm)
    }
  }

  const topPoint = corner => ({ x: corner.x, y: corner.topY, z: corner.z, depthNorm: corner.depthNorm })
  const bottomPoint = corner => ({ x: corner.x, y: corner.bottomY, z: corner.z, depthNorm: corner.depthNorm * 0.35 })

  for (let r = 0; r < nrows; r++) {
    for (let c = 0; c < ncols; c++) {
      if (!wetCells[r * ncols + c]) continue
      const a = corners[r * (ncols + 1) + c]
      const b = corners[r * (ncols + 1) + c + 1]
      const c1 = corners[(r + 1) * (ncols + 1) + c + 1]
      const d = corners[(r + 1) * (ncols + 1) + c]
      addTriangle(topPoint(a), topPoint(b), topPoint(c1), [0, 1, 0])
      addTriangle(topPoint(a), topPoint(c1), topPoint(d), [0, 1, 0])

      const neighbors = [
        { dr: -1, dc: 0, edge: [a, b], hint: [0, 0, -1] },
        { dr: 1, dc: 0, edge: [d, c1], hint: [0, 0, 1] },
        { dr: 0, dc: -1, edge: [a, d], hint: [-1, 0, 0] },
        { dr: 0, dc: 1, edge: [b, c1], hint: [1, 0, 0] },
      ]
      for (const neighbor of neighbors) {
        const nr = r + neighbor.dr
        const nc = c + neighbor.dc
        const dryNeighbor = nr < 0 || nc < 0 || nr >= nrows || nc >= ncols ||
          !wetCells[nr * ncols + nc]
        if (!dryNeighbor) continue
        const [e0, e1] = neighbor.edge
        const t0 = topPoint(e0)
        const t1 = topPoint(e1)
        const b0 = bottomPoint(e0)
        const b1 = bottomPoint(e1)
        addTriangle(t0, b0, b1, neighbor.hint)
        addTriangle(t0, b1, t1, neighbor.hint)
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    depths: new Float32Array(depths),
    triangleCount: positions.length / 9,
    wetCellCount: wetCells.reduce((sum, value) => sum + value, 0),
    localWidth: width,
    localHeight: height,
  }
}