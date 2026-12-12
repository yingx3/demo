import * as Cesium from 'cesium'

export const GULLY_DAM_RESULT_SOURCE = 'GullyDamPredictionResult'
export const GULLY_DAM_RESULT_LEGEND_ID = 'gully-dam-prediction-result'
const GULLY_DAM_HIGHLIGHT_SOURCE = 'GullyDamSelectionHighlight'
const GULLY_DAM_OVERLAY_OUTLINE_SOURCE = 'GullyDamOverlayOutline'

const HAZ_COLORS = {
  I: '#ff4d4f',
  II: '#ff9f43',
  III: '#f3d34a',
  IV: '#27c9a5',
}
const hazardKey = label => {
  const value = String(label || '')
  if (value.includes('Ⅰ')) return 'I'
  if (value.includes('Ⅱ')) return 'II'
  if (value.includes('Ⅲ')) return 'III'
  if (value.includes('Ⅳ')) return 'IV'
  return ''
}

export function createGullyDamResultLayerManager({
  getViewer,
  showPopup,
  formatValue,
  onLegendChange,
  onResultClick,
  onEditResult,
  onOpenParentResult,
}) {
  let dataSource = null
  let clickHandler = null
  let highlightDataSource = null
  let overlayOutlineDataSource = null
  let resultFeatures = []
  let overlayMode = false

  const remove = () => {
    const viewer = getViewer()
    const sources = viewer?.dataSources?._dataSources || []
    for (let i = sources.length - 1; i >= 0; i--) {
      if (sources[i]?.name === GULLY_DAM_RESULT_SOURCE) {
        viewer.dataSources.remove(sources[i], true)
      }
    }
    if (clickHandler) {
      clickHandler.destroy()
      clickHandler = null
    }
    if (highlightDataSource) {
      viewer?.dataSources?.remove(highlightDataSource, true)
    }
    if (overlayOutlineDataSource) {
      viewer?.dataSources?.remove(overlayOutlineDataSource, true)
    }
    dataSource = null
    highlightDataSource = null
    overlayOutlineDataSource = null
    resultFeatures = []
    overlayMode = false
    onLegendChange?.(false)
  }

  const pointInRing = (point, ring) => {
    let inside = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = Number(ring[i][0])
      const yi = Number(ring[i][1])
      const xj = Number(ring[j][0])
      const yj = Number(ring[j][1])
      const intersects = ((yi > point[1]) !== (yj > point[1])) &&
        (point[0] < ((xj - xi) * (point[1] - yi)) / ((yj - yi) || Number.EPSILON) + xi)
      if (intersects) inside = !inside
    }
    return inside
  }

  const pointInPolygon = (point, polygon) => {
    if (!Array.isArray(polygon) || !polygon.length || !pointInRing(point, polygon[0])) return false
    for (let i = 1; i < polygon.length; i++) {
      if (pointInRing(point, polygon[i])) return false
    }
    return true
  }

  const featureContains = (feature, point) => {
    const geometry = feature?.geometry
    if (!geometry) return false
    if (geometry.type === 'Polygon') return pointInPolygon(point, geometry.coordinates)
    if (geometry.type === 'MultiPolygon') {
      return geometry.coordinates.some(polygon => pointInPolygon(point, polygon))
    }
    return false
  }

  const positionLonLat = position => {
    const viewer = getViewer()
    const scene = viewer?.scene
    if (!scene) return null
    const ray = scene.camera.getPickRay(position)
    const cartesian = ray
      ? scene.globe.pick(ray, scene) || scene.camera.pickEllipsoid(position, scene.globe.ellipsoid)
      : scene.camera.pickEllipsoid(position, scene.globe.ellipsoid)
    if (!cartesian) return null
    const carto = Cesium.Cartographic.fromCartesian(cartesian)
    return [Cesium.Math.toDegrees(carto.longitude), Cesium.Math.toDegrees(carto.latitude)]
  }

  const featureAtPosition = position => {
    const lonLat = positionLonLat(position)
    if (!lonLat) return null
    return resultFeatures.find(feature => featureContains(feature, lonLat)) || null
  }

  const containsPosition = position => Boolean(featureAtPosition(position))

  const clearSelectionHighlight = () => {
    if (highlightDataSource) highlightDataSource.entities.removeAll()
  }

  const featureRings = feature => {
    const geometry = feature?.geometry
    if (!geometry) return []
    if (geometry.type === 'Polygon') return geometry.coordinates || []
    if (geometry.type === 'MultiPolygon') {
      return (geometry.coordinates || []).flatMap(polygon => polygon || [])
    }
    return []
  }

  const addHighlightPositions = positions => {
    if (!Array.isArray(positions) || positions.length < 2) return
    highlightDataSource?.entities.add({
      gullyDamHighlightTag: true,
      polyline: {
        positions,
        width: 5,
        material: Cesium.Color.fromCssColorString('#ffe066'),
        clampToGround: true,
      },
    })
  }

  const highlightFeature = feature => {
    clearSelectionHighlight()
    if (!feature) return
    for (const ring of featureRings(feature)) {
      if (!Array.isArray(ring) || ring.length < 2) continue
      const degrees = ring.flatMap(point => [Number(point[0]), Number(point[1])])
      addHighlightPositions(Cesium.Cartesian3.fromDegreesArray(degrees))
    }
  }

  const highlightEntity = entity => {
    clearSelectionHighlight()
    const hierarchy = entity?.polygon?.hierarchy?.getValue?.(getViewer()?.clock?.currentTime)
    if (!hierarchy) return
    addHighlightPositions(hierarchy.positions)
    for (const hole of hierarchy.holes || []) {
      addHighlightPositions(hole.positions)
    }
  }
  const showResultPopup = source => {
    const viewer = getViewer()
    const props = source?.gullyDamProps || source?.properties || source || {}
    const hazLabel = props.haz_label || '—'
    const pick = (...keys) => {
      for (const key of keys) {
        if (props[key] !== undefined && props[key] !== null && props[key] !== '') return props[key]
      }
      return null
    }
    showPopup({
      title: pick('gully_name', 'sample_id', 'basin_code') || '堵江预测结果',
      badge: '堵江预测',
      badgeColor: HAZ_COLORS[hazardKey(hazLabel)] || '#38e1ff',
      rows: [
        ['沟谷/样本', pick('gully_name', 'sample_id') || '—'],
        ['所属流域', pick('v4_id', 'v4Id', 'parent_code', 'basin_code') || '—'],
        ['样本分组', pick('basin_code') || '—'],
        ['受纳主河', pick('receiver') || '—'],
        ['堵江危险等级', hazLabel],
        ['A 级（易发性）', pick('a_lvl', 'grade_A', 'stage1_a') || '—'],
        ['B 级（CF 判据）', pick('b_lvl') || '—'],
        ['计算结论', props.cf_stat || '—'],
        ['主河流量 Qm', formatValue(pick('Qm', 'qm'))],
        ['主河宽度 Bm', formatValue(pick('Bm', 'bm'))],
        ['支沟流量 Qb', formatValue(pick('Qb', 'qb'))],
        ['支沟宽度 Bb', formatValue(pick('Bb', 'bb'))],
        ['入汇角 θ', formatValue(pick('theta_deg', 'theta'))],
        ['单宽流量比 FR', formatValue(pick('FR', 'fr'))],
        ['堵江综合判据 CF', formatValue(pick('CF', 'cf'))],
        ['临界流量比 K', formatValue(pick('K_ratio', 'k_ratio'))],
        ['CF阈值', formatValue(props.cf_threshold)],
      ],
      actions: [
        {
          label: '编辑参数并试算',
          onClick: () => onEditResult?.({ ...props }),
        },
        ...(pick('v4_id', 'v4Id', 'parent_code', 'basin_code')
          ? [{
              label: '查看所属流域',
              onClick: () => onOpenParentResult?.(pick('v4_id', 'v4Id', 'parent_code', 'basin_code')),
            }]
          : []),
      ],
    })
    if (viewer) viewer.selectedEntity = undefined
  }
  const ensureClickHandler = () => {
    if (clickHandler) return
    const viewer = getViewer()
    if (!viewer?.scene) return
    clickHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)
    clickHandler.setInputAction(movement => {
      const picked = viewer.scene.pick(movement.position)
      const entity = Cesium.defined(picked) && picked.id ? picked.id : null
      if (entity?.gullyDamTag) {
        onResultClick?.()
        highlightEntity(entity)
        showResultPopup(entity)
        return
      }
      const feature = featureAtPosition(movement.position)
      if (feature) {
        onResultClick?.()
        highlightFeature(feature)
        showResultPopup(feature)
        return
      }
      clearSelectionHighlight()
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
  }

  const load = async (geojson, summary) => {
    if (!geojson?.features?.length) throw new Error('堵江模型未返回可显示的 GeoJSON 结果')
    const viewer = getViewer()
    if (!viewer?.dataSources) throw new Error('地图尚未初始化')
    remove()
    dataSource = await Cesium.GeoJsonDataSource.load(geojson, {
      clampToGround: true,
      strict: false,
    })
    resultFeatures = geojson.features
    highlightDataSource = new Cesium.CustomDataSource(GULLY_DAM_HIGHLIGHT_SOURCE)
    viewer.dataSources.add(highlightDataSource)
    dataSource.name = GULLY_DAM_RESULT_SOURCE
    dataSource.show = true
    viewer.dataSources.add(dataSource)
    highlightDataSource.show = true
    const now = viewer.clock.currentTime
    for (let index = 0; index < dataSource.entities.values.length; index++) {
      const entity = dataSource.entities.values[index]
      const props = entity.properties?.getValue?.(now) || {}
      entity.gullyDamTag = true
      entity.gullyDamProps = props
      if (!entity.polygon) continue
      const level = hazardKey(props.haz_label)
      const color = Cesium.Color.fromCssColorString(HAZ_COLORS[level] || '#6f8fa8')
      entity.polygon.material = color.withAlpha(level ? 0.68 : 0.16)
      entity.polygon.outline = true
      entity.polygon.outlineColor = level
        ? Cesium.Color.fromCssColorString('#06192b').withAlpha(0.92)
        : color.withAlpha(0.85)
      entity.polygon.outlineWidth = level ? 1.5 : 1
    }
    ensureClickHandler()
    setOverlayMode(overlayMode)
    onLegendChange?.(true)
    await viewer.flyTo(dataSource)
    return { dataSource, summary }
  }

  const clearOverlayOutlines = () => {
    overlayOutlineDataSource?.entities.removeAll()
  }

  const rebuildOverlayOutlines = () => {
    clearOverlayOutlines()
    const viewer = getViewer()
    if (!viewer || !resultFeatures.length) return
    if (!overlayOutlineDataSource) {
      overlayOutlineDataSource = new Cesium.CustomDataSource(GULLY_DAM_OVERLAY_OUTLINE_SOURCE)
      viewer.dataSources.add(overlayOutlineDataSource)
    }
    overlayOutlineDataSource.show = true
    for (const feature of resultFeatures) {
      for (const ring of featureRings(feature)) {
        if (!Array.isArray(ring) || ring.length < 2) continue
        const degrees = ring.flatMap(point => [Number(point[0]), Number(point[1])])
        overlayOutlineDataSource.entities.add({
          gullyDamOverlayOutlineTag: true,
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArray(degrees),
            width: 3,
            material: Cesium.Color.fromCssColorString('#000000').withAlpha(0.9),
            clampToGround: true,
          },
        })
      }
    }
  }

  const setOverlayMode = enabled => {
    overlayMode = Boolean(enabled)
    if (!dataSource) return
    const now = Cesium.JulianDate.now()
    for (const entity of dataSource.entities.values) {
      if (!entity.polygon) continue
      const props = entity.properties?.getValue?.(now) || entity.gullyDamProps || {}
      const level = hazardKey(props.haz_label)
      const color = Cesium.Color.fromCssColorString(HAZ_COLORS[level] || '#6f8fa8')
      entity.polygon.material = color.withAlpha(level ? (overlayMode ? 0.68 : 0.68) : 0.16)
      entity.polygon.outline = true
      entity.polygon.outlineColor = level
        ? Cesium.Color.fromCssColorString('#06192b').withAlpha(0.92)
        : color.withAlpha(0.85)
      entity.polygon.outlineWidth = level ? (overlayMode ? 2 : 1.5) : 1
    }
    if (overlayMode) rebuildOverlayOutlines()
    else clearOverlayOutlines()
  }

  const setVisible = visible => {
    const show = Boolean(visible)
    if (dataSource) dataSource.show = show
    if (highlightDataSource) highlightDataSource.show = show
    if (overlayOutlineDataSource) overlayOutlineDataSource.show = show
    onLegendChange?.(show && Boolean(dataSource))
  }

  const isVisible = () => Boolean(dataSource && dataSource.show !== false)

  const applyScenarioResult = ({ identity, properties } = {}) => {
    if (!dataSource || !identity || !properties) return false
    const matches = props => {
      const sampleId = String(props?.sample_id || props?.sampleId || '')
      const gullyName = String(props?.gully_name || props?.dis_name || props?.name || '')
      const basinCode = String(props?.basin_code || props?.v4_id || props?.v4Id || '')
      return Boolean(
        (identity.sample_id && sampleId === String(identity.sample_id)) ||
        (identity.gully_name && gullyName === String(identity.gully_name)) ||
        (identity.gully_name && identity.basin_code &&
          gullyName === String(identity.gully_name) && basinCode === String(identity.basin_code)),
      )
    }
    const now = Cesium.JulianDate.now()
    for (const entity of dataSource.entities.values) {
      const current = entity.properties?.getValue?.(now) || entity.gullyDamProps || {}
      if (!matches(current)) continue
      entity.gullyDamProps = { ...current, ...properties }
      try {
        for (const [key, value] of Object.entries(properties)) {
          entity.properties[key] = new Cesium.ConstantProperty(value)
        }
      } catch (error) {
        console.warn('更新沟谷结果属性失败:', error)
      }
      const level = hazardKey(properties.haz_label)
      const color = Cesium.Color.fromCssColorString(HAZ_COLORS[level] || '#6f8fa8')
      if (entity.polygon) {
        entity.polygon.material = color.withAlpha(level ? 0.68 : 0.16)
        entity.polygon.outline = true
        entity.polygon.outlineColor = level
          ? Cesium.Color.fromCssColorString('#06192b').withAlpha(0.92)
          : color.withAlpha(0.85)
        entity.polygon.outlineWidth = level ? (overlayMode ? 2 : 1.5) : 1
      }
      if (overlayMode) rebuildOverlayOutlines()
      return true
    }
    return false
  }

  return {
    load,
    remove,
    showResultPopup,
    containsPosition,
    setVisible,
    setOverlayMode,
    applyScenarioResult,
    isVisible,
    isActive: () => Boolean(dataSource),
  }
}