export function buildDynamicsRenderResult(source = {}) {
  return {
    status: 'ok',
    outputBase: source.outputBase,
    ascBase: source.ascBase,
    terrainAsc: source.terrainAsc,
    frameFiles: source.frameFiles,
    frameCount: source.frameCount,
    bbox: source.bbox,
    meta: source.meta,
  }
}