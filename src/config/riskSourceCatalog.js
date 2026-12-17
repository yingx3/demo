import { ICE_ROCK_LAYER_FIELD_LABELS } from './iceRockRiskMetadata.js'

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
  makeLayer(61018, '岩体类型', 'rock_type_code', 'raster', {
    legend: itemLegend('岩体类型', [
      { label: '硬岩', color: '#4cc9f0' },
      { label: '较硬岩', color: '#4361ee' },
      { label: '较软岩', color: '#9b5de5' },
      { label: '软岩', color: '#f15bb5' },
      { label: '极软岩', color: '#f9c74f' },
    ]),
  }),
  makeLayer(61019, '年降水量分级', 'annual_precip_mm', 'raster', {
    legend: gradientLegend('年降水量', ['#5e548e', '#4361ee', '#4cc9f0', '#2ec4b6', '#b8f2e6'], ['300', '1400', '2500+'], 'mm'),
  }),
  makeLayer(61020, '2023年藏东南冰湖', 'SETP_Glacial_Lake_Inventory_2023_v1', 'vector', {
    legend: itemLegend('冰湖编目', [{ label: '冰湖多边形', color: '#36d6e7', shape: 'polygon' }]),
  }),
  makeLayer(61041, '河流功率指数 SPI', 'spi', 'raster', {
    legend: gradientLegend('河流功率指数 SPI', ['#54278f', '#4361ee', '#4cc9f0', '#2ec4b6', '#f9c74f', '#ef476f'], ['-3.85', '8', '19.77+']),
  }),
  makeLayer(61042, '地形粗糙度', 'terrain_roughness', 'raster', {
    legend: gradientLegend('地形粗糙度', ['#243b53', '#2a9d8f', '#8bd3dd', '#f9c74f', '#ef476f'], ['1', '17', '34+']),
  }),
  makeLayer(61043, '地形起伏度', 'relief_amplitude', 'raster', {
    legend: gradientLegend('地形起伏度', ['#f7fbff', '#c6dbef', '#6baed6', '#fb6a4a', '#a50f15'], ['0', '1500', '2938+'], 'm'),
  }),
  makeLayer(61044, '地表切割深度', 'dissection_depth', 'raster', {
    legend: gradientLegend('地表切割深度', ['#f7fbff', '#bdd7e7', '#6baed6', '#fb6a4a', '#a50f15'], ['0', '1500', '3024+'], 'm'),
  }),
  makeLayer(61045, '高程变异系数', 'elev_cv', 'raster', {
    legend: gradientLegend('高程变异系数', ['#f7fbff', '#9ecae1', '#fdae6b', '#e6550d'], ['0', '0.1', '0.213+']),
  }),
  makeLayer(61046, '相对高差', 'local_relief', 'raster', {
    legend: gradientLegend('相对高差', ['#ffffe5', '#fee391', '#fec44f', '#fe9929', '#d95f0e', '#662506'], ['0', '1800', '3750+'], 'm'),
  }),
  makeLayer(61047, '构造隆升分区', 'uplift_zone_code', 'raster', {
    legend: itemLegend('构造隆升分区', [
      { label: '弱/非隆升区', color: '#4cc9f0' },
      { label: '强隆升区', color: '#ef476f' },
    ]),
  }),
  makeLayer(61048, '人类影响指数 HII', 'human_influence_hii', 'raster', {
    legend: gradientLegend('人类影响指数 HII', ['#2d6a4f', '#74c69d', '#f9c74f', '#f9844a', '#d62828'], ['0', '10', '20+']),
  }),
  makeLayer(61021, '历史滑坡点', 'landslides_116', 'point', {
    legend: itemLegend('历史滑坡', [{ label: '历史滑坡点', color: '#f15bb5', shape: 'point' }]),
  }),
  makeLayer(61022, '历史崩塌点', 'rockfalls_149', 'point', {
    legend: itemLegend('历史崩塌', [{ label: '历史崩塌点', color: '#ff9f1c', shape: 'point' }]),
  }),
  makeLayer(61023, '历史泥石流点', 'debris_flows_170_ref', 'point', {
    defaultVisible: false,
    legend: itemLegend('历史泥石流', [{ label: '历史泥石流点', color: '#9b5de5', shape: 'point' }]),
  }),
  makeLayer(61031, '三大受纳干流', 'major_rivers', 'line', {
    legend: itemLegend('受纳干流', [{ label: '三大受纳干流', color: '#25c9d0', shape: 'line' }]),
  }),
  makeLayer(61032, '区域水系', 'river_network_68', 'line', {
    legend: itemLegend('区域水系', [{ label: '区域水系', color: '#4cc9f0', shape: 'line' }]),
  }),

  makeLayer(62011, '细化沟谷流域与易发性分级', 'gully_catchments_601', 'vector', {
    legend: itemLegend('沟谷易发性', [
      { label: '极高', color: '#ef476f', shape: 'polygon' },
      { label: '高', color: '#f9844a', shape: 'polygon' },
      { label: '中', color: '#f9c74f', shape: 'polygon' },
      { label: '较低', color: '#4cc9f0', shape: 'polygon' },
      { label: '低', color: '#2ec4b6', shape: 'polygon' },
    ]),
  }),
  makeLayer(62012, '主沟道与受纳河拓扑', 'gully_main_channels_601', 'line', {
    legend: itemLegend('主沟道', [{ label: '601条主沟道', color: '#2ec4b6', shape: 'line' }]),
  }),
  makeLayer(62013, '沟口堆积扇', 'gully_outlets_601', 'point', {
    legend: itemLegend('沟口点', [{ label: '601个沟口点', color: '#f9c74f', shape: 'point' }]),
  }),
  makeLayer(62014, '正式汇入口', 'river_confluences_515', 'point', {
    legend: itemLegend('正式汇入口', [{ label: '515个正式汇入口', color: '#7bdff2', shape: 'point' }]),
  }),
  makeLayer(62021, '堵江危险性评价与分级', 'damming_assessment_601', 'vector', {
    legend: itemLegend('堵江危险等级', [
      { label: 'Ⅰ级 高', color: '#ff4d4f', shape: 'polygon' },
      { label: 'Ⅱ级 较高', color: '#ff9f43', shape: 'polygon' },
      { label: 'Ⅲ级 中', color: '#f3d34a', shape: 'polygon' },
      { label: 'Ⅳ级 低', color: '#27c9a5', shape: 'polygon' },
      { label: '未参与评价', color: '#7c93a8', shape: 'polygon' },
    ]),
  }),
  makeLayer(62022, '预测堵江点', 'predicted_damming_points_44', 'point', {
    legend: itemLegend('预测堵江点等级', [
      { label: 'Ⅰ级 高', color: '#ff4d4f', shape: 'point' },
      { label: 'Ⅱ级 较高', color: '#ff9f43', shape: 'point' },
      { label: 'Ⅲ级 中', color: '#f3d34a', shape: 'point' },
      { label: 'Ⅳ级 低', color: '#27c9a5', shape: 'point' },
    ]),
  }),
  makeLayer(64011, '区域滑坡易发性', 'landslide_susceptibility_5class', 'raster', {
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
  makeLayer(64014, '斜坡单元（10,604个）', 'slope_units_10604', 'vector', {
    legend: itemLegend('斜坡单元滑坡易发性', [
      { label: '低易发', color: '#2c7bb6', shape: 'polygon' },
      { label: '中易发', color: '#f3d34a', shape: 'polygon' },
      { label: '高易发', color: '#ff4d4f', shape: 'polygon' },
    ]),
  }),
  makeLayer(64015, '斜坡单元滑坡易发性三级栅格', 'slope_landslide_susc_3lvl', 'raster', {
    legend: itemLegend('滑坡易发性（3级）', [
      { label: '低易发', color: '#2c7bb6' },
      { label: '中易发', color: '#f3d34a' },
      { label: '高易发', color: '#ff4d4f' },
    ]),
  }),
  makeLayer(64031, '冰川表面流速（2017–2018）', 'glacier_velocity_2017_2018_ma', 'raster', {
    legend: gradientLegend('冰川表面流速', ['#0b3d91', '#2b8cbe', '#7bccc4', '#feb24c', '#f03b20'], ['0.017', '50', '1878+'], 'm/a'),
  }),
  makeLayer(64032, '冰岩崩风险区（101个单元）', 'ice_rock_avalanche_zones_101', 'vector', {
    legend: itemLegend('冰岩崩风险区', [
      { label: '自动筛选', color: '#ff4d4f', shape: 'polygon' },
      { label: '历史补入', color: '#9b5de5', shape: 'polygon' },
      { label: '自动且历史重合', color: '#f15bb5', shape: 'polygon' },
    ]),
  }),
  makeLayer(64033, '冰岩崩风险区编码栅格', 'ice_rock_avalanche_zones_code', 'raster', {
    legend: itemLegend('冰岩崩风险区编码', [
      { label: '自动筛选', color: '#ff4d4f' },
      { label: '历史补入', color: '#9b5de5' },
      { label: '自动且历史重合', color: '#f15bb5' },
      { label: '高易发有冰缺流速', color: '#4cc9f0' },
    ]),
  }),
  makeLayer(64034, '历史冰岩崩事件（11处）', 'historical_ice_rock_events_11', 'point', {
    legend: itemLegend('历史冰岩崩事件', [{ label: '历史冰岩崩/岩崩点', color: '#ff8a65', shape: 'point' }]),
  }),
  makeLayer(64035, '研究区冰川编目（3,126条）', 'glacier_inventory_study_area', 'vector', {
    legend: itemLegend('研究区冰川编目', [{ label: '冰川多边形', color: '#bde0fe', shape: 'polygon' }]),
  }),
  makeLayer(64041, '风险源与待核查点（20处）', 'risk_sources_and_review_pts_20', 'point', {
    legend: itemLegend('风险源与待核查点', [
      { label: '历史冰岩崩/岩崩', color: '#ff8a65', shape: 'point' },
      { label: '前期调查隐伏风险源', color: '#9b5de5', shape: 'point' },
      { label: '本次新增重点核查点', color: '#4cc9f0', shape: 'point' },
    ]),
  }),
  makeLayer(64042, '后端汇水核查地形证据', 'review_targets_evidence_2', 'vector', {
    legend: itemLegend('后端汇水核查地形证据', [
      { label: '陡坡源斑', color: '#ff4d4f', shape: 'polygon' },
      { label: '后端汇水', color: '#4cc9f0', shape: 'polygon' },
      { label: '后端缓坡', color: '#2ec4b6', shape: 'polygon' },
    ]),
  }),
  makeLayer(64021, '隐伏型堵江滑坡/崩塌点', 'hidden_damming_landslides_pts_7', 'point', {
    legend: itemLegend('隐伏型滑坡/崩塌', [{ label: '隐伏风险源点', color: '#f15bb5', shape: 'point' }]),
  }),
  makeLayer(64022, '隐伏型滑坡轮廓线', 'hidden_damming_landslides_lines_7', 'vector', {
    legend: itemLegend('隐伏型滑坡轮廓', [{ label: '隐伏型滑坡轮廓线', color: '#ff8a65', shape: 'line' }]),
  }),
  makeLayer(64023, '隐伏型堵江冰川泥石流轮廓线', 'hidden_damming_debris_flows_lines_2', 'vector', {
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
  gully_catchments_601: {
    basin_code: '流域编号',
    dis_name: '沟谷名称',
    name: '沟谷名称',
    receiver: '受纳主河',
    sus_lvl: '易发性等级',
    sus_cn: '易发性描述',
    area_km2: '流域面积（km²）',
  },
  gully_main_channels_601: {
    basin_code: '流域编号',
    dis_name: '沟谷名称',
    name: '沟谷名称',
    receiver: '受纳主河',
    length_km: '主沟道长度（km）',
  },
  gully_outlets_601: {
    basin_code: '流域编号',
    dis_name: '沟谷名称',
    name: '沟谷名称',
    receiver: '受纳主河',
    fan_area_km2: '沟口堆积扇面积（km²）',
  },
  river_confluences_515: {
    basin_code: '流域编号',
    dis_name: '沟谷名称',
    receiver: '受纳主河',
    theta_deg: '入汇角（°）',
    qm: '主河单宽流量',
    qb: '支沟单宽流量',
    bm: '主河宽度（m）',
    bb: '支沟宽度（m）',
  },
  damming_assessment_601: {
    basin_code: '流域编号',
    dis_name: '沟谷名称',
    receiver: '受纳主河',
    haz_lvl: '堵江危险等级',
    haz_cn: '堵江危险描述',
    CF: '堵江综合判据 CF',
    K_ratio: '临界流量比 K',
    FR: '单宽流量比 FR',
    theta_deg: '入汇角（°）',
    cf_stat: '堵江判定',
  },
  predicted_damming_points_44: {
    basin_code: '统一编号',
    sample_id: '样本编号',
    dis_name: '沟谷名称',
    receiver: '受纳主河',
    haz_lvl: '危险等级',
    haz_cn: '危险描述',
    CF: '堵江综合判据 CF',
    K_ratio: '临界流量比 K',
    theta_deg: '入汇角（°）',
    cf_stat: '可能堵江',
  },
  ...ICE_ROCK_LAYER_FIELD_LABELS,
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
  name: '灾害风险数据',
  children: [
    {
      id: 61,
      name: '区域灾害本底数据点位',
      children: [
        { id: 6101, name: '孕灾背景', children: [...treeLayers(61011, 61020), ...treeLayers(61041, 61048)] },
        {
          id: 6102,
          name: '风险源点',
          children: [
            { id: 611, name: '灾害危险区划' },
            { id: 612, name: '历史灾害点' },
            ...treeLayers(61021, 61023),
          ],
        },
        { id: 6103, name: '输移沟道', children: treeLayers(61031, 61032) },
        { id: 6104, name: '堵江与古灾害链事件', children: [{ id: 613, name: '历史滑坡堵江与古堰塞—溃决灾害链' }] },
      ],
    },
    {
      id: 62,
      name: '冰川泥石流灾害链风险源',
      children: [
        {
          id: 6201,
          name: '冰川泥石流发生',
          children: [
            { id: 621, name: '研究区流域尺度泥石流易发性模拟结果' },
            { id: 62011, name: '细化沟谷流域与易发性分级' },
          ],
        },
        {
          id: 6202,
          name: '沟道输移与汇入主河',
          children: [
            { id: 62012, name: '主沟道与受纳河拓扑' },
            { id: 62013, name: '沟口堆积扇' },
            { id: 62014, name: '正式汇入口' },
          ],
        },
        {
          id: 6203,
          name: '堆积堵塞主河',
          children: [
            { id: 622, name: '历史未堵江点（对照，默认关闭）' },
            { id: 623, name: '历史堵江点（支持现场影像）' },
          ],
        },
        {
          id: 6204,
          name: '堰塞溃决致灾',
          children: [
            { id: 62021, name: '堵江危险性评价与分级' },
            { id: 62022, name: '预测堵江点（支持模拟示意图）' },
          ],
        },
      ],
    },
    {
      id: 64,
      name: '冰岩崩—滑坡灾害链风险源判识模型',
      children: [
        { id: 6401, name: '区域孕灾筛查', children: treeLayers(64011, 64015) },
        { id: 6402, name: '单体隐伏风险源', children: treeLayers(64021, 64023) },
        { id: 6403, name: '冰岩崩风险区识别（步骤三）', children: treeLayers(64031, 64035) },
        { id: 6404, name: '后端汇水核查与风险源（步骤四）', children: treeLayers(64041, 64042) },
      ],
    },
  ],
}

export const RISK_BASE_TREE_NODE = RISK_SOURCE_TREE_NODE.children.find(node => node.id === 61)
export const RISK_GLACIER_TREE_NODE = RISK_SOURCE_TREE_NODE.children.find(node => node.id === 62)

const collectLeafIds = node => {
  if (!node?.children?.length) return [node?.id].filter(Number.isFinite)
  return node.children.flatMap(collectLeafIds)
}

export const RISK_BASE_LEAF_IDS = collectLeafIds(RISK_BASE_TREE_NODE)
export const RISK_GLACIER_LEAF_IDS = collectLeafIds(RISK_GLACIER_TREE_NODE)

const collectParentChildren = nodes => Object.fromEntries(
  nodes.flatMap(node => {
    if (!node?.children?.length) return []
    return [[node.id, collectLeafIds(node)], ...Object.entries(collectParentChildren(node.children))]
  }),
)

export const RISK_SOURCE_PARENT_CHILDREN = collectParentChildren([RISK_SOURCE_TREE_NODE])
