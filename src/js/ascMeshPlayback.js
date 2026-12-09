export function resolveAscMeshPlayback(elapsedMs, frameCount, frameDurationMs) {
  const count = Math.max(0, Math.floor(Number(frameCount) || 0))
  if (!count) return { currentIndex: -1, finished: false, ambientTime: 0 }
  const duration = Math.max(1, Number(frameDurationMs) || 1)
  const elapsed = Math.max(0, Number(elapsedMs) || 0)
  const lastIndex = count - 1
  const framePosition = elapsed / duration
  if (framePosition >= lastIndex) {
    return {
      currentIndex: lastIndex,
      finished: true,
      ambientTime: Math.max(0, elapsed - lastIndex * duration),
    }
  }
  return {
    currentIndex: Math.floor(framePosition),
    finished: false,
    ambientTime: 0,
  }
}
export function interpolateDepthFrames(first, second, ratio) {
  const length = Math.min(first?.length || 0, second?.length || 0)
  const p = Math.min(1, Math.max(0, Number(ratio) || 0))
  const output = new Float32Array(length)
  for (let index = 0; index < length; index++) {
    output[index] = first[index] * (1 - p) + second[index] * p
  }
  return output
}

export function buildAscMeshDisplayGrids(grids, transitionSteps = 0) {
  if (!Array.isArray(grids) || !grids.length) return []
  const steps = Math.max(0, Math.min(2, Math.floor(Number(transitionSteps) || 0)))
  const output = [grids[0]]
  for (let index = 0; index < grids.length - 1; index++) {
    const first = grids[index]
    const second = grids[index + 1]
    for (let step = 1; step <= steps; step++) {
      const ratio = step / (steps + 1)
      output.push({
        ncols: first.ncols,
        nrows: first.nrows,
        values: interpolateDepthFrames(first.values, second.values, ratio),
      })
    }
    output.push(second)
  }
  return output
}
export function resolveAscMeshFrame(elapsedMs, frameCount, frameDurationMs) {
  const count = Math.max(0, Math.floor(Number(frameCount) || 0))
  if (!count) return { currentIndex: -1, nextIndex: -1, blend: 0 }
  const duration = Math.max(1, Number(frameDurationMs) || 1)
  const position = Math.max(0, Number(elapsedMs) || 0) / duration
  const currentIndex = Math.floor(position) % count
  const nextIndex = count > 1 ? (currentIndex + 1) % count : currentIndex
  const blend = count > 1 ? position - Math.floor(position) : 0
  return { currentIndex, nextIndex, blend }
}