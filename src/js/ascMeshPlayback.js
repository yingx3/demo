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