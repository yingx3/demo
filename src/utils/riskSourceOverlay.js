export function extractRiskSourceLineStrings(geometry) {
  if (!geometry || typeof geometry !== 'object') return []
  if (geometry.type === 'LineString') {
    return Array.isArray(geometry.coordinates) && geometry.coordinates.length >= 2
      ? [geometry.coordinates]
      : []
  }
  if (geometry.type === 'MultiLineString') {
    return Array.isArray(geometry.coordinates)
      ? geometry.coordinates.filter(line => Array.isArray(line) && line.length >= 2)
      : []
  }
  if (geometry.type === 'GeometryCollection' && Array.isArray(geometry.geometries)) {
    return geometry.geometries.flatMap(extractRiskSourceLineStrings)
  }
  return []
}

export function riskSourceOverlayPriority(layerId) {
  const id = Number(layerId)
  if (id === 61032) return 3
  if (id === 61031) return 2
  return 1
}
