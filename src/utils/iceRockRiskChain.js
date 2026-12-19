import { ICE_ROCK_VQ_PRESETS } from '../config/iceRockRiskVqPresets.js'

export const ICE_ROCK_MODEL_NAME = '冰岩崩灾害链风险源判识模型'

export const ICE_ROCK_SUSC_LABELS = Object.freeze({
  1: '低易发',
  2: '中易发',
  3: '高易发',
})

export const ICE_ROCK_SUSC_COLORS = Object.freeze({
  1: '#4c9be8',
  2: '#f2b84b',
  3: '#e45b5b',
})

export const ICE_ROCK_CODE_LABELS = Object.freeze({
  0: '未入选',
  1: '自动筛选',
  2: '历史补入',
  3: '自动且历史重合',
  4: '高易发有冰缺流速',
  255: '研究区外',
})

export const ICE_ROCK_ORIGIN_LABELS = Object.freeze({
  History: '历史冰岩崩/岩崩',
  Survey: '前期调查隐伏风险源',
  Review: '新增重点核查点',
})

export const ICE_ROCK_VQ_GRADE_ORDER = Object.freeze([
  'veryHigh',
  'high',
  'medium',
  'low',
  'veryLow',
])

export const ICE_ROCK_VQ_GRADE_LABELS = Object.freeze({
  veryHigh: '极高',
  high: '高',
  medium: '中',
  low: '较低',
  veryLow: '低',
})

export const ICE_ROCK_VQ_GRADE_COLORS = Object.freeze({
  veryHigh: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#3b82f6',
  veryLow: '#22c55e',
})

export const ICE_ROCK_ORIGIN_COLORS = Object.freeze({
  History: '#ef4444',
  Survey: '#f59e0b',
  Review: '#38bdf8',
})

export const ICE_ROCK_EVIDENCE_STYLES = Object.freeze({
  source_patch: { label: '陡坡源斑', color: '#ef4444' },
  rear_catch: { label: '后端汇水', color: '#3b82f6' },
  rear_gentle: { label: '后端缓坡', color: '#22c55e' },
})

const headerKey = value => String(value ?? '').replace(/^\uFEFF/, '').trim().toLowerCase()

const rowLookup = row => {
  const map = new Map()
  for (const [key, value] of Object.entries(row || {})) {
    map.set(headerKey(key), value)
  }
  return map
}

const pickByLookup = (lookup, row, keys) => {
  for (const key of keys || []) {
    if (row && Object.prototype.hasOwnProperty.call(row, key)) {
      const direct = row[key]
      if (direct !== undefined && direct !== null && String(direct).trim() !== '') return direct
    }
    const value = lookup.get(headerKey(key))
    if (value !== undefined && value !== null && String(value).trim() !== '') return value
  }
  return ''
}

export function pickValue(row, keys) {
  return pickByLookup(rowLookup(row), row, keys)
}

export function toFiniteNumber(value) {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const text = String(value).trim()
  if (!text) return null
  const parsed = Number(text)
  return Number.isFinite(parsed) ? parsed : null
}

export function toBooleanFlag(value) {
  if (value === true || value === 1) return true
  if (value === false || value === 0) return false
  const text = String(value ?? '').trim().toLowerCase()
  if (['1', '1.0', 'true', 'yes', '是', '有', '通过'].includes(text)) return true
  if (['', '0', '0.0', 'false', 'no', '否', '无'].includes(text)) return false
  const parsed = Number(text)
  return Number.isFinite(parsed) ? parsed > 0 : false
}

export function normalizeId(value) {
  const text = String(value ?? '').trim()
  if (!text) return ''
  if (/^-?\d+(?:\.0+)?$/.test(text)) return String(Math.trunc(Number(text)))
  return text
}

export function normalizeSuscLevel(value) {
  const parsed = toFiniteNumber(value)
  if (parsed !== null && [1, 2, 3].includes(Math.trunc(parsed))) return Math.trunc(parsed)
  const text = String(value ?? '').trim()
  if (text.includes('高')) return 3
  if (text.includes('中')) return 2
  if (text.includes('低')) return 1
  return null
}

