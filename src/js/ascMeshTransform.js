export function buildAscMeshTransform(centerLon, centerLat, terrainMin) {
  return {
    position: [centerLon, centerLat, terrainMin],
    rotation: [90, 0, 0],
    scale: [1, 1, 1],
  }
}