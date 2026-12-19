const gradientLegend = (title, colors, ticks, unit = '') => ({
  title,
  unit,
  gradient: `linear-gradient(90deg, ${colors.map((color, index) =>
    `${color} ${((index / Math.max(colors.length - 1, 1)) * 100).toFixed(2)}%`).join(', ')})`,
  ticks,
})

const gradientFromStops = (title, stops, colors, ticks, unit = '') => {
  const min = stops[0]
  const max = stops[stops.length - 1]
  return {
    title,
    unit,
    gradient: `linear-gradient(90deg, ${stops.map((stop, index) =>
      `${colors[index]} ${(((stop - min) / (max - min)) * 100).toFixed(2)}%`).join(', ')})`,
    ticks,
  }
}

const itemLegend = (title, items, unit = '') => ({ title, unit, items })

const buildingRiskItems = shape => [
  { label: '高脆弱性', color: '#bd0026', shape },
  { label: '中脆弱性', color: '#fd8d3c', shape },
  { label: '低脆弱性', color: '#ffeda0', shape },
]

const roadRiskItems = () => [
  { label: '高风险', color: '#bd0026', shape: 'line' },
  { label: '中风险', color: '#fd8d3c', shape: 'line' },
  { label: '低风险', color: '#ffeda0', shape: 'line' },
]

const dangerItems = () => [
  { label: '低', color: '#eee400', shape: 'polygon' },
  { label: '较低', color: '#f3c700', shape: 'polygon' },
  { label: '中', color: '#eea200', shape: 'polygon' },
  { label: '较高', color: '#f08200', shape: 'polygon' },
  { label: '高', color: '#f34a00', shape: 'polygon' },
]

const vulnerabilityItems = includeMediumHigh => [
  { label: '低', color: '#eee400', shape: 'polygon' },
  { label: '较低', color: '#f3c700', shape: 'polygon' },
  { label: '中', color: '#eea200', shape: 'polygon' },
  ...(includeMediumHigh
    ? [{ label: '较高', color: '#f08200', shape: 'polygon' }]
    : []),
  { label: '高', color: '#f34a00', shape: 'polygon' },
]

/**
 * ZHLXT / ZHLXT_RISK 工作区 GeoServer 图层的中文名称。
 * 风险源 44 个图层的中文名仍由 riskSourceCatalog 提供，这里补齐其余图层和边界图层。
 */
export const GEOSERVER_WMS_LABELS = {
  ygBuildings: '建筑物提取',
  pop_LinZhi: '人口提取',
  motuo_traffic: '交通流量预测',
  build_one: '1层建筑物脆弱性',
  build_two: '2层建筑物脆弱性',
  build_three: '3层建筑物脆弱性',
  build_masonry: '砌体建筑物脆弱性',
  building_risk: '总体建筑物脆弱性',
  roadrisk_h: '高等级道路',
  roadrisk_m: '次等级道路',
  roadrisk_s: '简单道路',
  road_risk: '总体道路',
  bridge_d: '双柱式桥梁脆弱性',
  bridge_s: '单柱式桥梁脆弱性',
  bridge: '总体桥梁脆弱性',
  pop_risk: '人口风险评估',
  linzi_hazard: '区域危险性评估',
  yigong_hazard: '点危险性评估',
  linzhi_population_risk_result: '人口风险评估结果',
  linzhi_hazard_assessment_result: '危险性评估结果',
  HP_Danger: '滑坡危险性',
  NSL_Danger: '泥石流危险性',
  SH_Danger: '山洪危险性',
  HP_pop_Vulnerability: '滑坡人口脆弱性',
  NSL_pop_Vulnerability: '泥石流人口脆弱性',
  SH_pop_Vulnerability: '山洪人口脆弱性',
  BCNSL_results: '历史数据模拟',
  select_nodujiang: '历史未堵江点',
  dem_Level_16: '高程',
  slope_njbwf: '坡度',
  aspect_njbwf: '坡向',
  relief_njbwf: '地形起伏度',
  study_area_boundary: '研究区边界',
}