export function normalizeIceCode(value) {
  const parsed = toFiniteNumber(value)
  if (parsed !== null && [0, 1, 2, 3, 4, 255].includes(Math.trunc(parsed))) return Math.trunc(parsed)
  const text = String(value ?? '').trim()
  if (!text) return null
  if (text.includes('重合') || text.includes('自动且历史')) return 3
  if (text.includes('历史补入')) return 2
  if (text.includes('自动筛选')) return 1
  if (text.includes('缺流速') || text.includes('无流速')) return 4
  if (text.includes('未入选')) return 0
  return null
}

export function normalizeOrigin(value, fallback = '') {
  const raw = String(value ?? '').trim()
  if (['History', 'Survey', 'Review'].includes(raw)) return raw
  const text = raw || String(fallback ?? '').trim()
  if (!text) return 'History'
  if (/history/i.test(text) || text.includes('历史')) return 'History'
  if (/survey/i.test(text) || text.includes('隐伏') || text.includes('调查')) return 'Survey'
  if (/review/i.test(text) || text.includes('新增') || text.includes('核查')) return 'Review'
  return raw
}

export function parseCsv(text) {
  const source = String(text ?? '').replace(/^\uFEFF/, '')
  if (!source.trim()) return []
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (inQuotes) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"'
          index += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += char
      }
      continue
    }
    if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (char === '\r') {
      if (source[index + 1] !== '\n') {
        row.push(cell)
        rows.push(row)
        row = []
        cell = ''
      }
    } else {
      cell += char
    }
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  if (!rows.length) return []

  const headers = rows.shift().map(header => String(header ?? '').replace(/^\uFEFF/, '').trim())
  return rows
    .filter(values => values.some(value => String(value ?? '').trim() !== ''))
    .map(values => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])))
}

const AUDIT_FIELDS = {
  suId: ['斜坡单元编号_SU_ID', 'SU_ID', 'su_id'],
  area: ['单元面积_km2', 'area_km2'],
  susc: ['滑坡易发等级代码', 'susc_lvl'],
  nIce: ['冰川像元数_50m', 'n_ice'],
  nSpeed: ['有效流速像元数_50m', 'n_speed'],
  vMean: ['冰川平均流速_m每a', 'v_mean'],
  vMax: ['冰川最大流速_m每a', 'v_max'],
  histN: ['历史记录数', 'hist_n'],
  limitV: ['流速下限阈值_m每a', 'limit_v'],
  passV: ['达流速阈值', 'pass_v'],
  autoFlag: ['自动筛选入选', 'auto_flag'],
  iceCode: ['冰岩崩风险区代码', 'ice_code'],
  patchId: ['代表陡斑编号', 'patch_id'],
  vPatch: ['代表源斑最大流速_m每a', 'v_patch'],
  srcKm2: ['陡坡源斑面积_km2', 'src_km2'],
  rearKm2: ['后端汇水面积_km2', 'rear_km2'],
  flatKm2: ['后端缓坡总面积_km2', 'flat_km2'],
  maxFlatKm2: ['后端最大连片缓坡面积_km2', 'max_flat_km2'],
  ratio: ['后端汇水面积比', 'ratio'],
  gentle: ['具备连续缓坡_≥1ha', 'gentle'],
  ratioGt4: ['汇水面积比大于4', 'ratio_gt4'],
}

