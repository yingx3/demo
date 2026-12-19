import test from 'node:test'
import assert from 'node:assert/strict'

import {
  GEOSERVER_WMS_BESPOKE_LEGEND_LAYERS,
  GEOSERVER_WMS_LABELS,
  GEOSERVER_WMS_LEGENDS,
  getGeoserverWmsFieldLabels,
  getGeoserverWmsLabel,
  getGeoserverWmsLegend,
  isPlatformGeoserverWmsLayer,
} from '../src/config/geoserverWmsCatalog.js'
import { RISK_SOURCE_LAYER_DEFS } from '../src/config/riskSourceCatalog.js'

const ZHLXT_PUBLISHED_LAYERS = [
  'aspect_njbwf', 'BCNSL_results', 'bridge', 'bridge_d', 'bridge_s',
  'build_masonry', 'build_one', 'build_three', 'build_two', 'building_risk',
  'dem_Level_16', 'HP_Danger', 'HP_pop_Vulnerability', 'linzi_hazard',
  'motuo_traffic', 'NSL_Danger', 'NSL_pop_Vulnerability', 'pop_LinZhi',
  'pop_risk', 'relief_njbwf', 'road_risk', 'roadrisk_h', 'roadrisk_m',
  'roadrisk_s', 'select_nodujiang', 'SH_Danger', 'SH_pop_Vulnerability',
  'slope_njbwf', 'ygBuildings', 'linzhi_population_risk_result',
  'linzhi_hazard_assessment_result',
]

test('ZHLXT 全部已发布 WMS 图层都有中文名和图例定义', () => {
  for (const name of ZHLXT_PUBLISHED_LAYERS) {
    assert.ok(GEOSERVER_WMS_LABELS[name], `缺少中文名: ${name}`)
    assert.ok(GEOSERVER_WMS_LEGENDS[name], `缺少图例: ${name}`)
    assert.ok(getGeoserverWmsLegend(`ZHLXT:${name}`), `带工作区前缀时解析失败: ${name}`)
  }
})

test('风险源 44 个业务图层全部有图例，研究区边界有兜底图例', () => {
  for (const layer of RISK_SOURCE_LAYER_DEFS) {
    assert.ok(layer.legend, `风险源图层缺少图例: ${layer.layerName}`)
  }
  assert.equal(getGeoserverWmsLabel('ZHLXT_RISK:study_area_boundary'), '研究区边界')
  assert.ok(getGeoserverWmsLegend('ZHLXT_RISK:study_area_boundary'))
})

test('已有专属图例的图层会从统一同步中排除，避免重复显示', () => {
  for (const name of ['dem_Level_16', 'slope_njbwf', 'aspect_njbwf', 'relief_njbwf', 'pop_LinZhi']) {
    assert.equal(GEOSERVER_WMS_BESPOKE_LEGEND_LAYERS.has(name), true, `${name} 应保留专属图例`)
  }
})

test('建筑和道路风险字段提供中文解释', () => {
  assert.equal(getGeoserverWmsFieldLabels('building_risk').risk_n, '脆弱性等级')
  assert.equal(getGeoserverWmsFieldLabels('road_risk').risk, '风险等级')
  assert.equal(getGeoserverWmsFieldLabels('bridge_d').name, '桥梁名称')
  assert.equal(getGeoserverWmsFieldLabels('BCNSL_results').prob_xgb, 'XGBoost 预测概率')
  assert.equal(getGeoserverWmsFieldLabels('linzhi_hazard_assessment_result').dzz, '危险性指数')
})

test('仅识别平台 ZHLXT / ZHLXT_RISK 图层，不误查其他工作区', () => {
  assert.equal(isPlatformGeoserverWmsLayer('linzi_hazard'), true)
  assert.equal(isPlatformGeoserverWmsLayer('ZHLXT:linzi_hazard'), true)
  assert.equal(isPlatformGeoserverWmsLayer('ZHLXT_RISK:gully_catchments_601'), true)
  assert.equal(isPlatformGeoserverWmsLayer('tif_0610:tif2'), false)
})
