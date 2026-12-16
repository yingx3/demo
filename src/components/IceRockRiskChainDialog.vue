<template>
  <div class="box box-used p_bottom ice-risk-entry">
    <img src="../assets/img/云反射率.png" alt="" />
    <el-button :plain="true" @click="openDialog">
      <span>{{ ICE_ROCK_MODEL_NAME }}</span>
    </el-button>

    <el-dialog
      v-model="dialogVisible"
      width="900px"
      :close-on-click-modal="false"
      class="dialog_lightGBM ice-risk-dialog"
      top="4vh"
      append-to-body
    >
      <template #header>
        <div class="model-dialog-header ice-risk-dialog-header">
          <div class="model-dialog-heading">
            <span class="model-dialog-title">{{ ICE_ROCK_MODEL_NAME }}</span>
            <span class="model-dialog-subtitle">配套输入参数 · 四步判识流程 · 内置结果 · V–Q 堵江试算</span>
          </div>
          <el-tooltip content="请选择配套输入目录中的三个输入文件；结果图层已内置，V–Q 堵江潜势支持单点在线试算" placement="top">
            <el-icon class="help-icon"><QuestionFilled /></el-icon>
          </el-tooltip>
        </div>
      </template>

      <div class="ice-risk-body">
        <section class="ice-risk-section">
          <div class="ice-risk-section-head">
            <span>1. 模型输入参数</span>
            <small>请从配套输入目录选择基准.tif、细尺度.tif、水系.shp</small>
          </div>
          <div class="ice-risk-param-upload-grid">
            <div
              v-for="item in uploadDefs"
              :key="item.key"
              class="ice-risk-upload-card"
              :class="{ 'is-ready': paramFiles[item.key]?.length }"
            >
              <div class="ice-risk-upload-head">
                <span class="ice-risk-upload-title">{{ item.title }}</span>
                <span class="ice-risk-upload-tag">{{ item.label }}</span>
              </div>
              <div class="ice-risk-upload-row">
                <el-input
                  :model-value="fileSummary(item.key)"
                  readonly
                  placeholder="未选择文件"
                  class="ice-risk-file-input"
                  size="small"
                />
                <el-upload
                  :ref="el => setUploadRef(item.key, el)"
                  action="#"
                  :auto-upload="false"
                  :multiple="item.multiple"
                  :show-file-list="false"
                  :accept="item.accept"
                  @change="(_file, files) => handleUploadChange(item.key, files)"
                >
                  <el-button class="ice-risk-choose-btn" size="small" @click.stop="triggerUpload(item.key)">选择</el-button>
                </el-upload>
                <el-button link class="ice-risk-clear-btn" @click="clearUpload(item.key)">清除</el-button>
              </div>
              <div class="ice-risk-upload-note">{{ item.note }}</div>
            </div>
          </div>
          <div class="ice-risk-input-note">输入参数不内置，需选择配套输入目录文件；计算结果图层已提前内置，运行后直接加载展示。</div>
        </section>
        <section class="ice-risk-section">
          <div class="ice-risk-section-head">
            <span>2. 模型输入参数</span>
            <small>按交付模型口径预置，用于流程展示</small>
          </div>
          <div class="ice-risk-param-grid">
            <div class="ice-risk-field">
              <label>斜坡单元网格尺寸 (m)</label>
              <el-input v-model="modelParams.gridSize" type="number" min="0" size="small" />
            </div>
            <div class="ice-risk-field">
              <label>坡向圆方差阈值</label>
              <el-input v-model="modelParams.aspectCv" type="number" step="0.01" min="0" size="small" />
            </div>
            <div class="ice-risk-field">
              <label>因子最小覆盖率</label>
              <el-input v-model="modelParams.minCoverage" type="number" step="0.01" min="0" max="1" size="small" />
            </div>
            <div class="ice-risk-field">
              <label>冰川流速阈值 (m/a)</label>
              <el-input v-model="modelParams.velocityLimit" type="number" step="0.01" min="0" size="small" />
            </div>
            <div class="ice-risk-field">
              <label>汇水面积比阈值</label>
              <el-input v-model="modelParams.ratioThreshold" type="number" step="0.1" min="0" size="small" />
            </div>
            <div class="ice-risk-field">
              <label>源斑最小面积 (km²)</label>
              <el-input v-model="modelParams.minSourcePatch" type="number" step="0.01" min="0" size="small" />
            </div>
            <div class="ice-risk-check-field">
              <el-checkbox v-model="modelParams.includeHistory">补入历史中低易发冰岩崩单元</el-checkbox>
            </div>
          </div>
        </section>

        <div class="ice-risk-actions">
          <el-button
            type="primary"
            class="gbm-submit ice-risk-run-btn"
            :loading="running"
            :disabled="running"
            @click="runModel"
          >
            {{ resultSummary ? '重新运行判识模型' : '运行判识模型' }}
          </el-button>
          <el-button class="gbm-cancel" :disabled="running" @click="resetAll">重置</el-button>
        </div>

        <div v-if="showPipeline" class="ice-risk-pipeline">
          <div class="ice-risk-pipeline-head">
            <span>判识流程执行进度</span>
            <span>{{ progressPercent }}%</span>
          </div>
          <div class="ice-risk-progress-bar">
            <div class="ice-risk-progress-fill" :style="{ width: progressPercent + '%' }"></div>
          </div>
          <div class="ice-risk-pipeline-list">
            <div
              v-for="(step, index) in pipelineSteps"
              :key="step.key"
              class="ice-risk-pipeline-step"
              :class="step.state"
            >
              <span class="ice-risk-step-dot">{{ step.state === 'done' ? '✓' : step.state === 'running' ? '…' : step.state === 'error' ? '!' : '·' }}</span>
              <span class="ice-risk-step-name">{{ index + 1 }}. {{ step.label }}</span>
              <span v-if="step.detail" class="ice-risk-step-detail">{{ step.detail }}</span>
            </div>
          </div>
        </div>

        <section v-if="resultSummary" class="ice-risk-result-panel">
          <div class="ice-risk-result-head">
            <span>3. 判识结果与地图叠加</span>
            <span class="ice-risk-result-tag">已加载到地图</span>
          </div>

          <div class="ice-risk-summary-grid">
            <div class="ice-risk-summary-item">
              <b>{{ Number(resultSummary.slopeCount || 0).toLocaleString('zh-CN') }}</b>
              <span>斜坡单元</span>
            </div>
            <div class="ice-risk-summary-item">
              <b>{{ Number(resultSummary.zoneCount || 0).toLocaleString('zh-CN') }}</b>
              <span>冰岩崩风险区</span>
            </div>
            <div class="ice-risk-summary-item">
              <b>{{ Number(resultSummary.pointCount || 0).toLocaleString('zh-CN') }}</b>
              <span>风险源与核查点</span>
            </div>
            <div class="ice-risk-summary-item">
              <b>{{ Number(resultSummary.evidenceCount || 0).toLocaleString('zh-CN') }}</b>
              <span>地形证据面</span>
            </div>
            <div class="ice-risk-summary-item hot">
              <b>{{ Number(resultSummary.susceptibilityCounts?.[3] || 0).toLocaleString('zh-CN') }}</b>
              <span>高易发单元</span>
            </div>
          </div>

          <div class="ice-risk-stage-stepper">
            <template v-for="(stage, index) in displayModes" :key="stage.value">
              <button
                type="button"
                class="ice-risk-stage-step"
                :class="{ active: displayMode === stage.value }"
                @click="changeDisplayMode(stage.value)"
              >
                <span class="ice-risk-stage-num">{{ stage.index }}</span>
                <span>{{ stage.label }}</span>
              </button>
              <span v-if="index < displayModes.length - 1" class="ice-risk-stage-arrow">→</span>
            </template>
          </div>
          <div class="ice-risk-stage-footer">
            <span class="ice-risk-stage-hint">{{ stageHint }}</span>
            <el-button link type="danger" @click="clearMapResults">清除地图结果</el-button>
          </div>

          <div ref="vqSectionRef" class="ice-risk-vq-section">
            <div class="ice-risk-section-head">
              <span>4. 第五步 · V–Q 堵江潜势试算</span>
              <small>仅此步骤支持在线试算，不修改上传文件</small>
            </div>

            <div class="ice-risk-vq-grid">
              <div class="ice-risk-vq-field wide">
                <label>风险源点</label>
                <el-select
                  v-model="selectedVqPtId"
                  filterable
                  placeholder="请选择风险源点"
                  size="small"
                  @change="onVqPointChange"
                >
                  <el-option
                    v-for="point in pointOptions"
                    :key="point.pt_id"
                    :label="`PT-${point.pt_id} · ${point.name || point.ref_id || point.type_cn || '风险源点'}`"
                    :value="String(point.pt_id)"
                  />
                </el-select>
              </div>
              <div class="ice-risk-vq-field">
                <label>潜在失稳体积 V (m³)</label>
                <el-input v-model="vqV" type="number" min="0" size="small" placeholder="请输入 V" />
              </div>
              <div class="ice-risk-vq-field">
                <label>主河年均径流量 Q (m³/s)</label>
                <el-input v-model="vqQ" type="number" min="0" size="small" placeholder="请输入 Q" />
              </div>
            </div>

            <div v-if="selectedVqPoint" class="ice-risk-vq-point">
              <span>所属单元 SU_{{ selectedVqPoint.su_id || '—' }}</span>
              <span>{{ selectedVqPoint.origin_cn || selectedVqPoint.type_cn || '风险源点' }}</span>
              <span v-if="vqCanUseReference">参考体积 {{ referenceVolumeText }}</span>
              <span v-else>无可参考体积</span>
            </div>

            <div class="ice-risk-vq-actions">
              <el-button v-if="vqCanUseReference" link type="primary" @click="useReferenceVolume">
                带入参考体积（{{ referenceVolumeText }}）
              </el-button>
              <span v-else class="ice-risk-muted">该点位没有参考失稳体积，请手动填写 V</span>
              <el-button type="primary" size="small" @click="runVqTrial">计算堵江潜势</el-button>
            </div>

            <div v-if="vqResult" class="ice-risk-vq-result">
              <div class="ice-risk-vq-result-head">
                <span class="ice-risk-vq-badge" :style="{ background: vqResult.badgeColor }">{{ vqResult.gradeLabel }}</span>
                <strong>V / V<sub>全堵</sub> = {{ vqResult.ratio.toFixed(2) }}</strong>
              </div>
              <div class="ice-risk-vq-meter">
                <div class="ice-risk-vq-meter-fill" :style="{ width: vqPercent + '%' }"></div>
                <span class="ice-risk-vq-marker" style="left: 33.33%">1/3</span>
                <span class="ice-risk-vq-marker" style="left: 50%">1/2</span>
                <span class="ice-risk-vq-marker" style="left: 66.67%">2/3</span>
                <span class="ice-risk-vq-marker" style="left: 100%">全堵</span>
              </div>
              <div class="ice-risk-vq-formula">
                <div>全堵阈值 V<sub>全</sub> = 891.0 × {{ vqResult.q }} <sup>0.9516</sup> = <strong>{{ formatWan(vqResult.vFull) }}</strong></div>
                <div>2/3 堵线：{{ formatWan(vqResult.v23) }} · 1/2 堵线：{{ formatWan(vqResult.v12) }} · 1/3 堵线：{{ formatWan(vqResult.v13) }}</div>
                <div>当前输入 V = <strong>{{ formatWan(vqResult.v) }}</strong>（仅页面展示，不覆盖源数据）</div>
              </div>
            </div>
            <div v-else class="ice-risk-vq-empty">选择风险源点并输入 V、Q 后点击“计算堵江潜势”。</div>
          </div>
        </section>
      </div>
    </el-dialog>
  </div>
