import {
  ICE_ROCK_LAYER_FIELD_LABELS,
  ICE_ROCK_PENDING_FIELDS,
  ICE_ROCK_RASTER_METADATA,
  ICE_ROCK_SUPPLEMENTAL_RECORDS,
  ICE_ROCK_VALUE_LABELS,
  ICE_ROCK_VECTOR_LAYER_META,
} from '../config/iceRockRiskMetadata.js'

const EXCLUDED_KEYS = new Set(['img_rel', 'IMG_REL', 'image', 'IMAGE'])

const isBlank = value =>
  value === null ||
  value === undefined ||
  value === '' ||
  (typeof value === 'number' && !Number.isFinite(value))

export const formatIceRockValue = value => {
  if (isBlank(value)) return '—'
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.abs(value) >= 100000
      ? Number(value.toFixed(0)).toLocaleString('zh-CN')
      : String(Number(value.toFixed(4)))
  }
  return String(value)
}

const categoryKey = value => {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Number.isInteger(value) ? String(value) : String(value)
  }
  const text = String(value).trim()
  const numeric = Number(text)
  if (text !== '' && Number.isFinite(numeric)) {
    return Number.isInteger(numeric) ? String(numeric) : String(numeric)
  }
  return text
}

const getCategoryLabel = (layerName, key, value) => {
  const valueMap = ICE_ROCK_VALUE_LABELS[layerName]?.[key]
  if (!valueMap) return ''
  return valueMap[categoryKey(value)] || ''
}

const formatLayerFieldValue = (layerName, key, value, pending = {}) => {
  if (isBlank(value)) return pending[key] || '—'
  const numeric = typeof value === 'number' ? value : Number(value)
  const formatted = ['lon', 'lat'].includes(key) && Number.isFinite(numeric)
    ? String(Number(numeric.toFixed(6)))
    : formatIceRockValue(value)
  const category = getCategoryLabel(layerName, key, value)
  return category && category !== formatted ? `${formatted}（${category}）` : formatted
}

const getSupplementalRecord = (layerName, props) => {
  const table = ICE_ROCK_SUPPLEMENTAL_RECORDS[layerName]
  if (!table) return null
  const rawKey = props?.[table.keyField]
  if (isBlank(rawKey)) return null
  const keys = [String(rawKey), categoryKey(rawKey)]
  for (const key of keys) {
    if (table.records[key]) return table.records[key]
  }
  return null
}

const buildIceRockRows = (layerName, props = {}) => {
  const labels = ICE_ROCK_LAYER_FIELD_LABELS[layerName] || {}
  const pending = ICE_ROCK_PENDING_FIELDS[layerName] || {}
  const rows = []
  const labelsSeen = new Set()

  for (const [key, value] of Object.entries(props)) {
    if (EXCLUDED_KEYS.has(key)) continue
    const label = labels[key] || key
    rows.push([label, formatLayerFieldValue(layerName, key, value, pending)])
    labelsSeen.add(label)
  }

  const supplemental = getSupplementalRecord(layerName, props)
  if (supplemental) {
    for (const [key, value] of Object.entries(supplemental)) {
      if (isBlank(value)) continue
      const label = labels[key] || key
      if (labelsSeen.has(label)) continue
      rows.push([label, formatLayerFieldValue(layerName, key, value, pending)])
    }
  }
  return rows
}

const originalRasterValue = props => {
  if (!props || typeof props !== 'object') return null
  if (!isBlank(props.GRAY_INDEX)) return props.GRAY_INDEX
  if (!isBlank(props.gray_index)) return props.gray_index
  return Object.values(props).find(value => typeof value === 'number' || (!isBlank(value) && Number.isFinite(Number(value)))) ?? null
}

export function buildIceRockRasterPopup(layerName, props = {}) {
  const meta = ICE_ROCK_RASTER_METADATA[layerName]
  if (!meta) return null
  const rawValue = originalRasterValue(props)
  const numericValue = isBlank(rawValue) ? null : Number(rawValue)
  const value = numericValue !== null && Number.isFinite(numericValue) ? numericValue : rawValue
  const numericNodata = Number(meta.nodata)
  const isNodata = numericValue !== null && Number.isFinite(numericValue) && Number.isFinite(numericNodata)
    && Math.abs(numericValue - numericNodata) <= Math.max(Math.abs(numericNodata) * 1e-6, 1e-9)
  const category = isNodata
    ? ''
    : (getCategoryLabel(layerName, 'raster', value) || meta.categories?.[categoryKey(value)] || '')
  const formattedValue = isBlank(value)
    ? '—'
    : isNodata
      ? 'NoData（无效值）'
      : category
        ? `${formatIceRockValue(Number.isFinite(Number(value)) ? Number(value) : value)}（${category}）`
        : formatIceRockValue(Number.isFinite(Number(value)) ? Number(value) : value)
  const range = `${formatIceRockValue(meta.min)} – ${formatIceRockValue(meta.max)}`
  const rows = [
    ['图层', meta.title],
    ['像元值', formattedValue],
    ['单位', meta.unit || '无量纲'],
    ['有效范围', meta.unit && !['无量纲', '编码'].includes(meta.unit) ? `${range} ${meta.unit}` : range],
    ['NoData', String(meta.nodata)],
    ['说明', meta.description],
  ]
  if (meta.source) rows.push(['数据来源', meta.source])
  return {
    title: meta.title,
    badge: '栅格像元',
    badgeColor: '#38e1ff',
    rows,
    hint: '点击位置属性由 GeoServer GetFeatureInfo 返回，单位为像元值。',
  }
}