const buildAuditRecord = row => {
  const lookup = rowLookup(row)
  const value = keys => pickByLookup(lookup, row, keys)
  const suId = normalizeId(value(AUDIT_FIELDS.suId))
  if (!suId) return null
  return {
    su_id: suId,
    area_km2: toFiniteNumber(value(AUDIT_FIELDS.area)),
    susc_lvl: normalizeSuscLevel(value(AUDIT_FIELDS.susc)),
    n_ice: toFiniteNumber(value(AUDIT_FIELDS.nIce)),
    n_speed: toFiniteNumber(value(AUDIT_FIELDS.nSpeed)),
    v_mean: toFiniteNumber(value(AUDIT_FIELDS.vMean)),
    v_max: toFiniteNumber(value(AUDIT_FIELDS.vMax)),
    hist_n: toFiniteNumber(value(AUDIT_FIELDS.histN)),
    limit_v: toFiniteNumber(value(AUDIT_FIELDS.limitV)),
    pass_v: toBooleanFlag(value(AUDIT_FIELDS.passV)),
    auto_flag: toBooleanFlag(value(AUDIT_FIELDS.autoFlag)),
    ice_code: normalizeIceCode(value(AUDIT_FIELDS.iceCode)),
    patch_id: toFiniteNumber(value(AUDIT_FIELDS.patchId)),
    v_patch: toFiniteNumber(value(AUDIT_FIELDS.vPatch)),
    src_km2: toFiniteNumber(value(AUDIT_FIELDS.srcKm2)),
    rear_km2: toFiniteNumber(value(AUDIT_FIELDS.rearKm2)),
    flat_km2: toFiniteNumber(value(AUDIT_FIELDS.flatKm2)),
    max_flat_km2: toFiniteNumber(value(AUDIT_FIELDS.maxFlatKm2)),
    ratio: toFiniteNumber(value(AUDIT_FIELDS.ratio)),
    gentle: toBooleanFlag(value(AUDIT_FIELDS.gentle)),
    ratio_gt4: toBooleanFlag(value(AUDIT_FIELDS.ratioGt4)),
  }
}

const POINT_FIELDS = {
  ptId: ['点位编号_PT_ID', 'PT_ID', 'pt_id'],
  suId: ['斜坡单元编号_SU_ID', 'SU_ID', 'su_id'],
  refId: ['跨批关联主键', 'REF_ID', 'ref_id'],
  name: ['名称_已修复截断', 'NAME', 'name'],
  typeCn: ['风险源类型', 'TYPE', 'type_cn'],
  originCn: ['来源类别', 'ORIGIN', 'origin_cn'],
  origin: ['来源代码', 'origin'],
  timeDesc: ['时间或来源说明', 'time_desc'],
  vMax: ['冰川最大流速_m每a', 'V_MAX', 'v_max'],
  rearRat: ['后端汇水面积比', 'RATIO', 'rear_rat'],
  hasFlat: ['具备后端连续缓坡', 'GENTLE', 'has_flat'],
  ratioGt4: ['汇水比大于4', 'R_GT4', 'r_gt4'],
  lon: ['经度_WGS84', 'LON', 'lon'],
  lat: ['纬度_WGS84', 'LAT', 'lat'],
  volM3: ['第五步待填体积_VOL_M3', 'VOL_M3', 'vol_m3'],
  qM3s: ['第五步待填流量_Q_M3S', 'Q_M3S', 'q_m3s'],
  refVol10k: ['参考失稳体积_万m3', 'rvw', 'ref_vol_10k'],
  refVolM3: ['参考失稳体积_m3', 'rvm3', 'ref_vol_m3'],
  refVolSource: ['参考体积来源说明', 'rvsrc', 'ref_vol_source'],
}