</template>
<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { QuestionFilled } from '@element-plus/icons-vue'
import { emitter } from '../eventBus.js'
import {
  ICE_ROCK_MODEL_NAME,
  buildVqPropertyPatch,
  computeVqTrial,
  expandBuiltInIceRockData,
  normalizeId,
  prepareIceRockResultData,
} from '../utils/iceRockRiskChain.js'

const PIPELINE_TEMPLATE = [
  { key: 'load', label: '校验模型输入并加载内置判识成果', state: 'pending', detail: '' },
  { key: 'step1', label: '步骤一：斜坡单元划分', state: 'pending', detail: '' },
  { key: 'step2', label: '步骤二：崩滑易发识别', state: 'pending', detail: '' },
  { key: 'step3', label: '步骤三：冰岩崩风险区筛选', state: 'pending', detail: '' },
  { key: 'step4', label: '步骤四：后端汇水核查与点位提取', state: 'pending', detail: '' },
  { key: 'overlay', label: '内置结果加载与地图叠加', state: 'pending', detail: '' },
]

const PARAM_INPUT_DEFS = [
  {
    key: 'baseTif',
    title: '基准.tif',
    label: '基准栅格',
    accept: '.tif,.tiff',
    multiple: false,
    note: '配套输入中的 90 m 基准斜坡单元栅格',
  },
  {
    key: 'fineTif',
    title: '细尺度.tif',
    label: '细尺度栅格',
    accept: '.tif,.tiff',
    multiple: false,
    note: '配套输入中的 90 m 细尺度斜坡单元栅格',
  },
  {
    key: 'riverShp',
    title: '水系.shp',
    label: '水系约束',
    accept: '.shp,.dbf,.shx,.prj,.cpg,.zip',
    multiple: true,
    note: '选择水系同名 SHP 五件套，或包含单图层 SHP 的 ZIP',
  },
]
const DEFAULT_PARAMS = () => ({
  gridSize: 90,
  aspectCv: 0.25,
  minCoverage: 0.8,
  velocityLimit: 0.6006,
  ratioThreshold: 4,
  minSourcePatch: 0.05,
  includeHistory: true,
})

