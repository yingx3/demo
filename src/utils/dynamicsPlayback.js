export function clampPlaybackFrameIndex(index, frameCount) {
  const count = Math.max(0, Math.floor(Number(frameCount) || 0))
  if (!count) return 0
  const value = Math.floor(Number(index) || 0)
  return Math.max(0, Math.min(count - 1, value))
}

export function logicalToDisplayFrame(logicalIndex, frameCount, transitionSteps = 0) {
  const count = Math.max(0, Math.floor(Number(frameCount) || 0))
  if (!count) return 0
  const steps = Math.max(0, Math.floor(Number(transitionSteps) || 0))
  return clampPlaybackFrameIndex(logicalIndex, count) * (steps + 1)
}

export function playbackEndDisplayIndex(frameCount, transitionSteps = 0) {
  const count = Math.max(0, Math.floor(Number(frameCount) || 0))
  if (!count) return 0
  return logicalToDisplayFrame(count - 1, count, transitionSteps)
}

export function displayToLogicalFrame(displayIndex, frameCount, transitionSteps = 0) {
  const count = Math.max(0, Math.floor(Number(frameCount) || 0))
  if (!count) return 0
  const steps = Math.max(0, Math.floor(Number(transitionSteps) || 0))
  const end = playbackEndDisplayIndex(count, steps)
  const safeDisplay = Math.max(0, Math.min(end, Math.floor(Number(displayIndex) || 0)))
  return Math.min(count - 1, Math.floor(safeDisplay / (steps + 1)))
}

export function resolvePlaybackDisplayStep(elapsedMs, startDisplayIndex, maxDisplayIndex, stepDurationMs) {
  const start = Math.max(0, Math.floor(Number(startDisplayIndex) || 0))
  const end = Math.max(start, Math.floor(Number(maxDisplayIndex) || 0))
  const duration = Math.max(1, Number(stepDurationMs) || 1)
  const elapsed = Math.max(0, Number(elapsedMs) || 0)
  const stepOffset = Math.floor(elapsed / duration)
  const displayIndex = Math.min(end, start + stepOffset)
  return { displayIndex, ended: displayIndex >= end }
}