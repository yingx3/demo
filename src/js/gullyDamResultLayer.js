import * as Cesium from 'cesium'
import { riskSourceImageUrl, riskSourceThumbnailUrl } from '../config/riskSourceCatalog'

export const GULLY_DAM_RESULT_SOURCE = 'GullyDamPredictionResult'
export const GULLY_DAM_RESULT_LEGEND_ID = 'gully-dam-prediction-result'

const HAZ_COLORS = {
  I: '#ff4d4f',
  II: '#ff9f43',
  III: '#f3d34a',
  IV: '#27c9a5',
}

export function createGullyDamResultLayerManager({
  getViewer,
  showPopup,
  formatValue,
  onLegendChange,
}) {
  let dataSource = null
  let clickHandler = null
  let resultFeatures = []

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
    dataSource = null
    resultFeatures = []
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

  const showResultPopup = source => {
    const viewer = getViewer()
    const props = source?.gullyDamProps || source?.properties || source || {}
    const imageRelative = props.img_rel || props.IMG_REL || props.image || props.IMAGE
    const images = imageRelative
      ? [{
          name: props.dis_name || props.basin_code || '堵江预测结果',
          thumb: riskSourceThumbnailUrl(imageRelative),
          full: riskSourceImageUrl(imageRelative),
        }]
      : []
    const rows = [
      ['堵江危险等级', [props.haz_lvl, props.haz_cn].filter(Boolean).join(' ') || '—'],
      ['计算结论', props.cf_stat || '—'],
      ['CF阈值', formatValue(props.cf_threshold)],
    ]
    showPopup({
      title: [props.basin_code, props.dis_name].filter(Boolean).join(' · ') || '堵江预测结果',
      badge: '堵江预测',
      badgeColor: HAZ_COLORS[props.haz_lvl] || '#38e1ff',
      rows,
      images,
      hint: images.length ? '点击概念图可查看高清原图。' : '本结果由沟谷堵江预测模型计算生成。',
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
        showResultPopup(entity)
        return
      }
      const feature = featureAtPosition(movement.position)
      if (feature) showResultPopup(feature)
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
    dataSource.name = GULLY_DAM_RESULT_SOURCE
    viewer.dataSources.add(dataSource)
    const now = viewer.clock.currentTime
    for (const entity of dataSource.entities.values) {
      const props = entity.properties?.getValue?.(now) || {}
      entity.gullyDamTag = true
      entity.gullyDamProps = props
      if (!entity.polygon) continue
      const color = Cesium.Color.fromCssColorString(HAZ_COLORS[props.haz_lvl] || '#6f8fa8')
      entity.polygon.material = color.withAlpha(props.haz_lvl ? 0.55 : 0.16)
      entity.polygon.outline = true
      entity.polygon.outlineColor = color.withAlpha(0.95)
      entity.polygon.outlineWidth = 1
    }
    ensureClickHandler()
    onLegendChange?.(true)
    await viewer.flyTo(dataSource)
    return { dataSource, summary }
  }

  return { load, remove, showResultPopup, containsPosition }
}