export function localNorthSouthCoordinate(row, cellsize, nrows) {
  return row * cellsize - (nrows * cellsize) / 2
}

function cornerValue(cells, row, col, ncols, nrows, requireFinite = false) {
  let sum = 0
  let count = 0
  let invalid = false
  for (let r = row - 1; r <= row; r++) {
    for (let c = col - 1; c <= col; c++) {
      if (r < 0 || c < 0 || r >= nrows || c >= ncols) continue
      const value = Number(cells[r * ncols + c])
      if (!Number.isFinite(value)) {
        invalid = true
        continue
      }
      sum += value
      count += 1
    }
  }
  if (requireFinite && invalid) return { value: NaN, valid: false }
  return { value: count ? sum / count : 0, valid: count > 0 && !invalid }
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

function cleanWetMask(initial, ncols, nrows, minWetCells) {
  const output = new Uint8Array(initial.length)
  const visited = new Uint8Array(initial.length)
  const minCells = Math.max(1, Math.floor(Number(minWetCells) || 1))
  const queueX = new Int32Array(initial.length)
  const queueY = new Int32Array(initial.length)

  for (let row = 0; row < nrows; row++) {
    for (let col = 0; col < ncols; col++) {
      const start = row * ncols + col
      if (!initial[start] || visited[start]) continue
      let head = 0
      let tail = 0
      queueX[tail] = col
      queueY[tail] = row
      tail += 1
      visited[start] = 1
      const component = []
      while (head < tail) {
        const x = queueX[head]
        const y = queueY[head]
        head += 1
        const index = y * ncols + x
        component.push(index)
        const neighbors = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || ny < 0 || nx >= ncols || ny >= nrows) continue
          const neighborIndex = ny * ncols + nx
          if (!initial[neighborIndex] || visited[neighborIndex]) continue
          visited[neighborIndex] = 1
          queueX[tail] = nx
          queueY[tail] = ny
          tail += 1
        }
      }
      if (component.length >= minCells) {
        for (const index of component) output[index] = 1
      }
    }
  }
  return output
}

function externalDryMask(wet, ncols, nrows) {
  const external = new Uint8Array(wet.length)
  const queue = []
  const push = index => {
    if (external[index] || wet[index]) return
    external[index] = 1
    queue.push(index)
  }
  for (let col = 0; col < ncols; col++) {
    push(col)
    push((nrows - 1) * ncols + col)
  }
  for (let row = 1; row < nrows - 1; row++) {
    push(row * ncols)
    push(row * ncols + ncols - 1)
  }
  for (let head = 0; head < queue.length; head++) {
    const index = queue[head]
    const row = Math.floor(index / ncols)
    const col = index % ncols
    if (col > 0) push(index - 1)
    if (col + 1 < ncols) push(index + 1)
    if (row > 0) push(index - ncols)
    if (row + 1 < nrows) push(index + ncols)
  }
  return external
}

export function buildAscMeshGeometry({
  terrain,
  depth,
  ncols,
  nrows,
  cellsize,
  terrainMin,
  globalMax,
  verticalExaggeration = 1,
  threshold = 0.01,
  minWetCells = 4,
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
  const verticalScale = Math.max(0.1, Number(verticalExaggeration) || 1)

  const initialWet = new Uint8Array(ncols * nrows)
  for (let index = 0; index < initialWet.length; index++) {
    const terrainValue = Number(terrain[index])
    const depthValue = Number(depth[index])
    initialWet[index] = Number.isFinite(terrainValue) && Number.isFinite(depthValue) && depthValue > threshold ? 1 : 0
  }
  const wetCells = cleanWetMask(initialWet, ncols, nrows, minWetCells)
  const externalDry = externalDryMask(wetCells, ncols, nrows)

  const cornerCount = (nrows + 1) * (ncols + 1)
  const corners = new Array(cornerCount)
  for (let r = 0; r <= nrows; r++) {
    for (let c = 0; c <= ncols; c++) {
      const terrainCorner = cornerValue(terrain, r, c, ncols, nrows, true)
      const depthCorner = cornerValue(depth, r, c, ncols, nrows, false)
      const index = r * (ncols + 1) + c
      corners[index] = {
        x: c * cellsize - width / 2,
        z: localNorthSouthCoordinate(r, cellsize, nrows),
        bottomY: terrainCorner.value - terrainMin,
        topY: terrainCorner.value - terrainMin + depthCorner.value * verticalScale,
        depthNorm: Math.min(1, Math.max(0, depthCorner.value / safeMax)),
        valid: terrainCorner.valid && Number.isFinite(terrainCorner.value),
      }
    }
  }

  const addTriangle = (a, b, c, hint = null) => {
    if (!a || !b || !c || !a.valid || !b.valid || !c.valid) return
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

  const topPoint = corner => corner.valid
    ? { x: corner.x, y: corner.topY, z: corner.z, depthNorm: corner.depthNorm, valid: true }
    : null
  const bottomPoint = corner => corner.valid
    ? { x: corner.x, y: corner.bottomY, z: corner.z, depthNorm: corner.depthNorm * 0.35, valid: true }
    : null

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
        const outside = nr < 0 || nc < 0 || nr >= nrows || nc >= ncols
        const neighborIndex = outside ? -1 : nr * ncols + nc
        const shouldBuildSide = outside || (!wetCells[neighborIndex] && externalDry[neighborIndex])
        if (!shouldBuildSide) continue
        const [e0, e1] = neighbor.edge
        addTriangle(topPoint(e0), bottomPoint(e0), bottomPoint(e1), neighbor.hint)
        addTriangle(topPoint(e0), bottomPoint(e1), topPoint(e1), neighbor.hint)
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