const buildPointDetailRecord = row => {
  const lookup = rowLookup(row)
  const value = keys => pickByLookup(lookup, row, keys)
  const ptId = normalizeId(value(POINT_FIELDS.ptId))
  if (!ptId) return null
  const refVol10k = toFiniteNumber(value(POINT_FIELDS.refVol10k))
  const refVolM3 = toFiniteNumber(value(POINT_FIELDS.refVolM3))
    ?? (refVol10k !== null ? refVol10k * 10000 : null)
  return {
    pt_id: ptId,
    su_id: normalizeId(value(POINT_FIELDS.suId)),
    ref_id: String(value(POINT_FIELDS.refId) || '').trim(),
    name: String(value(POINT_FIELDS.name) || '').trim(),
    type_cn: String(value(POINT_FIELDS.typeCn) || '').trim(),
    origin_cn: String(value(POINT_FIELDS.originCn) || '').trim(),
    origin: normalizeOrigin(value(POINT_FIELDS.origin), value(POINT_FIELDS.originCn)),
    time_desc: String(value(POINT_FIELDS.timeDesc) || '').trim(),
    v_max: toFiniteNumber(value(POINT_FIELDS.vMax)),
    rear_rat: toFiniteNumber(value(POINT_FIELDS.rearRat)),
    has_flat: toBooleanFlag(value(POINT_FIELDS.hasFlat)),
    ratio_gt4: toBooleanFlag(value(POINT_FIELDS.ratioGt4)),
    lon: toFiniteNumber(value(POINT_FIELDS.lon)),
    lat: toFiniteNumber(value(POINT_FIELDS.lat)),
    vol_m3: toFiniteNumber(value(POINT_FIELDS.volM3)),
    q_m3s: toFiniteNumber(value(POINT_FIELDS.qM3s)),
    reference_vol_10k: refVol10k,
    reference_vol_m3: refVolM3,
    reference_vol_source: String(value(POINT_FIELDS.refVolSource) || '').trim(),
  }
}

const geometryBounds = geometry => {
  let minLon = Infinity
  let minLat = Infinity
  let maxLon = -Infinity
  let maxLat = -Infinity
  const visit = value => {
    if (!Array.isArray(value)) return
    if (typeof value[0] === 'number' && typeof value[1] === 'number') {
      const lon = value[0]
      const lat = value[1]
      if (Number.isFinite(lon) && Number.isFinite(lat)) {
        minLon = Math.min(minLon, lon)
        maxLon = Math.max(maxLon, lon)
        minLat = Math.min(minLat, lat)
        maxLat = Math.max(maxLat, lat)
      }
      return
    }
    for (const child of value) visit(child)
  }
  visit(geometry?.coordinates)
  return Number.isFinite(minLon) ? { minLon, minLat, maxLon, maxLat } : null
}

const pointCoordinate = feature => {
  const geometry = feature?.geometry
  if (geometry?.type === 'Point' && Array.isArray(geometry.coordinates)) {
    return [toFiniteNumber(geometry.coordinates[0]), toFiniteNumber(geometry.coordinates[1])]
  }
  if (geometry?.type === 'MultiPoint' && Array.isArray(geometry.coordinates?.[0])) {
    return [toFiniteNumber(geometry.coordinates[0][0]), toFiniteNumber(geometry.coordinates[0][1])]
  }
  return [null, null]
}

const mapFeatures = (collection, mapper) => ({
  ...(collection || {}),
  type: 'FeatureCollection',
  features: (collection?.features || []).map((feature, index) => mapper(feature, index)),
})

