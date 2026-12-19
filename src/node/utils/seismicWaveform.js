/**
 * Largest-Triangle-Three-Buckets (LTTB) waveform decimation.
 * Input and output points are [timestampMs, voltageMv] pairs.
 */
export function lttbDecimate(points, threshold) {
  if (!Array.isArray(points) || points.length <= threshold) return points
  if (!Number.isFinite(threshold) || threshold < 3) return points.slice()
  if (points.length < 3) return points.slice()

  const target = Math.floor(threshold)
  const sampled = [points[0]]
  const bucketSize = (points.length - 2) / (target - 2)
  let previousIndex = 0

  for (let bucket = 0; bucket < target - 2; bucket += 1) {
    const averageStart = Math.floor((bucket + 1) * bucketSize) + 1
    const averageEnd = Math.min(Math.floor((bucket + 2) * bucketSize) + 1, points.length)
    let averageX = 0
    let averageY = 0
    let averageCount = 0
    for (let i = averageStart; i < averageEnd; i += 1) {
      const point = points[i]
      if (!Array.isArray(point)) continue
      const x = Number(point[0])
      const y = Number(point[1])
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      averageX += x
      averageY += y
      averageCount += 1
    }
    if (averageCount === 0) {
      const fallback = points[Math.min(points.length - 1, averageStart)]
      averageX = Number(fallback?.[0] ?? 0)
      averageY = Number(fallback?.[1] ?? 0)
    } else {
      averageX /= averageCount
      averageY /= averageCount
    }

    const rangeStart = Math.floor(bucket * bucketSize) + 1
    const rangeEnd = Math.min(Math.floor((bucket + 1) * bucketSize) + 1, points.length)
    const anchor = points[previousIndex]
    const anchorX = Number(anchor?.[0] ?? 0)
    const anchorY = Number(anchor?.[1] ?? 0)

    let maxArea = -1
    let selectedIndex = Math.min(points.length - 1, Math.max(rangeStart, previousIndex + 1))
    for (let i = rangeStart; i < rangeEnd; i += 1) {
      const point = points[i]
      if (!Array.isArray(point)) continue
      const x = Number(point[0])
      const y = Number(point[1])
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      const area = Math.abs((anchorX - averageX) * (y - anchorY) - (anchorX - x) * (averageY - anchorY)) * 0.5
      if (area > maxArea) {
        maxArea = area
        selectedIndex = i
      }
    }
    sampled.push(points[selectedIndex])
    previousIndex = selectedIndex
  }

  sampled.push(points[points.length - 1])
  return sampled
}
