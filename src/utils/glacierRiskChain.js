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

const round4 = value => Math.round(Number(value) * 10000) / 10000

export function susceptibilityALevel(level) {
  const normalized = normalizeLevel(level)
  if (normalized === '极高') return 'A1'
  if (normalized === '高') return 'A2'
  return normalized ? 'A3' : ''
}

export function bLevelFromCf(cf, threshold) {
  const value = Number(cf)
  const th = Number(threshold)
  if (!Number.isFinite(value) || !Number.isFinite(th)) return 'B0'
  const b1 = round4(th + th * 0.1)
  const b2 = round4(th + th * 0.05)
  const b4 = round4(th - th * 0.1)
  if (value < b1) return 'B1'
  if (value < b2) return 'B2'
  if (value < th) return 'B3'
  if (value < b4) return 'B4'
  return 'B5'
}

export function hazardFromCf(cf, threshold, aLevel = 'A3') {
  const bLevel = bLevelFromCf(cf, threshold)
  const normalizedA = String(aLevel || '').toUpperCase()
  const aKey = normalizedA === 'A2' ? 'A2' : normalizedA === 'A3' ? 'A3' : 'A1'
  const matrix = {
    B1: { A1: 'I', A2: 'I', A3: 'II' },
    B2: { A1: 'I', A2: 'II', A3: 'II' },
    B3: { A1: 'II', A2: 'II', A3: 'II' },
    B4: { A1: 'III', A2: 'III', A3: 'IV' },
    B5: { A1: 'IV', A2: 'IV', A3: 'IV' },
  }
  const hazKey = matrix[bLevel]?.[aKey] || 'IV'
  const hazLabel = {
    I: 'Ⅰ级 高',
    II: 'Ⅱ级 较高',
    III: 'Ⅲ级 中',
    IV: 'Ⅳ级 低',
  }[hazKey]
  const numericCf = Number(cf)
  const numericThreshold = Number(threshold)
  const isDam = Number.isFinite(numericCf) && Number.isFinite(numericThreshold)
    ? numericCf < numericThreshold
    : false
  return {
    bLevel,
    aLevel: aKey,
    hazKey,
    hazLabel,
    isDam,
    cfStat: isDam ? '可能堵江' : '未达堵江阈值',
    kRatio: Number.isFinite(numericCf) && Number.isFinite(numericThreshold)
      ? Math.exp(numericThreshold - numericCf)
      : NaN,
  }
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

export function canonicalBasinCode(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const matches = raw.match(/\d+/g)
  if (matches?.length) return String(Number(matches[matches.length - 1]))
  return raw.toUpperCase()
}

export function basinCodeMatches(left, right) {
  const a = canonicalBasinCode(left)
  const b = canonicalBasinCode(right)
  return Boolean(a && b && a === b)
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

export function featureParentBasinCode(feature) {
  const props = feature?.properties || feature || {}
  const value = propertyValue(props, [
    'v4_id', 'v4Id', 'parent_basin_id', 'parentBasinId',
    'parent_code', 'parentCode', 'basin_code', 'basinCode',
  ])
  return String(value ?? '')
}
export function featureBasinCode(feature) {
  return featureBasinCodes(feature)[0] || ''
}

export function featureBasinResult(feature) {
  const code = featureBasinCode(feature)
  if (!code) return null
  const { level, probability } = featureSusceptibility(feature)
  if (!level) return null
  return {
    code,
    probability: Number.isFinite(probability) ? probability : null,
    level,
    aLevel: susceptibilityALevel(level),
  }
}

export function featureGullyCode(feature) {
  const props = feature?.properties || {}
  return String(
    propertyValue(props, ['sample_id', 'sampleId', 'gully_code', 'gullyCode', 'gid', 'id']) ??
    feature?.id ??
    '',
  )
}

export function summarizeSusceptibilityGeoJson(input) {
  const geojson = parseGeoJson(input)
  const features = Array.isArray(geojson?.features) ? geojson.features : []
  const counts = Object.fromEntries(LEVEL_ORDER.map(level => [level, 0]))
  const basinResults = {}
  const highBasinCodes = []
  let classified = 0
  for (const feature of features) {
    const { level } = featureSusceptibility(feature)
    if (!level) continue
    counts[level] += 1
    classified += 1
    const basinResult = featureBasinResult(feature)
    if (basinResult) {
      const previous = basinResults[basinResult.code]
      if (!previous || Number(basinResult.probability) >= Number(previous.probability)) {
        basinResults[basinResult.code] = basinResult
      }
    }
    if (level === '高' || level === '极高') {
      const code = featureBasinCode(feature)
      if (code) highBasinCodes.push(code)
    }
  }
  return {
    total: features.length,
    classified,
    counts,
    basinResults,
    highBasinCodes: [...new Set(highBasinCodes)],
    highCount: counts['高'] + counts['极高'],
  }
}

export function updateSusceptibilitySummaryFromBasin(summary, code, result) {
  const basinCode = String(code || '')
  if (!summary || !basinCode) return summary
  const level = normalizeLevel(result?.level)
  if (!level) return summary
  const basinResults = { ...(summary.basinResults || {}) }
  const counts = { ...Object.fromEntries(LEVEL_ORDER.map(item => [item, 0])), ...(summary.counts || {}) }
  const existingKey = Object.keys(basinResults)
    .find(key => canonicalBasinCode(key) === canonicalBasinCode(basinCode)) || basinCode
  const previous = basinResults[existingKey]
  if (previous?.level && Number(counts[previous.level]) > 0) counts[previous.level] -= 1
  counts[level] += 1
  const probability = Number(result?.probability)
  basinResults[existingKey] = {
    code: existingKey,
    probability: Number.isFinite(probability) ? probability : previous?.probability ?? null,
    level,
    aLevel: susceptibilityALevel(level),
  }
  const highBasinCodes = Object.values(basinResults)
    .filter(item => item.level === '高' || item.level === '极高')
    .map(item => String(item.code))
  return {
    ...summary,
    counts,
    basinResults,
    classified: Object.keys(basinResults).length,
    highBasinCodes,
    highCount: highBasinCodes.length,
  }
}

export function basinResultForCode(summary, code) {
  const target = canonicalBasinCode(code)
  if (!target) return null
  const match = Object.entries(summary?.basinResults || {})
    .find(([key]) => canonicalBasinCode(key) === target)
  return match ? match[1] : null
}

export function basinALevelMap(summary) {
  const result = {}
  for (const [code, item] of Object.entries(summary?.basinResults || {})) {
    if (!item?.aLevel) continue
    result[String(code)] = item.aLevel
    result[canonicalBasinCode(code)] = item.aLevel
  }
  return result
}

export function annotateGullyGeoJsonWithStage1A(input, basinResults = {}) {
  const geojson = parseGeoJson(input)
  if (!geojson?.features?.length) return geojson
  return {
    ...geojson,
    features: geojson.features.map(feature => {
      const parentCode = featureBasinCode(feature)
      const aLevel = basinResults?.[parentCode]?.aLevel || ''
      return {
        ...feature,
        properties: {
          ...(feature.properties || {}),
          basin_code: feature.properties?.basin_code || parentCode,
          stage1_a: aLevel,
          grade_A: aLevel,
        },
      }
    }),
  }
}

export function summarizeGullyGeoJson(input) {
  const geojson = parseGeoJson(input)
  const features = Array.isArray(geojson?.features) ? geojson.features : []
  const levels = { I: 0, II: 0, III: 0, IV: 0, NA: 0 }
  let computed = 0
  let excluded = 0
  let dam = 0
  for (const feature of features) {
    const props = feature?.properties || {}
    const hazLabel = String(props.haz_label || '')
    const hazKey = hazLabel.includes('Ⅰ') ? 'I'
      : hazLabel.includes('Ⅱ') ? 'II'
        : hazLabel.includes('Ⅲ') ? 'III'
          : hazLabel.includes('Ⅳ') ? 'IV'
            : 'NA'
    levels[hazKey] += 1
    const excludedFeature = hazKey === 'NA' || String(props.cf_stat || '').includes('未参与')
    if (excludedFeature) excluded += 1
    else computed += 1
    if (String(props.is_dam || '') === '是' || String(props.cf_stat || '').includes('可能堵江')) dam += 1
  }
  return { total: features.length, computed, excluded, dam, levels }
}
export function filterGullyGeoJsonByBasinCodes(input, basinCodes = []) {
  const geojson = parseGeoJson(input)
  const features = Array.isArray(geojson?.features) ? geojson.features : []
  const codes = new Set((basinCodes || []).map(canonicalBasinCode).filter(Boolean))
  if (!codes.size) {
    return { geojson, totalCount: features.length, matchedCount: features.length, filtered: false }
  }
  const matched = features.filter(feature =>
    featureBasinCodes(feature).some(code => codes.has(canonicalBasinCode(code))),
  )
  return {
    geojson: { ...geojson, features: matched },
    totalCount: features.length,
    matchedCount: matched.length,
    filtered: true,
  }
}
