const DEBRIS_COLORS = ['#8C785A', '#A08250', '#8C6437', '#6E4623', '#462814']
const LAKE_COLORS = ['#5B9C84', '#41836B', '#286249', '#1C4B3A', '#10352A']
const FLOOD_COLORS = ['#4F9A82', '#347D66', '#24624C', '#174A38', '#0D3126']

function clamp01(value) {
  return Math.min(1, Math.max(0, Number(value)))
}

function smoothstep(value) {
  const t = clamp01(value)
  return t * t * (3 - 2 * t)
}

function parseChannel(value) {
  const channel = parseInt(value, 16)
  return Number.isFinite(channel) ? channel / 255 : 0
}

function colorToRgb(value) {
  if (Array.isArray(value)) {
    return value.slice(0, 3).map(clamp01)
  }
  const text = String(value || '').trim()
  const match = text.match(/^#?([0-9a-f]{6})$/i)
  if (!match) return [0, 0, 0]
  const hex = match[1]
  return [parseChannel(hex.slice(0, 2)), parseChannel(hex.slice(2, 4)), parseChannel(hex.slice(4, 6))]
}

function channelToHex(value) {
  return Math.round(clamp01(value) * 255).toString(16).padStart(2, '0').toUpperCase()
}

export function rgbToCss(rgb) {
  return '#' + rgb.map(channelToHex).join('')
}

export function normalizePalette(palette) {
  if (!Array.isArray(palette) || palette.length < 2) {
    throw new Error('ASC palette requires at least two colors')
  }
  return palette.map(colorToRgb)
}

export function interpolatePalette(first, second, ratio) {
  const firstRgb = normalizePalette(first)
  const secondRgb = normalizePalette(second)
  if (firstRgb.length !== secondRgb.length) {
    throw new Error('ASC palettes must have the same number of colors')
  }
  const t = clamp01(ratio)
  return firstRgb.map((color, index) => color.map((channel, channelIndex) => (
    channel + (secondRgb[index][channelIndex] - channel) * t
  )))
}

export function normalizePaletteInfo(source, frameTime = null) {
  if (!source) return null
  const sourceObject = Array.isArray(source) ? { colors: source } : source
  const rgb = normalizePalette(sourceObject.rgb || sourceObject.colors || sourceObject)
  return {
    ...sourceObject,
    frameTime: frameTime != null && Number.isFinite(Number(frameTime))
      ? Number(frameTime)
      : (sourceObject.frameTime != null && Number.isFinite(Number(sourceObject.frameTime))
          ? Number(sourceObject.frameTime)
          : null),
    rgb,
    colors: Array.isArray(sourceObject.colors) ? sourceObject.colors : rgb.map(rgbToCss),
  }
}

export function interpolatePaletteInfo(first, second, ratio) {
  const firstInfo = normalizePaletteInfo(first)
  const secondInfo = normalizePaletteInfo(second)
  if (!firstInfo) return secondInfo
  if (!secondInfo) return firstInfo
  const t = clamp01(ratio)
  const rgb = interpolatePalette(firstInfo.rgb, secondInfo.rgb, t)
  const firstTime = Number(firstInfo.frameTime)
  const secondTime = Number(secondInfo.frameTime)
  const frameTime = Number.isFinite(firstTime) && Number.isFinite(secondTime)
    ? firstTime + (secondTime - firstTime) * t
    : firstInfo.frameTime ?? secondInfo.frameTime
  return {
    ...firstInfo,
    phase: t < 0.5 ? firstInfo.phase : secondInfo.phase,
    title: t < 0.5 ? firstInfo.title : secondInfo.title,
    frameTime,
    rgb,
    colors: rgb.map(rgbToCss),
  }
}

const DEBRIS_PALETTE = Object.freeze(DEBRIS_COLORS)
const LAKE_PALETTE = Object.freeze(LAKE_COLORS)
const FLOOD_PALETTE = Object.freeze(FLOOD_COLORS)

function paletteResult(phase, title, colors) {
  return {
    phase,
    title,
    unit: 'm',
    colors: [...colors],
    rgb: normalizePalette(colors),
  }
}

function interpolatedColors(first, second, ratio) {
  return interpolatePalette(first, second, ratio).map(rgbToCss)
}

export function kuijuePaletteForTime(frameTime) {
  const time = Number(frameTime)
  if (!Number.isFinite(time) || time <= 10) {
    return paletteResult('debris', '泥石流层厚度', DEBRIS_COLORS)
  }
  if (time < 25) {
    const ratio = smoothstep((time - 10) / 15)
    return paletteResult(
      'transition',
      '泥石流—堰塞湖过渡水深',
      interpolatedColors(DEBRIS_COLORS, LAKE_COLORS, ratio),
    )
  }
  if (time <= 255) {
    return paletteResult('lake', '堰塞湖水深', LAKE_COLORS)
  }
  if (time < 266) {
    const ratio = smoothstep((time - 255) / 11)
    return paletteResult(
      'transition-flood',
      '堰塞湖—溃决洪水过渡水深',
      interpolatedColors(LAKE_COLORS, FLOOD_COLORS, ratio),
    )
  }
  return paletteResult('flood', '溃决洪水水深', FLOOD_COLORS)
}

export function kuijueNotchedPaletteForTime(frameTime) {
  const time = Number(frameTime)
  // 前 30 帧（1~120 秒）与未开槽工况完全一致，配色和图例也沿用原场景。
  if (!Number.isFinite(time) || time <= 120) {
    return kuijuePaletteForTime(time)
  }
  if (time < 150) {
    const ratio = smoothstep((time - 120) / 30)
    return paletteResult(
      'notch-transition',
      '开槽泄流过渡水深',
      interpolatedColors(LAKE_COLORS, FLOOD_COLORS, ratio),
    )
  }
  if (time <= 255) {
    return paletteResult('channel', '沿河道下泄水深', FLOOD_COLORS)
  }
  return paletteResult('downstream', '下游衰减水深', FLOOD_COLORS)
}

export function kuijuePaletteForScenario(scenarioId, frameTime) {
  const scenario = String(scenarioId || '').trim().toLowerCase()
  if (scenario === 'notched_open_channel') return kuijueNotchedPaletteForTime(frameTime)
  return kuijuePaletteForTime(frameTime)
}

export function resolveFrameTime(frameLabels, index, fileName = '') {
  const label = Number(frameLabels?.[index])
  if (Number.isFinite(label)) return label
  const match = String(fileName).match(/(?:Depth|hflow)(\d+)\.(?:txt|asc)$/i)
  if (match) return Number(match[1])
  return null
}

export { DEBRIS_PALETTE, FLOOD_PALETTE, LAKE_PALETTE }