const vectorBadgeColor = (layerName, props) => {
  if (layerName === 'review_targets_evidence_2') {
    return {
      source_patch: '#ff4d4f',
      rear_catch: '#4cc9f0',
      rear_gentle: '#2ec4b6',
    }[props.evid_type] || '#38e1ff'
  }
  if (layerName === 'slope_units_10604' || layerName === 'ice_rock_avalanche_zones_101') {
    return {
      1: '#ff4d4f',
      2: '#9b5de5',
      3: '#f15bb5',
      4: '#4cc9f0',
    }[Number(props.ice_code)] || '#38e1ff'
  }
  if (layerName === 'glacier_inventory_study_area') return '#36d6e7'
  return '#38e1ff'
}

const buildVectorTitle = (layerName, props) => {
  if (layerName === 'slope_units_10604') return `斜坡单元 · SU_${props.su_id ?? '—'}`
  if (layerName === 'ice_rock_avalanche_zones_101') return `冰岩崩风险区 · SU_${props.su_id ?? '—'}`
  if (layerName === 'glacier_inventory_study_area') {
    return `冰川 · ${props.glc_name || props.glims_id || props.fcgi_id || '未命名'}`
  }
  if (layerName === 'review_targets_evidence_2') {
    return `后端汇水核查 · ${props.unit_code || `SU_${props.su_id ?? '—'}`}`
  }
  return ICE_ROCK_VECTOR_LAYER_META[layerName]?.title || layerName
}

const buildVectorBadge = (layerName, props) => {
  if (layerName === 'slope_units_10604') return props.ice_cn || props.susc_cn || '斜坡单元'
  if (layerName === 'ice_rock_avalanche_zones_101') return props.ice_cn || '冰岩崩风险区'
  if (layerName === 'glacier_inventory_study_area') return '冰川编目'
  if (layerName === 'review_targets_evidence_2') return props.evid_cn || '地形证据'
  return '矢量要素'
}

export function buildIceRockVectorPopup(layerName, props = {}) {
  const meta = ICE_ROCK_VECTOR_LAYER_META[layerName]
  if (!meta) return null
  const description = meta.description ? `字段释义来自配套 CSV 字段对照表。${meta.description}` : '字段释义来自配套 CSV 字段对照表。'
  return {
    title: buildVectorTitle(layerName, props),
    badge: buildVectorBadge(layerName, props),
    badgeColor: vectorBadgeColor(layerName, props),
    rows: buildIceRockRows(layerName, props),
    hint: description,
  }
}

const pointBadgeColor = (layerName, props) => {
  if (layerName === 'historical_ice_rock_events_11') return '#ff8a65'
  if (layerName === 'risk_sources_and_review_pts_20') {
    return { History: '#ff8a65', Survey: '#9b5de5', Review: '#4cc9f0' }[props.origin] || '#38e1ff'
  }
  return '#38e1ff'
}

const buildPointBadge = (layerName, props) => {
  if (layerName === 'historical_ice_rock_events_11') {
    if (props.haz_type === 'Rock-ice avalanche') return '冰岩崩'
    if (props.haz_type === 'Rock avalanche') return '岩崩'
    return props.haz_type || '历史冰岩崩'
  }
  if (layerName === 'risk_sources_and_review_pts_20') return props.origin_cn || '风险源点'
  return '风险源点'
}

export function buildIceRockPointPopup(layerName, props = {}) {
  if (!['historical_ice_rock_events_11', 'risk_sources_and_review_pts_20'].includes(layerName)) {
    return null
  }
  const meta = ICE_ROCK_VECTOR_LAYER_META[layerName]
  const parts = [
    layerName === 'historical_ice_rock_events_11'
      ? '字段释义与诱发因素来自《历史冰岩崩核对表_11条.csv》。'
      : '字段释义来自配套 CSV；VOL_M3 和 Q_M3S 为第五步待填字段，原表留空时显示为“待第五步填写”，参考体积来自《风险源与待核查点属性总表_20处.csv》。',
  ]
  if (meta?.description) parts.push(meta.description)
  const title = layerName === 'historical_ice_rock_events_11'
    ? (props.name_en || props.ira_id || '历史冰岩崩事件')
    : (props.name || `风险源 #${props.pt_id ?? '—'}`)
  return {
    title,
    badge: buildPointBadge(layerName, props),
    badgeColor: pointBadgeColor(layerName, props),
    rows: buildIceRockRows(layerName, props),
    hint: parts.join(' '),
  }
}