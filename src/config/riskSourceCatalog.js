export const RISK_SOURCE_WMS_URL = '/geoserver/ZHLXT_RISK/wms'
export const RISK_SOURCE_WFS_URL = '/geoserver/ZHLXT_RISK/ows'
export const RISK_SOURCE_MEDIA_BASE = '/risk_source/media/damming_concept_images'
export const RISK_SOURCE_THUMBNAIL_BASE = '/risk_source/media/damming_concept_thumbnails'
export const RISK_SOURCE_RULE_BASE = '/risk_source/rules'

const makeLayer = (id, name, layer, kind = 'vector', options = {}) => ({
  id, name, layer: `ZHLXT_RISK:${layer}`, layerName: layer, kind, ...options,
})

const gradientLegend = (title, colors, ticks, unit = '') => ({
  title,
  unit,
  gradient: `linear-gradient(90deg, ${colors.map((color, index) =>
    `${color} ${((index / Math.max(colors.length - 1, 1)) * 100).toFixed(2)}%`).join(', ')})`,
  ticks,
})

const itemLegend = (title, items, unit = '') => ({ title, unit, items })

export const RISK_SOURCE_LAYER_DEFS = [
  makeLayer(61011, '高程 DEM', 'elevation_dem', 'raster', {
    legend: gradientLegend('高程', ['#173b63', '#1f6f8b', '#2ec4b6', '#8bd3dd', '#d9ed92'], ['546', '3900', '7337+'], 'm'),
  }),
  makeLayer(61012, '坡度', 'slope_deg', 'raster', {
    legend: gradientLegend('坡度', ['#213b63', '#2a6f97', '#4cc9f0', '#f9c74f', '#f9844a', '#ef476f'], ['0', '45', '88+'], '°'),
  }),
  makeLayer(61013, '坡向', 'aspect_deg', 'raster', {
    legend: itemLegend('坡向', [
      { label: '北', color: '#ff6b6b' },
      { label: '东北', color: '#ff9f43' },
      { label: '东', color: '#ffd166' },
      { label: '东南', color: '#8ac926' },
      { label: '南', color: '#2ec4b6' },
      { label: '西南', color: '#4cc9f0' },
      { label: '西', color: '#4361ee' },
      { label: '西北', color: '#9b5de5' },
    ]),
  }),
  makeLayer(61014, '地形湿度指数 TWI', 'twi', 'raster', {
    legend: gradientLegend('地形湿度指数', ['#4c1d95', '#4361ee', '#4cc9f0', '#2ec4b6', '#b8f2e6'], ['-0.2', '13', '27.5+']),
  }),
  makeLayer(61015, '断层密度', 'fault_density', 'raster', {
    legend: gradientLegend('断层密度', ['#14213d', '#3a0ca3', '#4361ee', '#4cc9f0', '#f9c74f', '#ef476f'], ['0', '50', '97+'], 'km/100km²'),
  }),
  makeLayer(61016, '地震动峰值加速度 PGA', 'pga_g', 'raster', {
    legend: gradientLegend('PGA', ['#1d3557', '#2a9d8f', '#4cc9f0', '#ffd166', '#ef476f'], ['0.15', '0.28', '0.40'], 'g'),
  }),
  makeLayer(61017, '植被覆盖度 FVC', 'fvc', 'raster', {
    legend: gradientLegend('植被覆盖度', ['#6a4c93', '#4361ee', '#4cc9f0', '#2ec4b6', '#b8f2e6'], ['0', '0.5', '1.0']),
  }),
  makeLayer(61018, '岩体类型编码', 'rock_type_code', 'raster', {
    legend: itemLegend('岩体类型', [
      { label: '类型 1', color: '#4cc9f0' },
      { label: '类型 2', color: '#4361ee' },
      { label: '类型 3', color: '#9b5de5' },
      { label: '类型 4', color: '#f15bb5' },
      { label: '类型 5', color: '#f9c74f' },
    ]),
  }),
  makeLayer(61019, '年降水量分级', 'annual_precip_mm', 'raster', {
    legend: gradientLegend('年降水量', ['#5e548e', '#4361ee', '#4cc9f0', '#2ec4b6', '#b8f2e6'], ['300', '1400', '2500+'], 'mm'),
  }),
  makeLayer(61020, '2023年藏东南冰湖编目', 'SETP_Glacial_Lake_Inventory_2023_v1', 'vector', {
    legend: itemLegend('冰湖编目', [{ label: '冰湖多边形', color: '#36d6e7', shape: 'polygon' }]),
  }),
  makeLayer(61021, '合作组历史滑坡 116 点', 'landslides_116', 'point', {
    legend: itemLegend('历史滑坡', [{ label: '历史滑坡点', color: '#f15bb5', shape: 'point' }]),
  }),
  makeLayer(61022, '合作组历史崩塌 149 点', 'rockfalls_149', 'point', {
    legend: itemLegend('历史崩塌', [{ label: '历史崩塌点', color: '#ff9f1c', shape: 'point' }]),
  }),
  makeLayer(61023, '历史泥石流 170 点（重合参考）', 'debris_flows_170_ref', 'point', {
    defaultVisible: false,
    legend: itemLegend('历史泥石流', [{ label: '历史泥石流点', color: '#9b5de5', shape: 'point' }]),
  }),
  makeLayer(61031, '三大受纳干流 197 段', 'major_rivers', 'vector', {
    legend: itemLegend('受纳干流', [{ label: '三大受纳干流', color: '#25c9d0', shape: 'line' }]),
  }),
  makeLayer(61032, '合作组区域水系 68 条', 'river_network_68', 'vector', {
    legend: itemLegend('区域水系', [{ label: '区域水系', color: '#4cc9f0', shape: 'line' }]),
  }),
  makeLayer(61033, '合作组研究区边界', 'study_area_boundary', 'vector', {
    legend: itemLegend('研究区边界', [{ label: '研究区边界', color: '#f9c74f', shape: 'line' }]),
  }),
  makeLayer(62011, '601条沟谷细化流域', 'gully_catchments_601', 'vector', {
    legend: itemLegend('沟谷易发性', [
      { label: '极高', color: '#ef476f', shape: 'polygon' },
      { label: '高', color: '#f9844a', shape: 'polygon' },
      { label: '中', color: '#f9c74f', shape: 'polygon' },
      { label: '较低', color: '#4cc9f0', shape: 'polygon' },
      { label: '低', color: '#2ec4b6', shape: 'polygon' },
    ]),
  }),
  makeLayer(62012, '601条主沟道', 'gully_main_channels_601', 'vector', {
    legend: itemLegend('主沟道', [{ label: '601条主沟道', color: '#2ec4b6', shape: 'line' }]),
  }),
  makeLayer(62013, '601个沟口点', 'gully_outlets_601', 'point', {
    legend: itemLegend('沟口点', [{ label: '601个沟口点', color: '#f9c74f', shape: 'point' }]),
  }),
  makeLayer(62014, '515个正式汇入口', 'river_confluences_515', 'point', {
    legend: itemLegend('正式汇入口', [{ label: '515个正式汇入口', color: '#7bdff2', shape: 'point' }]),
  }),
  makeLayer(62021, '601条沟谷堵江评价与分级', 'damming_assessment_601', 'vector', {
    legend: itemLegend('堵江危险等级', [
      { label: 'Ⅰ级 高', color: '#ff4d4f', shape: 'polygon' },
      { label: 'Ⅱ级 较高', color: '#ff9f43', shape: 'polygon' },
      { label: 'Ⅲ级 中', color: '#f3d34a', shape: 'polygon' },
      { label: 'Ⅳ级 低', color: '#27c9a5', shape: 'polygon' },
      { label: '未参与评价', color: '#7c93a8', shape: 'polygon' },
    ]),
  }),
  makeLayer(62022, '44处预测堵江点', 'predicted_damming_points_44', 'point', {
    legend: itemLegend('预测堵江点等级', [
      { label: 'Ⅰ级 高', color: '#ff4d4f', shape: 'point' },
      { label: 'Ⅱ级 较高', color: '#ff9f43', shape: 'point' },
      { label: 'Ⅲ级 中', color: '#f3d34a', shape: 'point' },
      { label: 'Ⅳ级 低', color: '#27c9a5', shape: 'point' },
    ]),
  }),
  makeLayer(64011, '区域滑坡易发性 5 级', 'landslide_susceptibility_5class', 'raster', {
    legend: itemLegend('滑坡易发性', [
      { label: '低', color: '#2c7bb6' },
      { label: '较低', color: '#77bfd8' },
      { label: '中', color: '#f3d34a' },
      { label: '较高', color: '#ff9f43' },
      { label: '高', color: '#ff4d4f' },
    ]),
  }),
  makeLayer(64012, '区域滑坡易发性连续评分', 'landslide_susceptibility_score', 'raster', {
    legend: gradientLegend('滑坡易发性评分', ['#2c7bb6', '#77bfd8', '#f3d34a', '#ff9f43', '#ff4d4f'], ['0', '1450', '2903+']),
  }),
  makeLayer(64013, '构造—断裂 4 级靶区', 'tectonic_fault_zoning_4lvl', 'vector', {
    legend: itemLegend('构造—断裂靶区', [
      { label: '1级 低', color: '#2c7bb6', shape: 'polygon' },
      { label: '2级 中', color: '#f3d34a', shape: 'polygon' },
      { label: '3级 较高', color: '#ff9f43', shape: 'polygon' },
      { label: '4级 极高', color: '#ff4d4f', shape: 'polygon' },
    ]),
  }),
  makeLayer(64021, '7处隐伏型堵江滑坡/崩塌点', 'hidden_damming_landslides_pts_7', 'point', {
    legend: itemLegend('隐伏型滑坡/崩塌', [{ label: '隐伏风险源点', color: '#f15bb5', shape: 'point' }]),
  }),
  makeLayer(64022, '7处隐伏型滑坡轮廓线', 'hidden_damming_landslides_lines_7', 'vector', {
    legend: itemLegend('隐伏型滑坡轮廓', [{ label: '隐伏型滑坡轮廓线', color: '#ff8a65', shape: 'line' }]),
  }),
  makeLayer(64023, '2处隐伏型堵江冰川泥石流轮廓线', 'hidden_damming_debris_flows_lines_2', 'vector', {
    legend: itemLegend('隐伏型冰川泥石流轮廓', [{ label: '隐伏型冰川泥石流轮廓线', color: '#36d6e7', shape: 'line' }]),
  }),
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
const disasterPointLabels = {
  dis_id: '灾害点唯一编号',
  name: '灾害点名称',
  city: '市（州）',
  county: '县（市）',
  town: '乡镇',
  lon: '经度',
  lat: '纬度',
  data_src: '数据来源',
  scale_lvl: '规模等级',
  vol_10k: '体积规模（万m³）',
  is_dam: '是否堵江',
}

export const RISK_SOURCE_FIELD_LABELS = {
  landslides_116: {
    ...disasterPointLabels,
    basin: '所属流域',
    bank_side: '相对河岸',
    dis_type: '灾害类型',
  },
  rockfalls_149: {
    ...disasterPointLabels,
    basin: '所属流域',
    bank_side: '相对河岸',
  },
  debris_flows_170_ref: {
    ...disasterPointLabels,
    basin_1: '一级流域',
    basin_2: '二级流域',
    dis_type: '灾害类型',
    area_km2: '流域面积（km²）',
    q_m3s: '流量（m³/s）',
    dup_flag: '去重提示',
  },
  study_area_boundary: {
    obj_id: '边界编号',
    name: '县名',
    kind: '类别',
    len_km: '长度（km）',
  },
  river_network_68: {
    riv_id: '水系编号',
    name: '水系名称',
    len_km: '长度（km）',
  },
  SETP_Glacial_Lake_Inventory_2023_v1: {
    GL_ID: '冰湖编号',
    Area_sqkm: '冰湖面积（km²）',
    Perimeter: '冰湖周长（m）',
    Elev_Mean: '平均高程（m）',
    Slope_Mean: '平均坡度（°）',
    Longitude: '中心经度（°）',
    Latitude: '中心纬度（°）',
  },
  major_rivers: {
    river_name: '河流名称',
  },
}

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
export const RISK_SOURCE_LEGENDS = Object.fromEntries(
  RISK_SOURCE_LAYER_DEFS.filter(item => item.legend).map(item => [item.layerName, item.legend]),
)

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
      name: '区域灾害本底数据点位',
      children: [
        { id: 6101, name: '孕灾背景', children: treeLayers(61011, 61020) },
        {
          id: 6102,
          name: '风险源点',
          children: [
            { id: 611, name: '灾害危险区划' },
            { id: 612, name: '历史灾害点' },
            ...treeLayers(61021, 61023),
          ],
        },
        { id: 6103, name: '输移沟道与范围', children: treeLayers(61031, 61033) },
        { id: 6104, name: '堵江与古灾害链事件', children: [{ id: 613, name: '古灾害链' }] },
      ],
    },
    {
      id: 62,
      name: '冰川泥石流灾害链风险源',
      children: [
        { id: 6201, name: '发生条件', children: [{ id: 621, name: '历史数据模拟' }] },
        { id: 6202, name: '沟道输移与汇入主河', children: treeLayers(62011, 62014) },
        {
          id: 6203,
          name: '堆积堵塞主河',
          children: [
            { id: 622, name: '历史未堵江点（对照，默认关闭）' },
            { id: 623, name: '历史堵江点' },
            ...treeLayers(62021, 62022),
          ],
        },
      ],
    },
    {
      id: 64,
      name: '冰岩崩—滑坡灾害链风险源判识模型',
      children: [
        { id: 6401, name: '区域孕灾筛查', children: treeLayers(64011, 64013) },
        { id: 6402, name: '单体隐伏风险源', children: treeLayers(64021, 64023) },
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