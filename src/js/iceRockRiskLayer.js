import * as Cesium from 'cesium'
import {
  computeVqTrial,
  ICE_ROCK_CODE_LABELS,
  ICE_ROCK_EVIDENCE_STYLES,
  ICE_ROCK_ORIGIN_COLORS,
  ICE_ROCK_ORIGIN_LABELS,
  ICE_ROCK_SUSC_COLORS,
  ICE_ROCK_SUSC_LABELS,
  ICE_ROCK_VQ_GRADE_COLORS,
  ICE_ROCK_VQ_GRADE_LABELS,
  ICE_ROCK_VQ_GRADE_ORDER,
} from '../utils/iceRockRiskChain.js'

export const ICE_ROCK_RISK_LEGEND_ID = 'ice-rock-risk-result-legend'

const SOURCE_NAMES = {
  zone: 'IceRockRiskZones',
  zoneOutline: 'IceRockRiskZoneOutlines',
  evidence: 'IceRockRiskEvidence',
  points: 'IceRockRiskPoints',
  highlight: 'IceRockRiskHighlight',
}
const ZONE_COLOR = '#ff7a18'
const ZONE_OUTLINE_COLOR = '#111827'
const BASE_CANVAS_WIDTH = 2048
const BASE_STROKE_COLOR = 'rgba(10, 24, 42, 0.42)'
const BASE_FILLS = {
  1: 'rgba(76, 155, 232, 0.54)',
  2: 'rgba(242, 184, 75, 0.54)',
  3: 'rgba(228, 91, 91, 0.58)',
}
const BASE_DEFAULT_FILL = 'rgba(148, 163, 184, 0.46)'

const normalizeStage = mode => {
  if (['stage1', 'base'].includes(mode)) return 'stage1'
  if (['stage2', 'risk'].includes(mode)) return 'stage2'
  if (['stage3', 'overlay'].includes(mode)) return 'stage3'
  return 'stage1'
}

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

const pointInRing = (point, ring) => {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const xi = Number(ring[index]?.[0])
    const yi = Number(ring[index]?.[1])
    const xj = Number(ring[previous]?.[0])
    const yj = Number(ring[previous]?.[1])
    if (![xi, yi, xj, yj].every(Number.isFinite)) continue
    const intersects = ((yi > point[1]) !== (yj > point[1])) &&
      (point[0] < ((xj - xi) * (point[1] - yi)) / ((yj - yi) || Number.EPSILON) + xi)
    if (intersects) inside = !inside
  }
  return inside
}

const pointInPolygon = (point, polygon) => {
  if (!Array.isArray(polygon) || !polygon.length) return false
  if (!pointInRing(point, polygon[0])) return false
  for (let index = 1; index < polygon.length; index += 1) {
    if (pointInRing(point, polygon[index])) return false
  }
  return true
}

const pointInGeometry = (geometry, point) => {
  if (!geometry) return false
  if (geometry.type === 'Polygon') return pointInPolygon(point, geometry.coordinates)
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates || []).some(polygon => pointInPolygon(point, polygon))
  }
  return false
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

const featureEntries = collection => (collection?.features || []).map(feature => ({
  feature,
  bounds: feature.properties?.bounds || geometryBounds(feature.geometry),
}))

const findPointAt = (features, longitude, latitude, tolerance = 0.0015) => {
  let best = null
  let bestDistance = tolerance * tolerance
  for (const feature of features || []) {
    const props = feature.properties || {}
    const x = Number(props.lon ?? (feature.geometry?.type === 'Point' ? feature.geometry.coordinates?.[0] : NaN))
    const y = Number(props.lat ?? (feature.geometry?.type === 'Point' ? feature.geometry.coordinates?.[1] : NaN))
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    const distance = (x - longitude) ** 2 + (y - latitude) ** 2
    if (distance <= bestDistance) {
      best = feature
      bestDistance = distance
    }
  }
  return best
}

const findFeatureAt = (entries, longitude, latitude) => {
  const point = [longitude, latitude]
  for (const entry of entries || []) {
    const bounds = entry.bounds
    if (!bounds) continue
    if (longitude < bounds.minLon || longitude > bounds.maxLon || latitude < bounds.minLat || latitude > bounds.maxLat) continue
    if (pointInGeometry(entry.feature.geometry, point)) return entry.feature
  }
  return null
}

const featureRings = geometry => {
  if (!geometry) return []
  if (geometry.type === 'Polygon') return geometry.coordinates || []
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates || []).flatMap(polygon => polygon || [])
  }
  return []
}

const featurePolygons = geometry => {
  if (!geometry) return []
  if (geometry.type === 'Polygon') return [geometry.coordinates]
  if (geometry.type === 'MultiPolygon') return geometry.coordinates || []
  return []
}

const ringPositions = ring => {
  if (!Array.isArray(ring) || ring.length < 3) return null
  const values = []
  for (const point of ring) {
    const lon = Number(point?.[0])
    const lat = Number(point?.[1])
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue
    values.push(lon, lat)
  }
  return values.length >= 6 ? Cesium.Cartesian3.fromDegreesArray(values) : null
}

const polygonHierarchy = polygon => {
  if (!Array.isArray(polygon) || !polygon.length) return null
  const outerPositions = ringPositions(polygon[0])
  if (!outerPositions) return null
  const holes = polygon.slice(1)
    .map(ringPositions)
    .filter(Boolean)
    .map(positions => new Cesium.PolygonHierarchy(positions))
  return new Cesium.PolygonHierarchy(outerPositions, holes)
}