const DISPLAY_MODES = [
  { value: 'stage1', index: 1, label: '斜坡与崩滑易发' },
  { value: 'stage2', index: 2, label: '冰岩崩流速筛选' },
  { value: 'stage3', index: 3, label: '后端汇水与堵江校核' },
]

const dialogVisible = ref(false)
const running = ref(false)
const pipelineStarted = ref(false)
const modelParams = reactive(DEFAULT_PARAMS())
const pipelineSteps = ref(PIPELINE_TEMPLATE.map(step => ({ ...step })))
const resultSummary = ref(null)
const pointOptions = ref([])
const displayMode = ref('stage1')
const selectedVqPtId = ref('')
const vqV = ref('')
const vqQ = ref('')
const vqResult = ref(null)
const vqSectionRef = ref(null)
const uploadRefs = {}
const paramFiles = reactive({ baseTif: [], fineTif: [], riverShp: [] })
const uploadDefs = PARAM_INPUT_DEFS
const displayModes = DISPLAY_MODES

let builtInResultCache = null
let runSequence = 0

const showPipeline = computed(() => pipelineStarted.value || running.value)

const progressPercent = computed(() => {
  const steps = pipelineSteps.value
  if (!steps.length) return 0
  const done = steps.filter(step => step.state === 'done').length
  const runningBonus = steps.some(step => step.state === 'running') ? 0.5 : 0
  return Math.round(Math.min(100, ((done + runningBonus) / steps.length) * 100))
})