export function prepareIceRockResultData({
  slopeUnits,
  riskZones,
  evidence,
  points,
  auditRows = [],
  pointRows = [],
}) {
  if (!slopeUnits?.features?.length) throw new Error('斜坡单元 SHP 未解析到有效要素')
  if (!riskZones?.features?.length) throw new Error('冰岩崩风险区 SHP 未解析到有效要素')
  if (!points?.features?.length) throw new Error('风险源与待核查点 SHP 未解析到有效要素')
  if (!evidence?.features?.length) throw new Error('地形证据面 SHP 未解析到有效要素')

  const auditBySu = new Map()
  for (const row of auditRows) {
    const record = buildAuditRecord(row)
    if (record) auditBySu.set(record.su_id, record)
  }
  const pointDetailByPt = new Map()
  for (const row of pointRows) {
    const record = buildPointDetailRecord(row)
    if (record) pointDetailByPt.set(record.pt_id, record)
  }

  const zoneSuSet = new Set(
    riskZones.features
      .map(feature => normalizeId(pickValue(feature.properties, ['su_id', 'SU_ID', '斜坡单元编号_SU_ID'])))
      .filter(Boolean),
  )
  const slopeById = new Map()
  const normalizedSlopeUnits = mapFeatures(slopeUnits, feature => {
    const props = feature.properties || {}
    const suId = normalizeId(pickValue(props, ['su_id', 'SU_ID', '斜坡单元编号_SU_ID']))
    const susc = normalizeSuscLevel(pickValue(props, ['susc_lvl', '滑坡易发等级代码']))
    const iceCode = normalizeIceCode(pickValue(props, ['ice_code', '冰岩崩风险区代码']))
    const normalized = {
      ...props,
      su_id: suId,
      area_km2: toFiniteNumber(pickValue(props, ['area_km2', '单元面积_km2'])),
      susc_lvl: susc,
      susc_cn: String(pickValue(props, ['susc_cn', '滑坡易发等级']) || (susc ? ICE_ROCK_SUSC_LABELS[susc] : '')).trim(),
      ice_code: iceCode,
      ice_cn: String(pickValue(props, ['ice_cn', '冰岩崩风险区类别']) || (iceCode !== null ? ICE_ROCK_CODE_LABELS[iceCode] : '')).trim(),
      has_risk_zone: zoneSuSet.has(suId),
      bounds: geometryBounds(feature.geometry),
    }
    if (suId) slopeById.set(suId, normalized)
    return { ...feature, properties: normalized }
  })

  const normalizedRiskZones = mapFeatures(riskZones, feature => {
    const props = feature.properties || {}
    const suId = normalizeId(pickValue(props, ['su_id', 'SU_ID', '斜坡单元编号_SU_ID']))
    const audit = auditBySu.get(suId) || {}
    const susc = normalizeSuscLevel(pickValue(props, ['susc_lvl', '滑坡易发等级代码']) ?? audit.susc_lvl)
    const iceCode = normalizeIceCode(pickValue(props, ['ice_code', '冰岩崩风险区代码']) ?? audit.ice_code)
    const normalized = {
      ...props,
      ...audit,
      su_id: suId,
      area_km2: toFiniteNumber(pickValue(props, ['area_km2', '单元面积_km2'])) ?? audit.area_km2 ?? null,
      susc_lvl: susc,
      susc_cn: ICE_ROCK_SUSC_LABELS[susc] || String(pickValue(props, ['susc_cn', '滑坡易发等级']) || '').trim(),
      n_ice: toFiniteNumber(pickValue(props, ['n_ice', '冰川像元数_50m'])) ?? audit.n_ice ?? null,
      n_speed: toFiniteNumber(pickValue(props, ['n_speed', '有效流速像元数_50m'])) ?? audit.n_speed ?? null,
      v_mean: toFiniteNumber(pickValue(props, ['v_mean', '冰川平均流速_m每a'])) ?? audit.v_mean ?? null,
      v_max: toFiniteNumber(pickValue(props, ['v_max', '冰川最大流速_m每a'])) ?? audit.v_max ?? null,
      hist_n: toFiniteNumber(pickValue(props, ['hist_n', '历史记录数'])) ?? audit.hist_n ?? null,
      limit_v: toFiniteNumber(pickValue(props, ['limit_v', '流速下限阈值_m每a'])) ?? audit.limit_v ?? null,
      pass_v: toBooleanFlag(pickValue(props, ['pass_v', '达流速阈值']) ?? audit.pass_v),
      auto_flag: toBooleanFlag(pickValue(props, ['auto_flag', '自动筛选入选']) ?? audit.auto_flag),
      ice_code: iceCode,
      ice_cn: ICE_ROCK_CODE_LABELS[iceCode] || String(pickValue(props, ['ice_cn', '冰岩崩风险区类别']) || '').trim(),
      bounds: geometryBounds(feature.geometry),
    }
    return { ...feature, properties: normalized }
  })
  const zoneBySu = new Map(
    normalizedRiskZones.features
      .map(feature => [feature.properties?.su_id, feature.properties])
      .filter(([suId]) => suId),
  )

  const normalizedEvidence = mapFeatures(evidence, feature => {
    const props = feature.properties || {}
    const evidType = String(pickValue(props, ['evid_type', '证据类型']) || '').trim()
    const style = ICE_ROCK_EVIDENCE_STYLES[evidType]
    return {
      ...feature,
      properties: {
        ...props,
        su_id: normalizeId(pickValue(props, ['su_id', 'SU_ID', '斜坡单元编号_SU_ID'])),
        evid_type: evidType,
        evid_cn: String(pickValue(props, ['evid_cn', '证据名称']) || style?.label || '').trim(),
        evid_desc: String(pickValue(props, ['evid_desc', '说明']) || '').trim(),
        area_km2: toFiniteNumber(pickValue(props, ['area_km2', '证据区面积'])),
        src_km2: toFiniteNumber(pickValue(props, ['src_km2', '源斑面积'])),
        rear_km2: toFiniteNumber(pickValue(props, ['rear_km2', '汇水面积'])),
        flat_km2: toFiniteNumber(pickValue(props, ['flat_km2', '缓坡面积'])),
        ratio: toFiniteNumber(pickValue(props, ['ratio', '后端汇水面积比'])),
        v_max_ma: toFiniteNumber(pickValue(props, ['v_max_ma', '最大流速'])),
      },
    }
  })

  const normalizedPoints = mapFeatures(points, feature => {
    const props = feature.properties || {}
    const ptId = normalizeId(pickValue(props, ['pt_id', 'PT_ID', '点位编号_PT_ID']))
    const detail = pointDetailByPt.get(ptId) || {}
    const suId = normalizeId(pickValue(props, ['su_id', 'SU_ID', '斜坡单元编号_SU_ID']) || detail.su_id)
    const audit = auditBySu.get(suId) || {}
    const zone = zoneBySu.get(suId) || {}
    const slope = slopeById.get(suId) || {}
    const [geomLon, geomLat] = pointCoordinate(feature)
    const originRaw = pickValue(props, ['origin', '来源代码', 'ORIGIN'])
    const origin = normalizeOrigin(originRaw || detail.origin, pickValue(props, ['origin_cn', '来源类别']) || detail.origin_cn)
    const lon = toFiniteNumber(pickValue(props, ['lon', 'LON', '经度_WGS84'])) ?? detail.lon ?? geomLon
    const lat = toFiniteNumber(pickValue(props, ['lat', 'LAT', '纬度_WGS84'])) ?? detail.lat ?? geomLat
    const refVol = detail.reference_vol_m3 ?? toFiniteNumber(pickValue(props, ['reference_vol_m3']))
    const vqPreset = ICE_ROCK_VQ_PRESETS[ptId] || null
    const volM3 = [
      pickValue(props, ['vol_m3', 'VOL_M3']),
      detail.vol_m3,
      vqPreset?.vol_m3,
    ].map(toFiniteNumber).find(value => value !== null && value > 0) ?? null
    const qM3s = [
      pickValue(props, ['q_m3s', 'Q_M3S']),
      detail.q_m3s,
      vqPreset?.q_m3s,
    ].map(toFiniteNumber).find(value => value !== null && value > 0) ?? null
    const vqTrial = computeVqTrial(volM3, qM3s)
    const normalized = {
      ...props,
      ...detail,
      pt_id: ptId,
      su_id: suId,
      ref_id: String(pickValue(props, ['ref_id', 'REF_ID']) || detail.ref_id || '').trim(),
      name: String(detail.name || pickValue(props, ['name', 'NAME']) || '').trim(),
      type_cn: String(detail.type_cn || pickValue(props, ['type_cn', 'TYPE']) || '').trim(),
      origin,
      origin_cn: String(detail.origin_cn || pickValue(props, ['origin_cn']) || ICE_ROCK_ORIGIN_LABELS[origin] || '').trim(),
      time_desc: String(detail.time_desc || pickValue(props, ['time_desc']) || '').trim(),
      lon,
      lat,
      susc_lvl: slope.susc_lvl ?? zone.susc_lvl ?? audit.susc_lvl ?? null,
      susc_cn: slope.susc_cn || zone.susc_cn || ICE_ROCK_SUSC_LABELS[zone.susc_lvl] || '',
      v_max: toFiniteNumber(pickValue(props, ['v_max', 'V_MAX', 'v_max_ma'])) ?? zone.v_max ?? detail.v_max ?? audit.v_max ?? null,
      rear_rat: toFiniteNumber(pickValue(props, ['rear_rat', 'RATIO', 'rear_ratio'])) ?? zone.ratio ?? detail.rear_rat ?? audit.ratio ?? null,
      has_flat: toBooleanFlag(pickValue(props, ['has_flat', 'GENTLE', 'gentle']) ?? zone.gentle ?? detail.has_flat ?? audit.gentle),
      ratio_gt4: toBooleanFlag(pickValue(props, ['r_gt4', 'R_GT4', 'ratio_gt4']) ?? zone.ratio_gt4 ?? detail.ratio_gt4 ?? audit.ratio_gt4),
      src_km2: zone.src_km2 ?? audit.src_km2 ?? null,
      rear_km2: zone.rear_km2 ?? audit.rear_km2 ?? null,
      flat_km2: zone.flat_km2 ?? audit.flat_km2 ?? null,
      vol_m3: volM3,
      q_m3s: qM3s,
      vq_grade: String(props.vq_grade || detail.vq_grade || vqTrial?.gradeLabel || '').trim(),
      vq_grade_key: String(props.vq_grade_key || detail.vq_grade_key || vqTrial?.gradeKey || '').trim(),
      vq_ratio: toFiniteNumber(props.vq_ratio) ?? toFiniteNumber(detail.vq_ratio) ?? vqTrial?.ratio ?? null,
      vq_badge_color: String(props.vq_badge_color || detail.vq_badge_color || vqTrial?.badgeColor || '').trim(),
      vq_preset_source: vqPreset?.vol_source || '',
      reference_vol_m3: refVol,
      reference_vol_10k: detail.reference_vol_10k ?? (refVol !== null ? refVol / 10000 : null),
      reference_vol_source: String(detail.reference_vol_source || pickValue(props, ['reference_vol_source']) || '').trim(),
    }
    return { ...feature, properties: normalized }
  })

  const countBy = (features, getter) => features.reduce((acc, feature) => {
    const key = getter(feature.properties || {})
    if (key !== null && key !== undefined && key !== '') acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})
  const pointFeatures = normalizedPoints.features
  const summary = {
    slopeCount: normalizedSlopeUnits.features.length,
    zoneCount: normalizedRiskZones.features.length,
    evidenceCount: normalizedEvidence.features.length,
    pointCount: pointFeatures.length,
    historyCount: pointFeatures.filter(feature => feature.properties.origin === 'History').length,
    surveyCount: pointFeatures.filter(feature => feature.properties.origin === 'Survey').length,
    reviewCount: pointFeatures.filter(feature => feature.properties.origin === 'Review').length,
    withReferenceVolumeCount: pointFeatures.filter(feature => Number(feature.properties.reference_vol_m3) > 0).length,
    susceptibilityCounts: countBy(normalizedSlopeUnits.features, props => props.susc_lvl),
    zoneSusceptibilityCounts: countBy(normalizedRiskZones.features, props => props.susc_lvl),
    pointVqCounts: countBy(pointFeatures, props => props.vq_grade_key),
    riskCodeCounts: countBy(normalizedRiskZones.features, props => props.ice_code),
    evidenceTypeCounts: countBy(normalizedEvidence.features, props => props.evid_type),
  }

  return {
    slopeUnits: normalizedSlopeUnits,
    riskZones: normalizedRiskZones,
    evidence: normalizedEvidence,
    points: normalizedPoints,
    summary,
  }
}