const roadFields = {
  FID: '要素编号',
  OBJECTID: '对象编号',
  FID_道路: '道路要素编号',
  osm_id: 'OSM 编号',
  fclass: '道路等级',
  risk: '风险等级',
}

const buildingFields = {
  FID: '要素编号',
  OBJECTID: '对象编号',
  area: '建筑面积',
  Shape_Leng: '周长',
  Shape_Area: '面积',
  cost: '损失成本',
  loss: '损失值',
  risk: '风险等级',
  risk_n: '脆弱性等级',
  BUFF_DIST: '缓冲距离',
  ORIG_FID: '原始编号',
  Shape_Le_1: '周长',
}

const bridgeFields = {
  ...roadFields,
  code: '桥梁编号',
  name: '桥梁名称',
  depth: '基础冲刷深度',
  length: '桥长（m）',
  loss_max: '最大损失',
  bridgerisk: '桥梁脆弱性指数',
}

/** ZHLXT 工作区矢量图层字段中文名，供统一 GetFeatureInfo 弹窗展示。 */
export const GEOSERVER_WMS_FIELD_LABELS = {
  ygBuildings: {
    area: '面积',
    Shape_Leng: '周长',
    Shape_Area: '表面积',
  },
  motuo_traffic: {
    FID: '要素编号',
    osm_id: 'OSM 编号',
    code: '道路编号',
    fclass: '道路等级',
    name: '道路名称',
    ref: '道路参考号',
    oneway: '单行限制',
    maxspeed: '最高限速',
    layer: '层级',
    bridge: '桥梁',
    tunnel: '隧道',
    Shape_Leng: '长度',
    STGNN2023: 'ST-GNN 2023 预测',
    STGNN2024: 'ST-GNN 2024 预测',
    STGNN2025: 'ST-GNN 2025 预测',
    LSTM2023: 'LSTM 2023 预测',
    LSTM2024: 'LSTM 2024 预测',
    LSTM2025: 'LSTM 2025 预测',
  },
  build_one: buildingFields,
  build_two: buildingFields,
  build_three: buildingFields,
  build_masonry: buildingFields,
  building_risk: buildingFields,
  roadrisk_h: roadFields,
  roadrisk_m: roadFields,
  roadrisk_s: roadFields,
  road_risk: roadFields,
  bridge_d: bridgeFields,
  bridge_s: bridgeFields,
  bridge: bridgeFields,
  linzhi_hazard_assessment_result: {
    dzz: '危险性指数',
  },
  BCNSL_results: {
    Id: '要素编号',
    Aspect: '坡向',
    Curvature: '曲率',
    'Fault dist': '断层距离',
    'Glacier ar': '冰川面积',
    'Gully grad': '沟谷坡度',
    NDVI: '植被指数 NDVI',
    Precipitat: '降水量',
    'Relief amp': '地形起伏度',
    Slope: '坡度',
    'Soil thick': '土层厚度',
    SPI: '河流功率指数 SPI',
    'Stream Dis': '水系距离',
    'Surface ro': '地表粗糙度',
    Temperatur: '温度',
    TWI: '地形湿度指数 TWI',
    prob_xgb: 'XGBoost 预测概率',
    prob_lgbm: 'LightGBM 预测概率',
    prob_rf: '随机森林预测概率',
    prob_et: '极端随机树预测概率',
  },
}

/**
 * ZHLXT 工作区图例颜色取自 GeoServer 当前默认 SLD。
 * ZHLXT_RISK 的 44 个风险源图层继续使用 riskSourceCatalog 内的图例。
 */