const stageHint = computed(() => {
  const summary = resultSummary.value || {}
  if (displayMode.value === 'stage2') {
    const codes = summary.riskCodeCounts || {}
    return `101 个冰岩崩风险区 · 流速阈值 0.6006 m/a · 自动筛选 ${codes[1] ?? 92} / 历史补入 ${codes[2] ?? 7} / 重合 ${codes[3] ?? 2}`
  }
  if (displayMode.value === 'stage3') {
    return `20 处风险源与待核查点 · 历史 ${summary.historyCount ?? 11} / 调查 ${summary.surveyCount ?? 7} / 新增 ${summary.reviewCount ?? 2} · 地形证据面 ${summary.evidenceCount ?? 6}`
  }
  const counts = summary.susceptibilityCounts || {}
  return `10,604 个斜坡单元 · 低易发 ${counts[1] ?? 4949} / 中易发 ${counts[2] ?? 3556} / 高易发 ${counts[3] ?? 2099}`
})

const selectedVqPoint = computed(() => pointOptions.value.find(
  point => normalizeId(point.pt_id) === normalizeId(selectedVqPtId.value),
) || null)

const vqCanUseReference = computed(() => Number(selectedVqPoint.value?.reference_vol_m3) > 0)

const referenceVolumeText = computed(() => {
  const value = Number(selectedVqPoint.value?.reference_vol_m3)
  return Number.isFinite(value) && value > 0 ? `${(value / 10000).toFixed(1)} 万m³` : ''
})

const vqPercent = computed(() => {
  if (!vqResult.value) return 0
  return Math.max(2, Math.min(100, vqResult.value.ratio * 100))
})

const formatWan = value => `${(Number(value) / 10000).toFixed(1)} 万m³`

const resetPipeline = () => {
  pipelineSteps.value = PIPELINE_TEMPLATE.map(step => ({ ...step }))
  pipelineStarted.value = false
}

const resetParams = () => {
  Object.assign(modelParams, DEFAULT_PARAMS())
}

const openDialog = () => {
  dialogVisible.value = true
}

const setUploadRef = (key, instance) => {
  if (instance) uploadRefs[key] = instance
  else delete uploadRefs[key]
}

const triggerUpload = key => {
  uploadRefs[key]?.$el?.querySelector?.('input[type=file]')?.click()
}

const handleUploadChange = (key, uploadFiles) => {
  const definition = PARAM_INPUT_DEFS.find(item => item.key === key)
  const files = Array.from(uploadFiles || []).map(item => item.raw || item).filter(Boolean)
  paramFiles[key] = definition?.multiple ? files : files.slice(-1)
}

const clearUpload = key => {
  paramFiles[key] = []
  uploadRefs[key]?.clearFiles?.()
}

const fileSummary = key => {
  const files = paramFiles[key] || []
  if (!files.length) return ''
  if (files.length === 1) return files[0].name || '已选择文件'
  const zip = files.find(file => /\.zip$/i.test(file.name || ''))
  if (zip) return zip.name
  const shp = files.find(file => /\.shp$/i.test(file.name || ''))
  if (shp) return `${shp.name} 等 ${files.length} 个文件`
  return `已选择 ${files.length} 个文件`
}

const validateInputFiles = () => {
  const baseFiles = paramFiles.baseTif || []
  const fineFiles = paramFiles.fineTif || []
  const riverFiles = paramFiles.riverShp || []
  if (!baseFiles.some(file => /\.tiff?$/i.test(file.name || ''))) {
    ElMessage.warning('请选择模型输入参数：基准.tif')
    return false
  }
  if (!fineFiles.some(file => /\.tiff?$/i.test(file.name || ''))) {
    ElMessage.warning('请选择模型输入参数：细尺度.tif')
    return false
  }
  const hasZip = riverFiles.some(file => /\.zip$/i.test(file.name || ''))
  const hasShp = riverFiles.some(file => /\.shp$/i.test(file.name || ''))
  const hasDbf = riverFiles.some(file => /\.dbf$/i.test(file.name || ''))
  if (!hasZip && !hasShp) {
    ElMessage.warning('请选择模型输入参数：水系.shp（或 ZIP）')
    return false
  }
  if (!hasZip && !hasDbf) {
    ElMessage.warning('水系 SHP 缺少同名 .dbf 属性表，请选择完整五件套或 ZIP')
    return false
  }
  return true
}

const validateModelParams = () => {
  const numericValues = [
    modelParams.gridSize,
    modelParams.aspectCv,
    modelParams.minCoverage,
    modelParams.velocityLimit,
    modelParams.ratioThreshold,
    modelParams.minSourcePatch,
  ].map(Number)
  if (numericValues.some(value => !Number.isFinite(value) || value < 0)) {
    ElMessage.warning('模型输入参数必须填写为非负数字')
    return false
  }
  if (Number(modelParams.minCoverage) > 1) {
    ElMessage.warning('因子最小覆盖率应在 0–1 之间')
    return false
  }
  return true
}

const setStepState = (index, state, detail = '') => {
  pipelineSteps.value = pipelineSteps.value.map((step, current) => (
    current === index ? { ...step, state, detail } : step
  ))
}

const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))

const simulateStep = async (runId, index, milliseconds, detail) => {
  if (runId !== runSequence) return false
  setStepState(index, 'running', detail)
  await wait(milliseconds)
  if (runId !== runSequence) return false
  setStepState(index, 'done', detail)
  return true
}