export function expandBuiltInIceRockData(compact) {
  if (!compact || !Array.isArray(compact.slopeUnits)) {
    throw new Error('内置冰岩崩—滑坡风险源数据格式无效')
  }
  const scale = Number(compact.slopeScale) || 100000
  const geometryBySu = new Map()
  const slopeFeatures = []

  for (const row of compact.slopeUnits) {
    if (!Array.isArray(row) || row.length < 5) continue
    const suId = normalizeId(row[0])
    const rings = Array.isArray(row[4]) ? row[4] : []
    const coordinates = rings.map(flat => {
      if (!Array.isArray(flat)) return []
      const ring = []
      for (let index = 0; index + 1 < flat.length; index += 2) {
        const lon = Number(flat[index]) / scale
        const lat = Number(flat[index + 1]) / scale
        if (Number.isFinite(lon) && Number.isFinite(lat)) ring.push([lon, lat])
      }
      return ring
    }).filter(ring => ring.length >= 4)
    if (!coordinates.length) continue
    const geometry = { type: 'Polygon', coordinates }
    geometryBySu.set(suId, geometry)
    slopeFeatures.push({
      type: 'Feature',
      geometry,
      properties: {
        su_id: suId,
        area_km2: toFiniteNumber(row[1]),
        susc_lvl: normalizeSuscLevel(row[2]),
        ice_code: normalizeIceCode(row[3]),
      },
    })
  }

  const riskZones = (compact.riskZones || []).map(zone => ({
    type: 'Feature',
    geometry: geometryBySu.get(normalizeId(zone?.su_id)) || null,
    properties: { ...(zone || {}) },
  })).filter(feature => feature.geometry)

  const evidence = (compact.evidence || []).map(item => ({
    type: 'Feature',
    geometry: item?.geometry || null,
    properties: { ...(item?.properties || {}) },
  })).filter(feature => feature.geometry)

  const points = (compact.points || []).map(point => ({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: [toFiniteNumber(point?.lon), toFiniteNumber(point?.lat)],
    },
    properties: { ...(point || {}) },
  })).filter(feature => feature.geometry.coordinates.every(Number.isFinite))

  return {
    slopeUnits: { type: 'FeatureCollection', features: slopeFeatures },
    riskZones: { type: 'FeatureCollection', features: riskZones },
    evidence: { type: 'FeatureCollection', features: evidence },
    points: { type: 'FeatureCollection', features: points },
  }
}

