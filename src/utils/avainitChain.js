export const AVAINIT_MODE_LABELS = {
  1: '顺层滑移',
  2: '反倾',
  3: '楔形',
}

const PRO_PARAM_KEYS = [
  'bed',
  'nn',
  'dx',
  'dy',
  'rous',
  'rouf',
  'interval',
  'Tmax',
  'depthScale',
]

export function buildAvainitRequest(mode, form, options = {}) {
  const payload = {
    ...(form || {}),
    mode: Number(mode),
    polygon: Array.isArray(options.polygon) ? options.polygon : [],
    source_ratio: options.sourceRatio ?? '100',
  }
  const terrain = options.terrain
  if (terrain && Number.isFinite(Number(terrain.azimuth))) {
    payload.flow_azimuth = Number(terrain.azimuth)
    payload.dem_slope = Number(terrain.slope || 0)
  }
  return payload
}

export function validateAvainitChainInputs({ polygon = [], form = null, demFile = null, reuseProJobId = '' } = {}) {
  if (!Array.isArray(polygon) || polygon.length < 3) {
    return '请先在地图上绘制源区（至少 3 个顶点）'
  }
  if (!form || typeof form !== 'object') {
    return '请选择有效的破坏模式'
  }
  if (!demFile && !String(reuseProJobId || '').trim()) {
    return '请上传地形 DEM（.tif/.tiff/.asc/.txt），全过程模拟需要真实地形'
  }
  return ''
}

export function buildAvainitChainProParams(form = {}) {
  return Object.fromEntries(PRO_PARAM_KEYS.map(key => [key, form[key]]))
}