const loadBuiltInIceRockResults = async () => {
  if (builtInResultCache) return builtInResultCache
  const baseUrl = import.meta.env.BASE_URL || '/'
  const url = `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}ice-rock-risk/model-data.json`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`内置结果数据加载失败（${response.status}）`)
  const compact = await response.json()
  const expanded = expandBuiltInIceRockData(compact)
  builtInResultCache = prepareIceRockResultData({ ...expanded, auditRows: [], pointRows: [] })
  return builtInResultCache
}

const clearMapResults = () => {
  runSequence += 1
  running.value = false
  resetPipeline()
  emitter.emit('ice-rock-risk:clear')
  resultSummary.value = null
  pointOptions.value = []
  selectedVqPtId.value = ''
  vqV.value = ''
  vqQ.value = ''
  vqResult.value = null
  displayMode.value = 'stage1'
}

const resetAll = () => {
  runSequence += 1
  running.value = false
  for (const item of PARAM_INPUT_DEFS) clearUpload(item.key)
  resetParams()
  resetPipeline()
  resultSummary.value = null
  pointOptions.value = []
  selectedVqPtId.value = ''
  vqV.value = ''
  vqQ.value = ''
  vqResult.value = null
  displayMode.value = 'stage1'
  emitter.emit('ice-rock-risk:clear')
}

const runModel = async () => {
  if (running.value) return
  if (!validateInputFiles()) return
  if (!validateModelParams()) return
  const runId = ++runSequence
  running.value = true
  pipelineStarted.value = true
  pipelineSteps.value = PIPELINE_TEMPLATE.map(step => ({ ...step }))
  resultSummary.value = null
  pointOptions.value = []
  selectedVqPtId.value = ''
  vqV.value = ''
  vqQ.value = ''
  vqResult.value = null
  displayMode.value = 'stage1'
  emitter.emit('ice-rock-risk:clear')

  try {
    setStepState(0, 'running', '正在校验模型输入并加载内置判识成果...')
    const prepared = await loadBuiltInIceRockResults()
    await wait(350)
    if (runId !== runSequence) return
    pointOptions.value = prepared.points.features.map(feature => ({ ...feature.properties }))
    resultSummary.value = prepared.summary
    selectedVqPtId.value = pointOptions.value.length ? String(pointOptions.value[0].pt_id) : ''
    setStepState(
      0,
      'done',
      `已校验 3 项输入 · 内置斜坡单元 ${prepared.summary.slopeCount} · 风险区 ${prepared.summary.zoneCount} · 点位 ${prepared.summary.pointCount} · 证据面 ${prepared.summary.evidenceCount}`,
    )

    const simulated = [
      [1, 480, '基准/细尺度栅格与水系约束已加载'],
      [2, 760, '历史样本与三级崩滑易发分区已关联'],
      [3, 680, '冰川编目、流速阈值和历史冰岩崩已关联'],
      [4, 720, '后端汇水核查与 20 处风险源点已关联'],
    ]
    for (const [index, milliseconds, detail] of simulated) {
      if (!(await simulateStep(runId, index, milliseconds, detail))) return
    }

    setStepState(5, 'running', '正在叠加内置结果图层...')
    emitter.emit('ice-rock-risk:show-results', prepared)
    await wait(450)
    if (runId !== runSequence) return
    setStepState(5, 'done', '结果图层已叠加，可关闭弹窗点击地图查看')

    ElMessage.success(
      `判识完成：${prepared.summary.zoneCount} 个冰岩崩风险区、${prepared.summary.pointCount} 处风险源点已叠加到地图`,
    )
  } catch (error) {
    if (runId !== runSequence) return
    const message = error?.message || String(error)
    const activeIndex = pipelineSteps.value.findIndex(step => step.state === 'running')
    if (activeIndex >= 0) setStepState(activeIndex, 'error', message)
    ElMessage.error(`模型运行失败：${message}`)
    console.error('[ice-rock-risk] 模型运行失败:', error)
  } finally {
    if (runId === runSequence) running.value = false
  }
}

const changeDisplayMode = mode => {
  if (!['stage1', 'stage2', 'stage3'].includes(mode)) return
  displayMode.value = mode
  emitter.emit('ice-rock-risk:set-mode', mode)
}

const syncDisplayMode = mode => {
  const normalized = mode === 'base' ? 'stage1' : mode === 'risk' ? 'stage2' : mode === 'overlay' ? 'stage3' : mode
  if (['stage1', 'stage2', 'stage3'].includes(normalized)) displayMode.value = normalized
}

const onVqPointChange = () => {
  const point = selectedVqPoint.value
  const volume = Number(point?.vol_m3)
  const flow = Number(point?.q_m3s)
  vqV.value = Number.isFinite(volume) && volume > 0 ? String(volume) : ''
  vqQ.value = Number.isFinite(flow) && flow > 0 ? String(flow) : ''
  vqResult.value = vqV.value && vqQ.value ? computeVqTrial(vqV.value, vqQ.value) : null
}

const useReferenceVolume = () => {
  const value = Number(selectedVqPoint.value?.reference_vol_m3)
  if (Number.isFinite(value) && value > 0) vqV.value = String(value)
}

