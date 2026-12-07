export const RISK_SOURCE_WMS_URL = '/geoserver/ZHLXT_RISK/wms'
export const RISK_SOURCE_WFS_URL = '/geoserver/ZHLXT_RISK/ows'
export const RISK_SOURCE_MEDIA_BASE = '/risk_source/media/damming_concept_images'
export const RISK_SOURCE_THUMBNAIL_BASE = '/risk_source/media/damming_concept_thumbnails'
export const RISK_SOURCE_RULE_BASE = '/risk_source/rules'

const makeLayer = (id, name, layer, kind = 'vector', options = {}) => ({
  id, name, layer: `ZHLXT_RISK:${layer}`, layerName: layer, kind, ...options,
})

export const RISK_SOURCE_LAYER_DEFS = [
  makeLayer(61011, '高程 DEM', 'elevation_dem', 'raster'),
  makeLayer(61012, '坡度', 'slope_deg', 'raster'),
  makeLayer(61013, '坡向', 'aspect_deg', 'raster'),
  makeLayer(61014, '地形湿度指数 TWI', 'twi', 'raster'),
  makeLayer(61015, '断层密度', 'fault_density', 'raster'),
  makeLayer(61016, '地震动峰值加速度 PGA', 'pga_g', 'raster'),
  makeLayer(61017, '植被覆盖度 FVC', 'fvc', 'raster'),
  makeLayer(61018, '岩体类型编码', 'rock_type_code', 'raster'),
  makeLayer(61019, '年降水量分级', 'annual_precip_mm', 'raster'),
  makeLayer(61020, '2023年藏东南冰湖编目', 'SETP_Glacial_Lake_Inventory_2023_v1'),
  makeLayer(61021, '合作组历史滑坡 116 点', 'landslides_116'),
  makeLayer(61022, '合作组历史崩塌 149 点', 'rockfalls_149'),
  makeLayer(61023, '历史泥石流 170 点（重合参考）', 'debris_flows_170_ref', 'vector', { defaultVisible: false }),
  makeLayer(61031, '三大受纳干流 197 段', 'major_rivers'),
  makeLayer(61032, '合作组区域水系 68 条', 'river_network_68'),
  makeLayer(61033, '合作组研究区边界', 'study_area_boundary'),
  makeLayer(62011, '601条沟谷细化流域', 'gully_catchments_601'),
  makeLayer(62012, '601条主沟道', 'gully_main_channels_601'),
  makeLayer(62013, '601个沟口点', 'gully_outlets_601'),
  makeLayer(62014, '515个正式汇入口', 'river_confluences_515'),
  makeLayer(62021, '601条沟谷堵江评价与分级', 'damming_assessment_601'),
  makeLayer(62022, '44处预测堵江点', 'predicted_damming_points_44'),
  makeLayer(64011, '区域滑坡易发性 5 级', 'landslide_susceptibility_5class', 'raster'),
  makeLayer(64012, '区域滑坡易发性连续评分', 'landslide_susceptibility_score', 'raster'),
  makeLayer(64013, '构造—断裂 4 级靶区', 'tectonic_fault_zoning_4lvl'),
  makeLayer(64021, '7处隐伏型堵江滑坡/崩塌点', 'hidden_damming_landslides_pts_7'),
  makeLayer(64022, '7处隐伏型滑坡轮廓线', 'hidden_damming_landslides_lines_7'),
  makeLayer(64023, '2处隐伏型堵江冰川泥石流轮廓线', 'hidden_damming_debris_flows_lines_2'),
]

export const RISK_SOURCE_RULE_DEFS = [
  { id: 6301, name: '判定流程与核心公式', type: 'summary' },
  { id: 6302, name: '指标权重与阈值表', file: '指标权重与阈值表.csv' },
  { id: 6303, name: '各等级判定规则定义表', file: '各等级判定规则定义表.csv' },
  { id: 6304, name: '堵江危险性分级矩阵', file: '堵江危险性分级矩阵.csv' },
  { id: 6305, name: '三河主河参数与临界流量参考表', file: '三河主河参数与临界流量参考表.csv' },
  { id: 6306, name: '滑坡易发性 5 级分级阈值', file: '滑坡易发性5级分级阈值表.csv' },
]

export const RISK_SOURCE_RULE_MAP = new Map(RISK_SOURCE_RULE_DEFS.map(item => [item.id, item]))
export const RISK_SOURCE_GALLERY_NODE_ID = 62041