const traceCanvasRing = (ctx, ring, projectX, projectY) => {
  if (!Array.isArray(ring) || ring.length < 3) return
  let started = false
  for (const point of ring) {
    const lon = Number(point?.[0])
    const lat = Number(point?.[1])
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue
    const x = projectX(lon)
    const y = projectY(lat)
    if (!started) {
      ctx.moveTo(x, y)
      started = true
    } else {
      ctx.lineTo(x, y)
    }
  }
  if (started) ctx.closePath()
}

const drawSlopeUnitsCanvas = (slopeUnits, bounds) => {
  if (!bounds) return null
  const lonSpan = Math.max(bounds.maxLon - bounds.minLon, 0.0001)
  const latSpan = Math.max(bounds.maxLat - bounds.minLat, 0.0001)
  const width = BASE_CANVAS_WIDTH
  const height = Math.max(256, Math.min(BASE_CANVAS_WIDTH, Math.round(width * (latSpan / lonSpan))))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.clearRect(0, 0, width, height)
  ctx.globalCompositeOperation = 'source-over'
  const projectX = lon => ((lon - bounds.minLon) / lonSpan) * width
  const projectY = lat => ((bounds.maxLat - lat) / latSpan) * height

  for (const feature of slopeUnits.features || []) {
    const level = Number(feature.properties?.susc_lvl)
    const fill = BASE_FILLS[level] || BASE_DEFAULT_FILL
    for (const polygon of featurePolygons(feature.geometry)) {
      if (!Array.isArray(polygon) || !polygon.length) continue
      ctx.beginPath()
      for (const ring of polygon) traceCanvasRing(ctx, ring, projectX, projectY)
      ctx.fillStyle = fill
      ctx.fill('evenodd')
      ctx.strokeStyle = BASE_STROKE_COLOR
      ctx.lineWidth = 0.45
      ctx.stroke()
    }
  }
  return { canvas, width, height }
}

const formatBoolean = value => {
  if (value === null || value === undefined || value === '') return '—'
  return value ? '是' : '否'
}

const toDisplayNumber = (value, digits = 2) => {
  if (value === null || value === undefined || value === '') return '—'
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed.toFixed(digits) : '—'
}

const normalizeCompareId = value => {
  const text = String(value ?? '').trim()
  if (/^-?\d+(?:\.0+)?$/.test(text)) return String(Math.trunc(Number(text)))
  return text
}