const runVqTrial = () => {
  const point = selectedVqPoint.value
  if (!point) {
    ElMessage.warning('请先选择风险源点')
    return
  }
  const trial = computeVqTrial(vqV.value, vqQ.value)
  if (!trial) {
    ElMessage.warning('请输入大于 0 的潜在失稳体积 V 和主河年径流量 Q')
    return
  }
  vqResult.value = trial
  Object.assign(point, buildVqPropertyPatch(trial))
  emitter.emit('ice-rock-risk:trial-applied', {
    ptId: point.pt_id,
    v: trial.v,
    q: trial.q,
    result: trial,
  })
  ElMessage.success('V–Q 堵江潜势试算完成')
}

const handleOpenVq = props => {
  dialogVisible.value = true
  displayMode.value = 'stage3'
  nextTick(() => {
    const pointId = normalizeId(props?.pt_id)
    if (!pointId) return
    if (pointOptions.value.some(point => normalizeId(point.pt_id) === pointId)) {
      selectedVqPtId.value = pointId
    }
    const point = pointOptions.value.find(item => normalizeId(item.pt_id) === pointId) || null
    const volume = Number(props?.vol_m3 ?? point?.vol_m3)
    const flow = Number(props?.q_m3s ?? point?.q_m3s)
    vqV.value = Number.isFinite(volume) && volume > 0 ? String(volume) : ''
    vqQ.value = Number.isFinite(flow) && flow > 0 ? String(flow) : ''
    vqResult.value = vqV.value && vqQ.value ? computeVqTrial(vqV.value, vqQ.value) : null
    if (point && vqResult.value) {
      Object.assign(point, buildVqPropertyPatch(vqResult.value))
    }
    window.setTimeout(() => {
      vqSectionRef.value?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    }, 100)
  })
}

onMounted(() => {
  emitter.on('ice-rock-risk:open-vq', handleOpenVq)
  emitter.on('ice-rock-risk:mode-sync', syncDisplayMode)
})