export const GEOSERVER_WMS_LEGENDS = {
  dem_Level_16: gradientFromStops(
    '高程',
    [150, 1200, 2200, 3200, 4200, 5200, 6200, 7500],
    ['#1B7837', '#7FBF7B', '#E8E08E', '#D9B36C', '#B5794A', '#8C4A2F', '#E8E8E8', '#FFFFFF'],
    ['150', '3800', '7500+'],
    'm',
  ),
  slope_njbwf: gradientFromStops(
    '坡度',
    [0, 5, 15, 25, 35, 45, 60],
    ['#1A9850', '#A6D96A', '#FEE08B', '#FDAE61', '#F46D43', '#D73027', '#7F0000'],
    ['0', '30', '60+'],
    '°',
  ),
  aspect_njbwf: itemLegend('坡向', [
    { label: '北', color: '#FF2D2D', shape: 'polygon' },
    { label: '东北', color: '#FF9900', shape: 'polygon' },
    { label: '东', color: '#FFFF00', shape: 'polygon' },
    { label: '东南', color: '#33CC33', shape: 'polygon' },
    { label: '南', color: '#00E5E5', shape: 'polygon' },
    { label: '西南', color: '#3399FF', shape: 'polygon' },
    { label: '西', color: '#6633CC', shape: 'polygon' },
    { label: '西北', color: '#FF33CC', shape: 'polygon' },
  ]),
  relief_njbwf: gradientFromStops(
    '地形起伏度',
    [0, 30, 60, 100, 160, 300, 800],
    ['#FFFFE5', '#FEE391', '#FEC44F', '#FE9929', '#D95F0E', '#993404', '#662506'],
    ['0', '400', '800+'],
    'm',
  ),
  pop_LinZhi: itemLegend(
    '林芝市人口密度等级',
    [
      { label: '0 - 0.02', color: '#ffffff', shape: 'polygon' },
      { label: '0.02 - 0.2', color: '#fecc5c', shape: 'polygon' },
      { label: '0.2 - 1', color: '#fd8d3c', shape: 'polygon' },
      { label: '1 - 2', color: '#f03b20', shape: 'polygon' },
      { label: '> 2', color: '#bd0026', shape: 'polygon' },
    ],
    '人/平方公里',
  ),
  ygBuildings: itemLegend('建筑物提取', [
    { label: '建筑物轮廓', color: '#3388ff', shape: 'polygon' },
  ]),
  motuo_traffic: itemLegend('交通流量预测', [
    { label: '预测道路', color: '#0000ff', shape: 'line' },
  ]),
  build_one: itemLegend('1层建筑物脆弱性', buildingRiskItems('polygon')),
  build_two: itemLegend('2层建筑物脆弱性', buildingRiskItems('polygon')),
  build_three: itemLegend('3层建筑物脆弱性', buildingRiskItems('polygon')),
  build_masonry: itemLegend('砌体建筑物脆弱性', buildingRiskItems('polygon')),
  building_risk: itemLegend('总体建筑物脆弱性', buildingRiskItems('polygon')),
  roadrisk_h: itemLegend('高等级道路', roadRiskItems()),
  roadrisk_m: itemLegend('次等级道路', roadRiskItems()),
  roadrisk_s: itemLegend('简单道路', roadRiskItems()),
  road_risk: itemLegend('总体道路', roadRiskItems()),
  bridge_d: itemLegend('双柱式桥梁脆弱性', buildingRiskItems('point')),
  bridge_s: itemLegend('单柱式桥梁脆弱性', buildingRiskItems('point')),
  bridge: itemLegend('总体桥梁脆弱性', buildingRiskItems('point')),
  BCNSL_results: itemLegend('历史数据模拟', [
    { label: '0 - 0.145（低）', color: '#ffff00', shape: 'polygon' },
    { label: '0.145 - 0.360（较低）', color: '#ffd700', shape: 'polygon' },
    { label: '0.360 - 0.567（中）', color: '#e68a00', shape: 'polygon' },
    { label: '0.567 - 0.766（高）', color: '#ff3300', shape: 'polygon' },
    { label: '0.766 - 0.983（极高）', color: '#e60000', shape: 'polygon' },
  ]),
  HP_Danger: itemLegend('滑坡危险性', dangerItems()),
  NSL_Danger: itemLegend('泥石流危险性', dangerItems()),
  SH_Danger: itemLegend('山洪危险性', dangerItems()),
  HP_pop_Vulnerability: itemLegend('滑坡人口脆弱性', vulnerabilityItems(false)),
  NSL_pop_Vulnerability: itemLegend('泥石流人口脆弱性', vulnerabilityItems(true)),
  SH_pop_Vulnerability: itemLegend('山洪人口脆弱性', vulnerabilityItems(true)),
  pop_risk: itemLegend('人口风险评估', [
    { label: '1 级', color: '#d95f0e', shape: 'polygon' },
    { label: '2 级', color: '#4ce600', shape: 'polygon' },
    { label: '3 级', color: '#ffffff', shape: 'polygon' },
  ]),
  linzi_hazard: itemLegend('区域危险性评估', [
    { label: '低（≤0.42）', color: '#eee400', shape: 'polygon' },
    { label: '中（0.42–0.70）', color: '#eea200', shape: 'polygon' },
    { label: '较高（0.70–0.86）', color: '#f08200', shape: 'polygon' },
    { label: '高（>0.86）', color: '#f34a00', shape: 'polygon' },
  ]),
  linzhi_population_risk_result: itemLegend('人口风险评估结果', [
    { label: '低风险（0–0.001）', color: '#eee400', shape: 'polygon' },
    { label: '中低风险（0.001–1）', color: '#f3c700', shape: 'polygon' },
    { label: '中风险（1–5）', color: '#eea200', shape: 'polygon' },
    { label: '中高风险（5–10）', color: '#f08200', shape: 'polygon' },
    { label: '高风险（>10）', color: '#f34a00', shape: 'polygon' },
  ]),
  linzhi_hazard_assessment_result: itemLegend('危险性评估结果', [
    { label: '低危险性（0–0.2）', color: '#eee400', shape: 'polygon' },
    { label: '中低危险性（0.2–0.45）', color: '#f3c700', shape: 'polygon' },
    { label: '中危险性（0.45–0.55）', color: '#eea200', shape: 'polygon' },
    { label: '中高危险性（0.55–0.8）', color: '#f08200', shape: 'polygon' },
    { label: '高危险性（0.8–1）', color: '#f34a00', shape: 'polygon' },
  ]),
  select_nodujiang: itemLegend('历史未堵江点', [
    { label: '历史未堵江点', color: '#ff0000', shape: 'point' },
  ]),
  study_area_boundary: itemLegend('研究区边界', [
    { label: '研究区边界', color: '#38e1ff', shape: 'line' },
  ]),
}