export function computeVqTrial(volM3, qM3s) {
  const v = Number(volM3)
  const q = Number(qM3s)
  if (!Number.isFinite(v) || !Number.isFinite(q) || v <= 0 || q <= 0) return null
  const vFull = 891.0 * Math.pow(q, 0.9516)
  const v23 = (2 / 3) * vFull
  const v12 = 0.5 * vFull
  const v13 = (1 / 3) * vFull
  const ratio = v / vFull
  let gradeKey = 'veryLow'
  let gradeLabel = '低堵江潜势（< 1/3 堵线）'
  let badgeColor = '#22c55e'
  if (v >= vFull) {
    gradeKey = 'veryHigh'
    gradeLabel = '极高：具备全堵主河潜势'
    badgeColor = '#ef4444'
  } else if (v >= v23) {
    gradeKey = 'high'
    gradeLabel = '高：达 2/3 堵河阈值'
    badgeColor = '#f97316'
  } else if (v >= v12) {
    gradeKey = 'medium'
    gradeLabel = '中：达 1/2 堵河阈值'
    badgeColor = '#eab308'
  } else if (v >= v13) {
    gradeKey = 'low'
    gradeLabel = '较低：达 1/3 堵河阈值'
    badgeColor = '#3b82f6'
  }
  return { v, q, vFull, v23, v12, v13, ratio, gradeKey, gradeLabel, badgeColor }
}

export function buildVqPropertyPatch(trial) {
  if (!trial) return {}
  return {
    vol_m3: trial.v,
    q_m3s: trial.q,
    v_full_m3: trial.vFull,
    vq_ratio: trial.ratio,
    vq_grade: trial.gradeLabel,
    vq_grade_key: trial.gradeKey,
    vq_badge_color: trial.badgeColor,
  }
}