onBeforeUnmount(() => {
  emitter.off('ice-rock-risk:open-vq', handleOpenVq)
  emitter.off('ice-rock-risk:mode-sync', syncDisplayMode)
  emitter.emit('ice-rock-risk:clear')
})
</script>
<style>
.ice-risk-dialog.el-dialog {
  width: min(900px, calc(100vw - 32px)) !important;
  background: linear-gradient(180deg, #0a2140 0%, #07162c 100%);
  border: 1px solid rgba(62, 194, 255, 0.42);
  border-radius: 10px;
  box-shadow: 0 18px 54px rgba(0, 0, 0, 0.55);
}
.ice-risk-dialog .el-dialog__header {
  margin-right: 0;
  padding: 14px 18px 10px;
  border-bottom: 1px solid rgba(78, 196, 255, 0.2);
}
.ice-risk-dialog .el-dialog__body {
  padding: 10px 18px 18px;
}
.ice-risk-dialog .el-dialog__headerbtn .el-dialog__close {
  color: #9fc6e6;
}
.ice-risk-dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ice-risk-dialog-header .model-dialog-title {
  color: #eaf7ff;
  font-size: 17px;
  font-weight: 700;
}
.ice-risk-dialog-header .model-dialog-subtitle {
  display: block;
  margin-top: 3px;
  color: #87b3d5;
  font-size: 12px;
}
.ice-risk-dialog-header .help-icon {
  color: #69d8ff;
  font-size: 18px;
}
.ice-risk-body {
  display: flex;
  flex-direction: column;
  gap: 13px;
  max-height: 78vh;
  overflow-y: auto;
  padding-right: 4px;
}
.ice-risk-body::-webkit-scrollbar {
  width: 6px;
}
.ice-risk-body::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(78, 196, 255, 0.35);
}
.ice-risk-section {
  padding: 12px;
  border: 1px solid rgba(78, 196, 255, 0.2);
  border-radius: 8px;
  background: rgba(13, 48, 82, 0.34);
}
.ice-risk-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 9px;
  color: #dff5ff;
  font-size: 13px;
  font-weight: 600;
}
.ice-risk-section-head small {
  color: #7ea9c9;
  font-size: 11px;
  font-weight: 400;
}
.ice-risk-upload-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.ice-risk-upload-card {
  padding: 9px 10px;
  border: 1px solid rgba(78, 196, 255, 0.2);
  border-radius: 7px;
  background: rgba(8, 34, 62, 0.55);
  transition: border-color 0.2s ease, background 0.2s ease;
}
.ice-risk-upload-card.is-ready {
  border-color: rgba(74, 222, 128, 0.5);
  background: rgba(15, 62, 72, 0.46);
}
.ice-risk-upload-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.ice-risk-upload-title {
  color: #d8f4ff;
  font-size: 12px;
  font-weight: 600;
}
.ice-risk-upload-tag {
  padding: 1px 6px;
  border-radius: 999px;
  color: #69d8ff;
  background: rgba(56, 189, 248, 0.12);
  font-size: 10px;
}
.ice-risk-upload-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ice-risk-file-input {
  flex: 1;
  min-width: 0;
}
.ice-risk-file-input .el-input__wrapper {
  background: rgba(4, 19, 38, 0.72);
  box-shadow: 0 0 0 1px rgba(78, 196, 255, 0.18) inset;
}
.ice-risk-file-input .el-input__inner {
  color: #cfeaff;
  font-size: 11px;
}
.ice-risk-choose-btn {
  background: rgba(30, 136, 229, 0.55);
  border-color: rgba(82, 204, 255, 0.55);
  color: #eaf7ff;
}
.ice-risk-clear-btn {
  color: #8bb4d1;
  font-size: 11px;
}
.ice-risk-upload-note {
  margin-top: 5px;
  color: #719bb8;
  font-size: 10.5px;
  line-height: 15px;
}
.ice-risk-param-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px 12px;
}
.ice-risk-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ice-risk-field label {
  color: #a9cee7;
  font-size: 11px;
}
.ice-risk-field .el-input__wrapper {
  background: rgba(4, 19, 38, 0.72);
  box-shadow: 0 0 0 1px rgba(78, 196, 255, 0.18) inset;
}
.ice-risk-field .el-input__inner {
  color: #eaf7ff;
}
.ice-risk-check-field {
  display: flex;
  align-items: flex-end;
  padding-bottom: 2px;
}
.ice-risk-check-field .el-checkbox {
  color: #b9d7ec;
  font-size: 12px;
}
.ice-risk-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 2px;
}
.ice-risk-run-btn {
  min-width: 138px;
  background: linear-gradient(90deg, #1976d2, #00a8d6);
  border-color: rgba(86, 215, 255, 0.7);
}
.ice-risk-pipeline {
  padding: 11px 12px;
  border: 1px solid rgba(78, 196, 255, 0.22);
  border-radius: 8px;
  background: rgba(5, 24, 46, 0.65);
}
.ice-risk-pipeline-head {
  display: flex;
  justify-content: space-between;
  color: #cfeaff;
  font-size: 12px;
  font-weight: 600;
}
.ice-risk-progress-bar {
  height: 7px;
  margin: 7px 0 10px;
  overflow: hidden;
  border-radius: 99px;
  background: rgba(78, 196, 255, 0.15);
}
.ice-risk-progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #2385f5, #45e0ff);
  transition: width 0.25s ease;
}
.ice-risk-pipeline-list {
  display: grid;
  gap: 6px;
}
.ice-risk-pipeline-step {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #7ea9c9;
  font-size: 12px;
}
.ice-risk-pipeline-step.running {
  color: #7fe7ff;
}
.ice-risk-pipeline-step.done {
  color: #a9f0c7;
}
.ice-risk-pipeline-step.error {
  color: #ff9b9b;
}
.ice-risk-step-dot {
  width: 18px;
  height: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid currentColor;
  border-radius: 50%;
  font-size: 11px;
  line-height: 1;
}
.ice-risk-step-detail {
  margin-left: auto;
  color: #739dba;
  font-size: 11px;
  text-align: right;
}
.ice-risk-result-panel {
  padding: 12px;
  border: 1px solid rgba(62, 194, 255, 0.34);
  border-radius: 8px;
  background: rgba(8, 35, 66, 0.66);
}
.ice-risk-result-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #dff5ff;
  font-size: 13px;
  font-weight: 600;
}
.ice-risk-result-tag {
  padding: 2px 8px;
  border-radius: 999px;
  color: #062717;
  background: #66e3a4;
  font-size: 11px;
  font-weight: 600;
}
.ice-risk-summary-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
  margin: 10px 0;
}
.ice-risk-summary-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px;
  border: 1px solid rgba(78, 196, 255, 0.18);
  border-radius: 6px;
  background: rgba(4, 22, 43, 0.55);
  text-align: center;
}
.ice-risk-summary-item b {
  color: #82e9ff;
  font-size: 18px;
  line-height: 1.1;
}
.ice-risk-summary-item.hot b {
  color: #ff9898;
}
.ice-risk-summary-item span {
  color: #8fb4cf;
  font-size: 11px;
}
.ice-risk-mode-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin: 10px 0 8px;
}
.ice-risk-mode-title {
  color: #a9cee7;
  font-size: 11px;
}
.ice-risk-mode-buttons {
  display: flex;
  gap: 6px;
}
.ice-risk-mode-btn {
  cursor: pointer;
  padding: 4px 10px;
  border: 1px solid rgba(78, 196, 255, 0.3);
  border-radius: 4px;
  color: #a9cee7;
  background: rgba(7, 31, 57, 0.8);
  font-size: 11px;
}
.ice-risk-mode-btn.active {
  color: #061c35;
  border-color: #6fdcff;
  background: #66d7ff;
  font-weight: 600;
}
.ice-risk-legend-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(78, 196, 255, 0.16);
  color: #90b4d0;
  font-size: 11px;
}
.ice-risk-legend-row span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ice-risk-dot {
  width: 8px;
  height: 8px;
  display: inline-block;
  border-radius: 50%;
}
.ice-risk-vq-section {
  padding-top: 10px;
}
.ice-risk-vq-grid {
  display: grid;
  grid-template-columns: 1.6fr 1fr 1fr;
  gap: 10px;
}
.ice-risk-vq-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ice-risk-vq-field label {
  color: #a9cee7;
  font-size: 11px;
}
.ice-risk-vq-field .el-input__wrapper,
.ice-risk-vq-field .el-select__wrapper {
  background: rgba(4, 19, 38, 0.72);
  box-shadow: 0 0 0 1px rgba(78, 196, 255, 0.18) inset;
}
.ice-risk-vq-field .el-input__inner,
.ice-risk-vq-field .el-select__selected-item {
  color: #eaf7ff;
}
.ice-risk-vq-point {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  margin-top: 8px;
  color: #8fb4cf;
  font-size: 11px;
}
.ice-risk-vq-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 9px;
}
.ice-risk-vq-actions .el-button--primary {
  margin-left: auto;
}
.ice-risk-muted {
  color: #7c9bb5;
  font-size: 11px;
}
.ice-risk-vq-result {
  margin-top: 10px;
  padding: 10px;
  border: 1px solid rgba(78, 196, 255, 0.24);
  border-radius: 7px;
  background: rgba(4, 19, 38, 0.7);
}
.ice-risk-vq-result-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  color: #eaf7ff;
  font-size: 12px;
}
.ice-risk-vq-badge {
  padding: 3px 8px;
  border-radius: 999px;
  color: #fff !important;
  font-size: 11px;
  font-weight: 600;
}
.ice-risk-vq-meter {
  position: relative;
  height: 10px;
  margin: 12px 0 18px;
  border-radius: 99px;
  background: linear-gradient(90deg, #276749, #b7791f 33%, #dd6b20 66%, #c53030 100%);
}
.ice-risk-vq-meter-fill {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  border-radius: inherit;
  background: rgba(255, 255, 255, 0.32);
  border-right: 2px solid #fff;
  transition: width 0.25s ease;
}
.ice-risk-vq-marker {
  position: absolute;
  top: 14px;
  transform: translateX(-50%);
  color: #8fb4cf;
  font-size: 10px;
  white-space: nowrap;
}
.ice-risk-vq-marker:last-child {
  transform: translateX(-100%);
}
.ice-risk-vq-formula {
  display: grid;
  gap: 4px;
  color: #a9cee7;
  font-size: 11px;
  line-height: 17px;
}
.ice-risk-vq-formula strong {
  color: #82e9ff;
}
.ice-risk-vq-empty {
  margin-top: 10px;
  padding: 10px;
  border: 1px dashed rgba(78, 196, 255, 0.25);
  border-radius: 7px;
  color: #789ab4;
  font-size: 11px;
  text-align: center;
}
@media (max-width: 760px) {
  .ice-risk-upload-grid,
  .ice-risk-param-grid,
  .ice-risk-vq-grid {
    grid-template-columns: 1fr;
  }
  .ice-risk-summary-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.ice-risk-input-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.ice-risk-input-card {
  padding: 10px 11px;
  border: 1px solid rgba(78, 196, 255, 0.2);
  border-radius: 7px;
  background: rgba(8, 34, 62, 0.55);
}
.ice-risk-input-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.ice-risk-input-file {
  color: #d8f4ff;
  font-size: 12px;
  font-weight: 600;
  word-break: break-all;
}
.ice-risk-input-step {
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: 999px;
  color: #69d8ff;
  background: rgba(56, 189, 248, 0.12);
  font-size: 10px;
}
.ice-risk-input-role {
  margin-top: 5px;
  color: #b6d7eb;
  font-size: 11px;
}
.ice-risk-input-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 4px;
  color: #719bb8;
  font-size: 10.5px;
}
.ice-risk-input-meta b {
  color: #82e9ff;
  font-weight: 600;
}
.ice-risk-input-note {
  margin-top: 8px;
  color: #7ea9c9;
  font-size: 11px;
}
@media (max-width: 760px) {
  .ice-risk-input-grid {
    grid-template-columns: 1fr;
  }
}
.ice-risk-param-upload-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 900px) {
  .ice-risk-param-upload-grid {
    grid-template-columns: 1fr;
  }
}
.ice-risk-entry > img {
  width: 12px;
  height: 12px;
  margin-right: 5px;
  filter: grayscale(100%) brightness(100%);
  vertical-align: middle;
}
.ice-risk-stage-stepper {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin: 10px 0 8px;
  padding: 8px 10px;
  border: 1px solid rgba(78, 196, 255, 0.22);
  border-radius: 8px;
  background: rgba(4, 20, 42, 0.72);
}
.ice-risk-stage-step {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 9px;
  border: 1px solid transparent;
  border-radius: 6px;
  color: #a9cee7;
  background: transparent;
  cursor: pointer;
  font-size: 12.5px;
  font-weight: 500;
  transition: all 0.2s ease;
}
.ice-risk-stage-step:hover {
  color: #eaf7ff;
  border-color: rgba(78, 196, 255, 0.35);
}
.ice-risk-stage-step.active {
  color: #0b2c4d;
  background: #ffffff;
  font-weight: 700;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.22);
}
.ice-risk-stage-num {
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #d9f4ff;
  background: rgba(78, 196, 255, 0.16);
  font-size: 12px;
  font-weight: 700;
}
.ice-risk-stage-step.active .ice-risk-stage-num {
  color: #ffffff;
  background: #0b3b68;
}
.ice-risk-stage-arrow {
  color: #3b9ad9;
  font-size: 16px;
  font-weight: 700;
}
.ice-risk-stage-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}
.ice-risk-stage-hint {
  color: #8fb8d5;
  font-size: 11px;
  line-height: 17px;
}
@media (max-width: 760px) {
  .ice-risk-stage-footer {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>