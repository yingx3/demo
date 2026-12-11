const LEVEL_ORDER = ['极低', '低', '中', '高', '极高']

export function parseGeoJson(input) {
  if (!input) return null
  if (typeof input === 'string') {
    try {
      return JSON.parse(input)
    } catch {
      return null
    }
  }
  return input
}

const propertyValue = (properties, keys) => {
  for (const key of keys || []) {
    if (properties?.[key] !== undefined && properties[key] !== null && properties[key] !== '') {
      return properties[key]
    }
  }
  return undefined
}

const normalizeLevel = value => {
  const raw = String(value ?? '').trim()
  const lower = raw.toLowerCase().replace(/\s+/g, '_')
  if (['极高', 'very_high', 'veryhigh', '5'].includes(raw === '5' ? '5' : lower)) return '极高'
  if (['高', 'high', '4'].includes(raw === '4' ? '4' : lower)) return '高'
  if (['中', '中等', 'middle', 'medium', '3'].includes(raw === '3' ? '3' : lower)) return '中'
  if (['低', 'low', '2'].includes(raw === '2' ? '2' : lower)) return '低'
  if (['极低', 'very_low', 'verylow', '1'].includes(raw === '1' ? '1' : lower)) return '极低'
  return ''
}

const probabilityLevel = probability => {
  const p = Number(probability)
  if (!Number.isFinite(p)) return ''
  if (p < 0.15) return '极低'
  if (p < 0.365) return '低'
  if (p < 0.575) return '中'
  if (p < 0.77) return '高'
  return '极高'
}

export function featureSusceptibility(feature) {
  const props = feature?.properties || {}
  const rawLevel = propertyValue(props, [
    'class', 'susc_class', 'suscClass', 'susc', 'susceptibility', 'level', 'grade', '易发性',
  ])
  let level = normalizeLevel(rawLevel)
  const probability = propertyValue(props, [
    'probability', 'prob', 'pred', 'prediction', 'p_y1', 'pSusc', 'susc_prob',
  ])
  if (!level) level = probabilityLevel(probability)
  return { level, probability: Number(probability) }
}

export function featureBasinCodes(feature) {
  const props = feature?.properties || {}
  const keys = [
    'basin_code', 'basinCode', 'v4_id', 'v4Id', 'parent_code', 'sample_id', 'sampleId', 'Id', 'ID', 'id',
  ]
  const values = keys
    .map(key => props[key])
    .filter(value => value !== undefined && value !== null && value !== '')
    .map(String)
  const featureId = String(feature?.id ?? '')
  if (featureId) values.push(featureId)
  return [...new Set(values)]
}

export function featureBasinCode(feature) {
  return featureBasinCodes(feature)[0] || ''
}

export function summarizeSusceptibilityGeoJson(input) {
  const geojson = parseGeoJson(input)
  const features = Array.isArray(geojson?.features) ? geojson.features : []
  const counts = Object.fromEntries(LEVEL_ORDER.map(level => [level, 0]))
  const highBasinCodes = []
  let classified = 0
  for (const feature of features) {
    const { level } = featureSusceptibility(feature)
    if (!level) continue
    counts[level] += 1
    classified += 1
    if (level === '高' || level === '极高') {
      const code = featureBasinCode(feature)
      if (code) highBasinCodes.push(code)
    }
  }
  return {
    total: features.length,
    classified,
    counts,
    highBasinCodes: [...new Set(highBasinCodes)],
    highCount: counts['高'] + counts['极高'],
  }
}

export function filterGullyGeoJsonByBasinCodes(input, basinCodes = []) {
  const geojson = parseGeoJson(input)
  const features = Array.isArray(geojson?.features) ? geojson.features : []
  const codes = new Set((basinCodes || []).map(String).filter(Boolean))
  if (!codes.size) {
    return { geojson, totalCount: features.length, matchedCount: features.length, filtered: false }
  }
  const matched = features.filter(feature => featureBasinCodes(feature).some(code => codes.has(code)))
  return {
    geojson: { ...geojson, features: matched },
    totalCount: features.length,
    matchedCount: matched.length,
    filtered: true,
  }
}