export function createIceRockRiskLayerManager({
  getViewer,
  showPopup,
  formatValue,
  onResultClick,
  onOpenVq,
  onLegendChange,
  onRelatedScopeChange,
  onDisplayModeChange,
  onStatsChange,
}) {
  let baseImageryLayer = null
  let zoneDataSource = null
  let zoneOutlineDataSource = null
  let evidenceDataSource = null
  let pointDataSource = null
  let highlightDataSource = null
  let clickHandler = null
  let slopeFeatures = []
  let zoneFeatures = []
  let evidenceFeatures = []
  let pointFeatures = []
  let slopeEntries = []
  let zoneEntries = []
  let evidenceEntries = []
  let displayMode = 'stage1'
  let relatedSuId = ''
  let trialByPointId = new Map()

  const safeFormat = value => {
    if (value === null || value === undefined || value === '') return '—'
    const formatted = typeof formatValue === 'function' ? formatValue(value) : String(value)
    return escapeHtml(formatted)
  }
  const safeText = value => escapeHtml(value === null || value === undefined || value === '' ? '—' : value)
  const normalizeSuId = value => normalizeCompareId(value)
  const resolvePointVqGrade = props => {
    const trial = computeVqTrial(props?.vol_m3, props?.q_m3s)
    let key = String(props?.vq_grade_key || trial?.gradeKey || '').trim()
    if (!ICE_ROCK_VQ_GRADE_ORDER.includes(key)) {
      const conclusion = String(props?.vq_grade || trial?.gradeLabel || '')
      if (conclusion.startsWith('极高')) key = 'veryHigh'
      else if (conclusion.startsWith('高')) key = 'high'
      else if (conclusion.startsWith('中')) key = 'medium'
      else if (conclusion.startsWith('较低')) key = 'low'
      else key = 'veryLow'
    }
    return {
      key,
      label: ICE_ROCK_VQ_GRADE_LABELS[key] || '低',
      color: ICE_ROCK_VQ_GRADE_COLORS[key] || trial?.badgeColor || '#22c55e',
    }
  }
  const buildRiskStats = () => {
    const zoneSusceptibilityCounts = {}
    for (const feature of zoneFeatures) {
      const level = Number(feature.properties?.susc_lvl)
      if ([1, 2, 3].includes(level)) {
        zoneSusceptibilityCounts[level] = (zoneSusceptibilityCounts[level] || 0) + 1
      }
    }
    const pointVqCounts = {}
    for (const feature of pointFeatures) {
      const key = resolvePointVqGrade(feature.properties).key
      pointVqCounts[key] = (pointVqCounts[key] || 0) + 1
    }
    return {
      zoneCount: zoneFeatures.length,
      pointCount: pointFeatures.length,
      zoneSusceptibilityCounts,
      pointVqCounts,
    }
  }
  const pointsBySu = suId => pointFeatures.filter(feature => normalizeSuId(feature.properties?.su_id) === normalizeSuId(suId))
  const pointBySu = suId => pointsBySu(suId)[0] || null
  const zoneBySu = suId => zoneFeatures.find(feature => normalizeSuId(feature.properties?.su_id) === normalizeSuId(suId)) || null
  const evidenceBySu = suId => evidenceFeatures.filter(feature => normalizeSuId(feature.properties?.su_id) === normalizeSuId(suId))
  const scopeMatches = feature => !relatedSuId || normalizeSuId(feature?.properties?.su_id) === relatedSuId

  const removeDataSource = source => {
    const viewer = getViewer()
    if (!viewer?.dataSources || !source) return
    try {
      viewer.dataSources.remove(source, true)
    } catch (error) {
      console.warn('[ice-rock-risk] 移除结果图层失败:', error)
    }
  }

  const remove = () => {
    const viewer = getViewer()
    if (baseImageryLayer && viewer?.scene?.imageryLayers) {
      try {
        viewer.scene.imageryLayers.remove(baseImageryLayer, true)
      } catch (error) {
        console.warn('[ice-rock-risk] 移除斜坡单元底图失败:', error)
      }
    }
    removeDataSource(zoneDataSource)
    removeDataSource(zoneOutlineDataSource)
    removeDataSource(evidenceDataSource)
    removeDataSource(pointDataSource)
    removeDataSource(highlightDataSource)
    if (clickHandler) {
      clickHandler.destroy()
      clickHandler = null
    }
    baseImageryLayer = null
    zoneDataSource = null
    zoneOutlineDataSource = null
    evidenceDataSource = null
    pointDataSource = null
    highlightDataSource = null
    slopeFeatures = []
    zoneFeatures = []
    evidenceFeatures = []
    pointFeatures = []
    slopeEntries = []
    zoneEntries = []
    evidenceEntries = []
    displayMode = 'stage1'
    relatedSuId = ''
    trialByPointId = new Map()
    onRelatedScopeChange?.('')
    onLegendChange?.(false)
  }

  const positionLonLat = position => {
    const viewer = getViewer()
    const scene = viewer?.scene
    if (!scene || !position) return null
    const ray = scene.camera.getPickRay(position)
    const cartesian = ray
      ? scene.globe.pick(ray, scene) || scene.camera.pickEllipsoid(position, scene.globe.ellipsoid)
      : scene.camera.pickEllipsoid(position, scene.globe.ellipsoid)
    if (!cartesian) return null
    const carto = Cesium.Cartographic.fromCartesian(cartesian)
    return [Cesium.Math.toDegrees(carto.longitude), Cesium.Math.toDegrees(carto.latitude)]
  }

  const clearHighlight = () => {
    highlightDataSource?.entities.removeAll()
  }

  const appendPolygonHighlight = (feature, options = {}) => {
    if (!feature || !highlightDataSource) return
    const color = Cesium.Color.fromCssColorString(options.color || '#ffe066')
    const width = Number(options.width) || 4
    for (const ring of featureRings(feature.geometry)) {
      const positions = ringPositions(ring)
      if (!positions) continue
      highlightDataSource.entities.add({
        iceRockRiskHighlightTag: true,
        polyline: {
          positions,
          width,
          material: color,
          clampToGround: true,
        },
      })
    }
  }

  const highlightPolygonFeature = (feature, options = {}) => {
    clearHighlight()
    appendPolygonHighlight(feature, options)
  }

  const appendPointHighlight = (feature, options = {}) => {
    if (!feature || !highlightDataSource) return
    const props = feature.properties || {}
    const geometry = feature.geometry
    const lon = Number(props.lon ?? geometry?.coordinates?.[0])
    const lat = Number(props.lat ?? geometry?.coordinates?.[1])
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
    const color = Cesium.Color.fromCssColorString(options.color || '#ffe066')
    highlightDataSource.entities.add({
      iceRockRiskHighlightTag: true,
      position: Cesium.Cartesian3.fromDegrees(lon, lat),
      point: {
        pixelSize: Number(options.size) || 21,
        color: Cesium.Color.YELLOW.withAlpha(0.2),
        outlineColor: color,
        outlineWidth: 3,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    })
  }

  const highlightPointFeature = (feature, options = {}) => {
    clearHighlight()
    appendPointHighlight(feature, options)
  }

  const showPointPopup = props => {
    if (!props) return
    const origin = props.origin || ''
    const relatedTrial = trialByPointId.get(normalizeCompareId(props.pt_id)) || null
    const useTrial = relatedTrial || props
    const referenceVolume = Number(props.reference_vol_m3)
    const computedTrial = computeVqTrial(useTrial.vol_m3, useTrial.q_m3s)
    const vqConclusion =
      useTrial.vq_grade ||
      computedTrial?.gradeLabel ||
      (useTrial.vol_m3 && useTrial.q_m3s ? '已输入 V/Q' : '尚未试算')
    const rows = [
      ['点位编号', safeText(props.pt_id)],
      ['跨批关联编号', safeText(props.ref_id)],
      ['所属斜坡单元', `SU_${safeText(props.su_id)}`],
      ['经度', safeFormat(props.lon)],
      ['纬度', safeFormat(props.lat)],
      ['滑坡易发等级', safeText(props.susc_cn || ICE_ROCK_SUSC_LABELS[props.susc_lvl])],
      ['试算体积 V (m³)', safeFormat(useTrial.vol_m3)],
      ['主河年径流 Q (m³/s)', safeFormat(useTrial.q_m3s)],
      ['堵江试算结论', safeText(vqConclusion)],
    ]
    const actions = []
    if (props.su_id) {
      actions.push({
        label: '步骤一：斜坡单元',
        onClick: () => goStage1Slope(props.su_id),
      })
    }
    if (zoneBySu(props.su_id)) {
      actions.push({
        label: '步骤二：流速筛选',
        onClick: () => goStage2Zone(props.su_id),
      })
    }
    actions.push({
      label: 'V–Q 堵江试算',
      onClick: () => onOpenVq?.({ ...props, ...useTrial }),
    })
    showPopup({
      title: `PT-${safeText(props.pt_id)} · ${safeText(props.name || '风险源点')}`,
      badge: safeText(props.origin_cn || ICE_ROCK_ORIGIN_LABELS[origin] || '风险源点'),
      badgeColor: ICE_ROCK_ORIGIN_COLORS[origin] || '#38bdf8',
      rows,
      hint: Number.isFinite(referenceVolume) && referenceVolume > 0
        ? '已预置演示 V/Q（V 采用参考失稳体积），可打开 V–Q 堵江试算手动调整；原始上传文件不会被修改。'
        : '已预置演示 V/Q，可打开 V–Q 堵江试算手动调整；原始上传文件不会被修改。',
      actions,
    })
  }
  const showZonePopup = props => {
    if (!props) return
    const suId = props.su_id
    const relatedPoints = pointsBySu(suId)
    const relatedPoint = relatedPoints[0] || null
    const rows = [
      ['斜坡单元', `SU_${safeText(suId)}`],
      ['单元面积 (km²)', safeFormat(props.area_km2)],
      ['滑坡易发等级', safeText(props.susc_cn || ICE_ROCK_SUSC_LABELS[props.susc_lvl])],
      ['冰川覆盖像元数', safeFormat(props.n_ice)],
      ['有效流速像元数', safeFormat(props.n_speed)],
      ['冰川平均流速 (m/a)', safeFormat(props.v_mean)],
      ['冰川最大流速 (m/a)', safeFormat(props.v_max)],
      ['历史冰岩崩记录数', safeFormat(props.hist_n)],
      ['风险区代码', safeText(props.ice_code)],
      ['风险区类别', safeText(props.ice_cn || ICE_ROCK_CODE_LABELS[props.ice_code])],
      ['代表源斑面积 (km²)', safeFormat(props.src_km2)],
      ['后端汇水面积 (km²)', safeFormat(props.rear_km2)],
      ['后端缓坡面积 (km²)', safeFormat(props.flat_km2)],
      ['后端汇水面积比', safeFormat(props.ratio)],
      ['具备连续缓坡', formatBoolean(props.gentle)],
    ]
    const actions = [{
      label: '步骤一：斜坡单元',
      onClick: () => goStage1Slope(suId),
    }]
    if (relatedPoint) {
      actions.push({
        label: relatedPoints.length > 1 ? `步骤三：风险源点（${relatedPoints.length}）` : '步骤三：风险源点',
        onClick: () => goStage3Point(relatedPoint.properties),
      })
    }
    showPopup({
      title: `冰岩崩风险区 SU_${safeText(suId)}`,
      badge: safeText(props.ice_cn || ICE_ROCK_CODE_LABELS[props.ice_code] || '风险区'),
      badgeColor: ZONE_COLOR,
      rows,
      hint: props.ratio !== null && props.ratio !== undefined
        ? `步骤四汇水核查：${Number(props.ratio) > 4 ? '后端汇水面积比大于 4' : '后端汇水面积比未超过 4'}；可查看所属斜坡单元或关联风险源点。`
        : '该单元未提取到符合条带的代表陡坡源斑，步骤四指标留空；仍可查看所属斜坡单元。',
      actions,
    })
  }
  const showSlopePopup = props => {
    if (!props) return
    const zone = zoneBySu(props.su_id)
    const relatedPoints = pointsBySu(props.su_id)
    const relatedPoint = relatedPoints[0] || null
    const relatedEvidence = evidenceBySu(props.su_id)
    const rows = [
      ['斜坡单元编号', `SU_${safeText(props.su_id)}`],
      ['单元面积 (km²)', safeFormat(props.area_km2)],
      ['滑坡易发代码', safeText(props.susc_lvl)],
      ['滑坡易发等级', safeText(props.susc_cn || ICE_ROCK_SUSC_LABELS[props.susc_lvl])],
      ['冰岩崩风险区代码', safeText(props.ice_code)],
      ['冰岩崩风险区类别', safeText(props.ice_cn || ICE_ROCK_CODE_LABELS[props.ice_code])],
      ['是否入选冰岩崩风险区', props.has_risk_zone ? '是' : '否'],
      ['关联风险源点', relatedPoints.length ? relatedPoints.map(point => `PT-${point.properties.pt_id} ${point.properties.name || ''}`.trim()).join('、') : '无'],
      ['关联地形证据面', relatedEvidence.length ? relatedEvidence.map(item => item.properties.evid_cn || ICE_ROCK_EVIDENCE_STYLES[item.properties.evid_type]?.label || '证据面').join('、') : '无'],
    ]
    const actions = []
    if (zone) {
      actions.push({
        label: '步骤二：冰岩崩流速筛选',
        onClick: () => goStage2Zone(props.su_id),
      })
    }
    if (relatedPoint) {
      actions.push({
        label: '步骤三：汇水与堵江校核',
        onClick: () => goStage3Point(relatedPoint.properties),
      })
    }
    showPopup({
      title: `斜坡单元 SU_${safeText(props.su_id)}`,
      badge: safeText(props.susc_cn || '斜坡单元'),
      badgeColor: ICE_ROCK_SUSC_COLORS[props.susc_lvl] || '#38bdf8',
      rows,
      hint: props.has_risk_zone
        ? '该单元已入选冰岩崩风险区，可转入步骤二查看流速筛选，或前往步骤三查看关联点位与堵江校核。'
        : '该单元未入选冰岩崩风险区；如有调查点位，可前往步骤三查看。',
      actions,
    })
  }
  const showEvidencePopup = props => {
    if (!props) return
    const style = ICE_ROCK_EVIDENCE_STYLES[props.evid_type] || { label: props.evid_cn || '地形证据', color: '#38bdf8' }
    const relatedPoints = pointsBySu(props.su_id)
    const relatedPoint = relatedPoints[0] || null
    const actions = [{
      label: '步骤一：斜坡单元',
      onClick: () => goStage1Slope(props.su_id),
    }]
    if (zoneBySu(props.su_id)) {
      actions.push({
        label: '步骤二：冰岩崩风险区',
        onClick: () => goStage2Zone(props.su_id),
      })
    }
    if (relatedPoint) {
      actions.push({
        label: '步骤三：风险源点',
        onClick: () => goStage3Point(relatedPoint.properties),
      })
    }
    showPopup({
      title: `地形证据 · SU_${safeText(props.su_id)}`,
      badge: safeText(props.evid_cn || style.label),
      badgeColor: style.color,
      rows: [
        ['证据类型', safeText(props.evid_cn || style.label)],
        ['证据说明', safeText(props.evid_desc)],
        ['所属斜坡单元', `SU_${safeText(props.su_id)}`],
        ['证据区面积 (km²)', safeFormat(props.area_km2)],
        ['源斑面积 (km²)', safeFormat(props.src_km2)],
        ['后端汇水面积 (km²)', safeFormat(props.rear_km2)],
        ['后端缓坡面积 (km²)', safeFormat(props.flat_km2)],
        ['后端汇水面积比', safeFormat(props.ratio)],
        ['冰川最大流速 (m/a)', safeFormat(props.v_max_ma)],
      ],
      hint: '地形证据面来自交付成果，颜色对应陡坡源斑、后端汇水和后端缓坡。',
      actions,
    })
  }
  const flyToBounds = bounds => {
    const viewer = getViewer()
    if (!viewer || !bounds) return
    const lonPad = Math.max((bounds.maxLon - bounds.minLon) * 0.18, 0.015)
    const latPad = Math.max((bounds.maxLat - bounds.minLat) * 0.18, 0.015)
    viewer.camera.flyTo({
      destination: Cesium.Rectangle.fromDegrees(
        bounds.minLon - lonPad,
        bounds.minLat - latPad,
        bounds.maxLon + lonPad,
        bounds.maxLat + latPad,
      ),
      duration: 1.1,
    })
  }

  const applyScopeToLayers = suId => {
    const target = normalizeSuId(suId)
    for (const source of [zoneDataSource, zoneOutlineDataSource, evidenceDataSource, pointDataSource]) {
      for (const entity of source?.entities?.values || []) {
        const entitySuId = normalizeSuId(entity.iceRockRiskProps?.su_id ?? entity.iceRockRiskSuId)
        entity.show = !target || entitySuId === target
      }
    }
  }

  const highlightRelatedScope = suId => {
    clearHighlight()
    const target = normalizeSuId(suId)
    if (!target) return
    const unitEntry = slopeEntries.find(entry => normalizeSuId(entry.feature.properties?.su_id) === target)
    if (unitEntry) appendPolygonHighlight(unitEntry.feature, { color: '#ffe066', width: 4 })
    const zone = zoneBySu(target)
    if (zone) appendPolygonHighlight(zone, { color: '#7fe7ff', width: 5 })
    for (const feature of pointsBySu(target)) {
      appendPointHighlight(feature, { color: '#ffe066', size: 22 })
    }
  }

  const setRelatedScope = suId => {
    const target = normalizeSuId(suId)
    relatedSuId = target
    applyScopeToLayers(target)
    highlightRelatedScope(target)
    onRelatedScopeChange?.(target)
    return target
  }

  const focusSlopeUnit = suId => {
    const target = normalizeSuId(suId)
    const entry = slopeEntries.find(item => normalizeSuId(item.feature.properties?.su_id) === target)
    if (!entry) return false
    flyToBounds(entry.feature.properties?.bounds || entry.bounds)
    showSlopePopup(entry.feature.properties)
    return true
  }

  const focusZone = suId => {
    const zone = zoneBySu(suId)
    if (!zone) return false
    flyToBounds(zone.properties?.bounds)
    showZonePopup(zone.properties)
    return true
  }

  const showRelatedSummaryPopup = suId => {
    const target = normalizeSuId(suId)
    const unitEntry = slopeEntries.find(item => normalizeSuId(item.feature.properties?.su_id) === target)
    const unit = unitEntry?.feature?.properties || {}
    const zone = zoneBySu(target)
    const points = pointsBySu(target)
    const evidence = evidenceBySu(target)
    const actions = []
    if (zone) {
      actions.push({
        label: '查看冰岩崩风险区',
        onClick: () => focusZone(target),
      })
    }
    if (points.length) {
      actions.push({
        label: `查看风险源点${points.length > 1 ? `（${points.length}）` : ''}`,
        onClick: () => {
          if (unitEntry) flyToBounds(unit.properties?.bounds || unitEntry.bounds)
          showPointPopup(points[0].properties)
        },
      })
    }
    actions.push({
      label: '显示全部结果',
      onClick: () => setRelatedScope(''),
    })
    showPopup({
      title: `关联结果 · SU_${safeText(target)}`,
      badge: '联动聚焦',
      badgeColor: '#7fe7ff',
      rows: [
        ['斜坡单元', `SU_${safeText(target)}`],
        ['滑坡易发等级', safeText(unit.susc_cn || ICE_ROCK_SUSC_LABELS[unit.susc_lvl])],
        ['冰岩崩风险区', zone ? safeText(zone.properties.ice_cn || ICE_ROCK_CODE_LABELS[zone.properties.ice_code] || '已入选') : '无'],
        ['关联风险源点', points.length ? points.map(point => `PT-${point.properties.pt_id} ${point.properties.name || ''}`.trim()).join('、') : '无'],
        ['地形证据面', evidence.length ? evidence.map(item => item.properties.evid_cn || ICE_ROCK_EVIDENCE_STYLES[item.properties.evid_type]?.label || '证据面').join('、') : '无'],
      ],
      hint: '已聚焦当前斜坡单元的关联风险区、风险点和地形证据面；点击“显示全部结果”恢复全部结果。',
      actions,
    })
  }

  const ensureClickHandler = () => {
    const viewer = getViewer()
    if (clickHandler || !viewer?.scene) return
    clickHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)
    clickHandler.setInputAction(movement => {
      const picked = viewer.scene.pick(movement.position)
      const entity = Cesium.defined(picked) && picked.id ? picked.id : null
      const lonLat = positionLonLat(movement.position)

      if (displayMode === 'stage1') {
        if (!lonLat) {
          clearHighlight()
          return
        }
        const slopeFeature = findFeatureAt(slopeEntries, lonLat[0], lonLat[1])
        if (!slopeFeature) {
          clearHighlight()
          return
        }
        onResultClick?.()
        highlightPolygonFeature(slopeFeature, { color: '#ffe066', width: 4 })
        showSlopePopup(slopeFeature.properties)
        viewer.selectedEntity = undefined
        return
      }

      if (displayMode === 'stage2') {
        const zoneFeature = entity?.iceRockRiskZoneTag
          ? { geometry: entity.iceRockRiskGeometry, properties: entity.iceRockRiskProps }
          : (lonLat ? findFeatureAt(zoneEntries, lonLat[0], lonLat[1]) : null)
        if (!zoneFeature) {
          clearHighlight()
          return
        }
        onResultClick?.()
        highlightPolygonFeature(zoneFeature, { color: '#ffe066', width: 4 })
        showZonePopup(zoneFeature.properties)
        viewer.selectedEntity = undefined
        return
      }

      if (entity?.iceRockRiskPointTag) {
        onResultClick?.()
        highlightPointFeature({ geometry: entity.iceRockRiskGeometry, properties: entity.iceRockRiskProps })
        showPointPopup(entity.iceRockRiskProps)
        viewer.selectedEntity = undefined
        return
      }
      if (entity?.iceRockRiskEvidenceTag) {
        onResultClick?.()
        highlightPolygonFeature({ geometry: entity.iceRockRiskGeometry, properties: entity.iceRockRiskProps })
        showEvidencePopup(entity.iceRockRiskProps)
        viewer.selectedEntity = undefined
        return
      }
      if (lonLat) {
        const pointFeature = findPointAt(pointFeatures, lonLat[0], lonLat[1])
        if (pointFeature) {
          onResultClick?.()
          highlightPointFeature(pointFeature)
          showPointPopup(pointFeature.properties)
          viewer.selectedEntity = undefined
          return
        }
      }
      clearHighlight()    }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
  }

  const addAreaEntities = (dataSource, features, tagName, styleFor) => {
    for (const feature of features) {
      const props = feature.properties || {}
      const style = styleFor(props) || {}
      const fill = Cesium.Color.fromCssColorString(style.fill || '#38bdf8').withAlpha(style.fillAlpha ?? 0.5)
      const outline = Cesium.Color.fromCssColorString(style.outline || style.fill || '#38bdf8').withAlpha(style.outlineAlpha ?? 0.9)
      for (const polygon of featurePolygons(feature.geometry)) {
        const hierarchy = polygonHierarchy(polygon)
        if (!hierarchy) continue
        const entity = dataSource.entities.add({
          polygon: {
            hierarchy,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            material: new Cesium.ColorMaterialProperty(fill),
            outline: Boolean(style.outlineAlpha),
            outlineColor: outline,
            outlineWidth: style.outlineWidth ?? 1.5,
          },
        })
        entity.iceRockRiskTag = true
        entity[tagName] = true
        entity.iceRockRiskProps = props
        entity.iceRockRiskGeometry = { type: 'Polygon', coordinates: polygon }
      }
    }
  }

  const addZoneOutlineEntities = features => {
    if (!zoneOutlineDataSource) return
    for (const feature of features) {
      const featureSuId = normalizeSuId(feature.properties?.su_id)
      for (const ring of featureRings(feature.geometry)) {
        const positions = ringPositions(ring)
        if (!positions) continue
        const entity = zoneOutlineDataSource.entities.add({
          polyline: {
            positions,
            width: 3,
            material: Cesium.Color.fromCssColorString(ZONE_OUTLINE_COLOR).withAlpha(0.95),
            clampToGround: true,
          },
        })
        entity.iceRockRiskDecorTag = true
        entity.iceRockRiskSuId = featureSuId
      }
    }
  }

  const addPointEntities = features => {
    if (!pointDataSource) return
    for (const feature of features) {
      const props = feature.properties || {}
      const geometryCoords = feature.geometry?.type === 'Point' ? feature.geometry.coordinates : null
      const lon = Number(props.lon ?? geometryCoords?.[0])
      const lat = Number(props.lat ?? geometryCoords?.[1])
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue
      const grade = resolvePointVqGrade(props)
      const color = Cesium.Color.fromCssColorString(grade.color)
      const entity = pointDataSource.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
        point: {
          pixelSize: 11,
          color,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: `PT-${props.pt_id || ''}`,
          font: '12px sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.fromCssColorString('#06192b'),
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -18),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          showBackground: true,
          backgroundColor: Cesium.Color.fromCssColorString('#06192b').withAlpha(0.72),
          backgroundPadding: new Cesium.Cartesian2(4, 2),
        },
      })
      entity.iceRockRiskTag = true
      entity.iceRockRiskPointTag = true
      entity.iceRockRiskProps = props
      entity.iceRockRiskGeometry = { type: 'Point', coordinates: [lon, lat] }
    }
  }

  const applyStageStyles = stage => {
    if (baseImageryLayer) {
      baseImageryLayer.show = true
      baseImageryLayer.alpha = stage === 'stage1' ? 0.96 : 0.5
    }
    if (zoneDataSource) zoneDataSource.show = stage !== 'stage1'
    if (zoneOutlineDataSource) zoneOutlineDataSource.show = false
    if (evidenceDataSource) evidenceDataSource.show = false
    if (pointDataSource) pointDataSource.show = stage === 'stage3'
    if (highlightDataSource) highlightDataSource.show = true

    if (!zoneDataSource) return
    for (const entity of zoneDataSource.entities.values) {
      if (!entity.polygon) continue
      if (stage === 'stage2') {
        const susc = Number(entity.iceRockRiskProps?.susc_lvl)
        const color = Cesium.Color.fromCssColorString(ICE_ROCK_SUSC_COLORS[susc] || '#868e96')
        entity.polygon.material = color.withAlpha(0.88)
        entity.polygon.outline = true
        entity.polygon.outlineColor = Cesium.Color.fromCssColorString('#0b1f33').withAlpha(0.85)
        entity.polygon.outlineWidth = 1
      } else {
        const color = Cesium.Color.fromCssColorString('#e45b5b')
        entity.polygon.material = color.withAlpha(0.14)
        entity.polygon.outline = false
        entity.polygon.outlineWidth = 0
      }
    }
  }

  const setDisplayMode = mode => {
    const next = normalizeStage(mode)
    displayMode = next
    clearHighlight()
    applyStageStyles(next)
    onDisplayModeChange?.(next)
  }

  const goStage1Slope = suId => {
    const target = normalizeSuId(suId)
    const entry = slopeEntries.find(item => normalizeSuId(item.feature.properties?.su_id) === target)
    if (!entry) return false
    setDisplayMode('stage1')
    flyToBounds(entry.feature.properties?.bounds || entry.bounds)
    highlightPolygonFeature(entry.feature, { color: '#ffe066', width: 4 })
    showSlopePopup(entry.feature.properties)
    return true
  }

  const goStage2Zone = suId => {
    const zone = zoneBySu(suId)
    if (!zone) return false
    setDisplayMode('stage2')
    flyToBounds(zone.properties?.bounds)
    highlightPolygonFeature(zone, { color: '#ffe066', width: 4 })
    showZonePopup(zone.properties)
    return true
  }

  const goStage3Point = pointInput => {
    const inputProps = pointInput?.properties || pointInput
    const ptId = normalizeCompareId(inputProps?.pt_id)
    const pointFeature = pointFeatures.find(feature => normalizeCompareId(feature.properties?.pt_id) === ptId)
    if (!pointFeature) return false
    const props = pointFeature.properties || inputProps
    const unitEntry = slopeEntries.find(item => normalizeSuId(item.feature.properties?.su_id) === normalizeSuId(props.su_id))
    setDisplayMode('stage3')
    flyToBounds(unitEntry?.feature?.properties?.bounds || unitEntry?.bounds)
    highlightPointFeature(pointFeature)
    showPointPopup(props)
    return true
  }
  const load = async payload => {
    if (!payload?.slopeUnits?.features?.length) throw new Error('没有可显示的斜坡单元结果')
    if (!payload?.riskZones?.features?.length) throw new Error('没有可显示的冰岩崩风险区结果')
    if (!payload?.points?.features?.length) throw new Error('没有可显示的风险源点结果')
    const viewer = getViewer()
    if (!viewer?.scene || !viewer?.dataSources) throw new Error('地图尚未初始化')

    remove()
    slopeFeatures = payload.slopeUnits.features
    zoneFeatures = payload.riskZones.features
    evidenceFeatures = payload.evidence?.features || []
    pointFeatures = payload.points.features
    slopeEntries = featureEntries(payload.slopeUnits)
    zoneEntries = featureEntries(payload.riskZones)
    evidenceEntries = featureEntries(payload.evidence || { features: [] })
    trialByPointId = new Map()

    const slopeBounds = slopeFeatures.reduce((acc, feature) => {
      const bounds = feature.properties?.bounds || geometryBounds(feature.geometry)
      if (!bounds) return acc
      return acc ? {
        minLon: Math.min(acc.minLon, bounds.minLon),
        minLat: Math.min(acc.minLat, bounds.minLat),
        maxLon: Math.max(acc.maxLon, bounds.maxLon),
        maxLat: Math.max(acc.maxLat, bounds.maxLat),
      } : { ...bounds }
    }, null)
    const canvasInfo = drawSlopeUnitsCanvas(payload.slopeUnits, slopeBounds)
    if (canvasInfo) {
      const provider = new Cesium.SingleTileImageryProvider({
        url: canvasInfo.canvas.toDataURL('image/png'),
        rectangle: Cesium.Rectangle.fromDegrees(slopeBounds.minLon, slopeBounds.minLat, slopeBounds.maxLon, slopeBounds.maxLat),
        tileWidth: canvasInfo.width,
        tileHeight: canvasInfo.height,
      })
      baseImageryLayer = viewer.scene.imageryLayers.addImageryProvider(provider)
      baseImageryLayer.iceRockRiskBaseTag = true
    }

    zoneDataSource = new Cesium.CustomDataSource(SOURCE_NAMES.zone)
    zoneOutlineDataSource = new Cesium.CustomDataSource(SOURCE_NAMES.zoneOutline)
    evidenceDataSource = new Cesium.CustomDataSource(SOURCE_NAMES.evidence)
    pointDataSource = new Cesium.CustomDataSource(SOURCE_NAMES.points)
    highlightDataSource = new Cesium.CustomDataSource(SOURCE_NAMES.highlight)
    await viewer.dataSources.add(zoneDataSource)
    await viewer.dataSources.add(zoneOutlineDataSource)
    await viewer.dataSources.add(evidenceDataSource)
    evidenceDataSource.show = false
    await viewer.dataSources.add(pointDataSource)
    await viewer.dataSources.add(highlightDataSource)

    addAreaEntities(zoneDataSource, zoneFeatures, 'iceRockRiskZoneTag', () => ({
      fill: ZONE_COLOR,
      fillAlpha: 0.52,
      outline: ZONE_OUTLINE_COLOR,
      outlineAlpha: 0.95,
      outlineWidth: 2.5,
    }))
    addZoneOutlineEntities(zoneFeatures)
    addAreaEntities(evidenceDataSource, evidenceFeatures, 'iceRockRiskEvidenceTag', props => {
      const style = ICE_ROCK_EVIDENCE_STYLES[props.evid_type] || { color: '#38bdf8' }
      return {
        fill: style.color,
        fillAlpha: 0.45,
        outline: style.color,
        outlineAlpha: 0.95,
        outlineWidth: 2,
      }
    })
    addPointEntities(pointFeatures)
    onStatsChange?.(buildRiskStats())

    viewer.dataSources.raiseToTop(pointDataSource)
    viewer.dataSources.raiseToTop(highlightDataSource)
    setDisplayMode('stage1')
    relatedSuId = ''
    applyScopeToLayers('')
    onRelatedScopeChange?.('')
    ensureClickHandler()
    onLegendChange?.(true)

    if (zoneBoundsFromFeatures(zoneFeatures)) flyToBounds(zoneBoundsFromFeatures(zoneFeatures))
    return { slopeCount: slopeFeatures.length, zoneCount: zoneFeatures.length }
  }

  const zoneBoundsFromFeatures = features => features.reduce((acc, feature) => {
    const bounds = feature.properties?.bounds || geometryBounds(feature.geometry)
    if (!bounds) return acc
    return acc ? {
      minLon: Math.min(acc.minLon, bounds.minLon),
      minLat: Math.min(acc.minLat, bounds.minLat),
      maxLon: Math.max(acc.maxLon, bounds.maxLon),
      maxLat: Math.max(acc.maxLat, bounds.maxLat),
    } : { ...bounds }
  }, null)

  const containsPosition = position => {
    const viewer = getViewer()
    if (!viewer?.scene || !position) return false
    const picked = viewer.scene.pick(position)
    const entity = Cesium.defined(picked) && picked.id ? picked.id : null
    const lonLat = positionLonLat(position)

    if (displayMode === 'stage1') {
      return Boolean(lonLat && findFeatureAt(slopeEntries, lonLat[0], lonLat[1]))
    }
    if (displayMode === 'stage2') {
      if (entity?.iceRockRiskZoneTag || entity?.iceRockRiskDecorTag) return true
      return Boolean(lonLat && findFeatureAt(zoneEntries, lonLat[0], lonLat[1]))
    }
    if (entity?.iceRockRiskTag || entity?.iceRockRiskDecorTag) return true
    if (!lonLat) return false
    if (findPointAt(pointFeatures, lonLat[0], lonLat[1])) return true
    return false
  }
  const applyPointTrial = ({ ptId, v, q, result } = {}) => {
    const id = normalizeCompareId(ptId)
    if (!id) return false
    const feature = pointFeatures.find(item => normalizeCompareId(item.properties?.pt_id) === id)
    if (!feature) return false
    const computed = computeVqTrial(v, q)
    const gradeKeyRaw = String(
      result?.gradeKey || computed?.gradeKey || feature.properties?.vq_grade_key || '',
    ).trim()
    const gradeKey = ICE_ROCK_VQ_GRADE_ORDER.includes(gradeKeyRaw) ? gradeKeyRaw : 'veryLow'
    const gradeLabel = String(
      result?.gradeLabel || computed?.gradeLabel || feature.properties?.vq_grade || '',
    ).trim()
    const badgeColor =
      result?.badgeColor || computed?.badgeColor || ICE_ROCK_VQ_GRADE_COLORS[gradeKey] || '#22c55e'
    const trialRecord = {
      ...(result || {}),
      vol_m3: v,
      q_m3s: q,
      vq_grade: gradeLabel,
      vq_grade_key: gradeKey,
      vq_ratio: result?.ratio ?? computed?.ratio ?? null,
      vq_badge_color: badgeColor,
    }
    trialByPointId.set(id, trialRecord)
    feature.properties = { ...feature.properties, ...trialRecord }
    const entity = pointDataSource?.entities?.values?.find(
      item => normalizeCompareId(item.iceRockRiskProps?.pt_id) === id,
    )
    if (entity) {
      entity.iceRockRiskProps = { ...feature.properties }
      const grade = resolvePointVqGrade(feature.properties)
      if (entity.point) {
        const color = Cesium.Color.fromCssColorString(grade.color)
        entity.point.color = new Cesium.ConstantProperty(color)
        entity.point.outlineColor = new Cesium.ConstantProperty(Cesium.Color.WHITE)
      }
    }
    onStatsChange?.(buildRiskStats())
    return true
  }

  return {
    load,
    remove,
    setDisplayMode,
    setRelatedScope,
    focusSlopeUnit,
    focusZone,
    applyPointTrial,
    containsPosition,
    isActive: () => Boolean(zoneDataSource),
    getDisplayMode: () => displayMode,
    getRelatedScope: () => relatedSuId,
  }
}