/** 平台已有专属图例的图层，自动图例同步时跳过，避免出现重复图例。 */
export const GEOSERVER_WMS_BESPOKE_LEGEND_LAYERS = new Set([
  'dem_Level_16',
  'slope_njbwf',
  'aspect_njbwf',
  'relief_njbwf',
  'pop_LinZhi',
])

export const geoserverWmsBaseName = layerName =>
  String(layerName || '').trim().split(':').pop()

export const isPlatformGeoserverWmsLayer = layerName => {
  const name = String(layerName || '').trim()
  if (!name) return false
  if (name.startsWith('ZHLXT:') || name.startsWith('ZHLXT_RISK:')) return true
  if (name.includes(':')) return false
  return Boolean(GEOSERVER_WMS_LABELS[name] || GEOSERVER_WMS_LEGENDS[name])
}

export const getGeoserverWmsLabel = layerName => {
  const name = String(layerName || '').trim()
  return GEOSERVER_WMS_LABELS[name] || GEOSERVER_WMS_LABELS[geoserverWmsBaseName(name)] || ''
}

export const getGeoserverWmsFieldLabels = layerName => {
  const name = String(layerName || '').trim()
  return GEOSERVER_WMS_FIELD_LABELS[name] || GEOSERVER_WMS_FIELD_LABELS[geoserverWmsBaseName(name)] || {}
}

export const getGeoserverWmsLegend = layerName => {
  const name = String(layerName || '').trim()
  return GEOSERVER_WMS_LEGENDS[name] || GEOSERVER_WMS_LEGENDS[geoserverWmsBaseName(name)] || null
}