export const riskSourceImageUrl = relativePath => {
  const clean = String(relativePath || '')
    .replace(/^03_模拟堵江概念示意图_44处[\\/]/, '')
    .replace(/\\/g, '/')
  return `${RISK_SOURCE_MEDIA_BASE}/${clean.split('/').map(encodeURIComponent).join('/')}`
}

export const riskSourceThumbnailUrl = relativePath => {
  const clean = String(relativePath || '')
    .replace(/^03_模拟堵江概念示意图_44处[\\/]/, '')
    .replace(/\\/g, '/')
    .replace(/\.png$/i, '.jpg')
  return `${RISK_SOURCE_THUMBNAIL_BASE}/${clean.split('/').map(encodeURIComponent).join('/')}`
}

export const riskSourceRuleUrl = file => `${RISK_SOURCE_RULE_BASE}/${encodeURIComponent(file)}`
export const RISK_SOURCE_LAYER_MAP = new Map(RISK_SOURCE_LAYER_DEFS.map(item => [item.id, item]))
export const RISK_SOURCE_LAYER_BY_WMS_NAME = new Map(RISK_SOURCE_LAYER_DEFS.map(item => [item.layer, item]))
export const RISK_SOURCE_LAYER_IDS = RISK_SOURCE_LAYER_DEFS.map(item => item.id)

const treeLayers = (min, max) => RISK_SOURCE_LAYER_DEFS
  .filter(item => item.id >= min && item.id <= max)
  .map(({ id, name }) => ({ id, name }))

const ruleTreeNodes = RISK_SOURCE_RULE_DEFS.map(({ id, name }) => ({
  id,
  name,
  disabled: true,
  riskSourceAction: { type: 'rule', ruleId: id },
}))

export const RISK_SOURCE_TREE_NODE = {
  id: 6,
  name: '灾害链风险源判识',
  children: [
    {
      id: 61,
      name: '1. 区域灾害本底数据点位',
      children: [
        { id: 6101, name: '1.1 孕灾背景', children: treeLayers(61011, 61020) },
        {
          id: 6102,
          name: '1.2 风险源点',
          children: [
            { id: 611, name: '灾害危险区划' },
            { id: 612, name: '历史灾害点' },
            ...treeLayers(61021, 61023),
          ],
        },
        { id: 6103, name: '1.3 输移沟道与范围', children: treeLayers(61031, 61033) },
        { id: 6104, name: '1.4 堵江与古灾害链事件', children: [{ id: 613, name: '古灾害链' }] },
      ],
    },
    {
      id: 62,
      name: '2. 冰川泥石流灾害链风险源',
      children: [
        { id: 6201, name: '2.1 发生条件', children: [{ id: 621, name: '历史数据模拟' }] },
        { id: 6202, name: '2.2 沟道输移与汇入主河', children: treeLayers(62011, 62014) },
        {
          id: 6203,
          name: '2.3 堆积堵塞主河',
          children: [
            { id: 622, name: '历史未堵江点（对照，默认关闭）' },
            { id: 623, name: '历史堵江点' },
            ...treeLayers(62021, 62022),
          ],
        },
        {
          id: 6204,
          name: '2.4 堰塞溃决致灾',
          children: [{
            id: RISK_SOURCE_GALLERY_NODE_ID,
            name: '44处模拟堵江概念示意图',
            disabled: true,
            riskSourceAction: { type: 'gallery', layer: 'predicted_damming_points_44' },
          }],
        },
      ],
    },
    {
      id: 63,
      name: '3. 冰川泥石流风险源判识模型',
      children: ruleTreeNodes,
    },
    {
      id: 64,
      name: '4. 冰岩崩—滑坡灾害链风险源判识模型',
      children: [
        { id: 6401, name: '4.1 区域孕灾筛查', children: treeLayers(64011, 64013) },
        { id: 6402, name: '4.2 单体隐伏风险源', children: treeLayers(64021, 64023) },
      ],
    },
  ],
}

const collectLeafIds = node => {
  if (!node?.children?.length) return [node?.id].filter(Number.isFinite)
  return node.children.flatMap(collectLeafIds)
}

const collectParentChildren = nodes => Object.fromEntries(
  nodes.flatMap(node => {
    if (!node?.children?.length) return []
    return [[node.id, collectLeafIds(node)], ...Object.entries(collectParentChildren(node.children))]
  }),
)

export const RISK_SOURCE_PARENT_CHILDREN = collectParentChildren([RISK_SOURCE_TREE_NODE])