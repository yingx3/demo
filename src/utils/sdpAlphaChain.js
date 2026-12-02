export function buildSdpAlphaSdpParams({ iceContent = '0.2', name = '' } = {}) {
  const parsedIce = Number(iceContent)
  return {
    ice_content: Number.isFinite(parsedIce) ? parsedIce : 0.2,
    name: String(name || '').trim(),
  }
}

export function validateSdpAlphaChainInputs({ zFile = null } = {}) {
  if (!zFile) {
    return '请上传地形高程 z.asc，全过程模拟需要真实地形'
  }
  return ''
}

export function buildSdpAlphaRunPayload({ jobId, timeStep, duration, name = '', thicknessRatio }) {
  return {
    jobId,
    timeStep,
    duration,
    name: String(name || '').trim(),
    sourceThicknessRatio: thicknessRatio,
  }
}
