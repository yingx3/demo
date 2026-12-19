<template>
  <div class="monitoring-feed-popup-host">
    <!-- 新增：气象 CHGS01 弹窗 -->
    <el-dialog
      v-model="weatherVisible"
      width="920px"
      top="7vh"
      append-to-body
      draggable
      :close-on-click-modal="true"
      class="monitoring-feed-dialog"
      @opened="onWeatherOpened"
      @closed="disposeWeatherCharts"
    >
      <template #header>
        <div class="mf-header">
          <span class="mf-title">气象监测 · CHGS01</span>
          <span class="mf-subtitle">{{ weatherMetaLine }}</span>
        </div>
      </template>
      <div class="mf-body">
        <div class="mf-mode-tabs">
          <button
            type="button"
            class="mf-mode-btn"
            :class="{ active: weatherMode === 'live' }"
            @click="switchWeatherMode('live')"
          >
            实时数据
          </button>
          <button
            type="button"
            class="mf-mode-btn"
            :class="{ active: weatherMode === 'history' }"
            @click="switchWeatherMode('history')"
          >
            历史记录（7天）
          </button>
        </div>
        <template v-if="weatherMode === 'live'">
          <div v-if="weatherLoading" class="mf-loading">正在读取 CHGS01 气象数据...</div>
          <el-alert
            v-else-if="weatherError"
            :title="weatherError"
            type="warning"
            :closable="false"
            show-icon
          />
          <template v-else-if="weatherData">
            <div class="mf-meta">{{ weatherMetaLine }}</div>
            <div class="mf-grid mf-grid-4">
              <div v-for="item in weatherCards" :key="item.label" class="mf-card">
                <span class="mf-card-label">{{ item.label }}</span>
                <strong class="mf-card-value">{{ item.value }}</strong>
              </div>
            </div>
            <div class="mf-chart-title">近 24 小时温度 / 湿度趋势</div>
            <div ref="weatherChartRef" class="mf-chart"></div>
          </template>
          <el-empty v-else description="暂无 CHGS01 气象数据" />
        </template>
        <div v-else class="mf-history-panel">
          <div class="mf-history-toolbar">
            <div class="mf-channel-tabs">
              <button
                type="button"
                class="mf-channel-btn"
                :class="{ active: weatherHistoryRange === '24h' }"
                @click="setWeatherHistoryRange('24h')"
              >
                近24小时
              </button>
              <button
                type="button"
                class="mf-channel-btn"
                :class="{ active: weatherHistoryRange === '7d' }"
                @click="setWeatherHistoryRange('7d')"
              >
                近7天
              </button>
            </div>
            <el-button size="small" :loading="weatherHistoryLoading" @click="loadWeatherHistory">
              刷新
            </el-button>
          </div>
          <div v-if="weatherHistoryLoading" class="mf-loading">正在读取历史气象数据...</div>
          <el-alert
            v-else-if="weatherHistoryError"
            :title="weatherHistoryError"
            type="warning"
            :closable="false"
            show-icon
          />
          <template v-else>
            <div class="mf-chart-title">历史温湿度趋势</div>
            <div ref="weatherHistoryChartRef" class="mf-chart"></div>
            <div class="mf-table-wrap">
              <el-table
                :data="weatherHistoryRows"
                size="small"
                max-height="260"
                stripe
                empty-text="暂无历史气象数据"
              >
                <el-table-column label="时间" min-width="145">
                  <template #default="{ row }">{{ formatCstTime(row.time) }}</template>
                </el-table-column>
                <el-table-column label="温度(℃)" width="90">
                  <template #default="{ row }">{{ formatNum(row.temperature_c, 1) }}</template>
                </el-table-column>
                <el-table-column label="湿度(%)" width="90">
                  <template #default="{ row }">{{ formatNum(row.humidity_pct, 1) }}</template>
                </el-table-column>
                <el-table-column label="气压(hPa)" width="100">
                  <template #default="{ row }">{{ formatNum(row.pressure_hpa, 1) }}</template>
                </el-table-column>
                <el-table-column label="风速(m/s)" width="95">
                  <template #default="{ row }">{{ formatNum(row.wind_speed_ms, 1) }}</template>
                </el-table-column>
                <el-table-column label="降水(mm)" width="90">
                  <template #default="{ row }">{{ formatNum(row.precipitation_mm, 2) }}</template>
                </el-table-column>
                <el-table-column label="光照(Lux)" width="90">
                  <template #default="{ row }">{{ formatNum(row.light_lux, 0) }}</template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </div>
      </div>
    </el-dialog>

    <!-- 新增：地震动设备 5200369 弹窗 -->
    <el-dialog
      v-model="seismicVisible"
      width="1000px"
      top="6vh"
      append-to-body
      draggable
      :close-on-click-modal="true"
      class="monitoring-feed-dialog"
      @opened="onSeismicOpened"
      @closed="disposeSeismicCharts"
    >
      <template #header>
        <div class="mf-header">
          <span class="mf-title">{{ seismicDeviceTitle }}</span>
          <span class="mf-subtitle">{{ seismicMetaLine }}</span>
        </div>
      </template>
      <div class="mf-body">
        <div class="mf-mode-tabs">
          <button
            type="button"
            class="mf-mode-btn"
            :class="{ active: seismicMode === 'live' }"
            @click="switchSeismicMode('live')"
          >
            {{ isSyntheticSeismic ? '最近数据' : '实时数据' }}
          </button>
          <button
            type="button"
            class="mf-mode-btn"
            :class="{ active: seismicMode === 'history' }"
            @click="switchSeismicMode('history')"
          >
            历史记录（7天）
          </button>
        </div>
        <el-alert
          v-if="isSyntheticSeismic"
          title="该站点当前没有真实设备数据流，以下为参考设备 5200369 生成并叠加站点差异的模拟历史数据。"
          type="info"
          :closable="false"
          show-icon
          class="mf-synthetic-alert"
        />
        <template v-if="seismicMode === 'live'">
        <div v-if="seismicLoading" class="mf-loading">{{ seismicLoadingLabel }}</div>
        <el-alert
          v-else-if="seismicError"
          :title="seismicError"
          type="warning"
          :closable="false"
          show-icon
        />
        <template v-else-if="seismicData">
          <div class="mf-meta">{{ seismicMetaLine }}</div>
          <div class="mf-grid mf-grid-4">
            <div v-for="item in seismicCards" :key="item.label" class="mf-card">
              <span class="mf-card-label">{{ item.label }}</span>
              <strong class="mf-card-value">{{ item.value }}</strong>
            </div>
          </div>
          <div class="mf-chart-head">
            <span class="mf-chart-title">{{ isSyntheticSeismic ? '最近历史波形（250 Hz）' : '实时波形（250 Hz）' }}</span>
            <div class="mf-channel-tabs">
              <button
                v-for="channel in seismicChannels"
                :key="channel"
                type="button"
                class="mf-channel-btn"
                :class="{ active: seismicChannel === channel }"
                @click="switchSeismicChannel(channel)"
              >
                {{ channel }} 通道
              </button>
            </div>
          </div>
          <div class="mf-wave-meta">
            <span v-if="seismicActiveFile">文件：{{ seismicActiveFile }}</span>
            <span v-if="seismicWave">
              总点数 {{ seismicWave.totalPoints }}，展示 {{ seismicWave.count }} 点
              <template v-if="seismicWave.decimated">（已抽稀）</template>
            </span>
            <span v-if="seismicWaveError" class="mf-inline-error">{{ seismicWaveError }}</span>
          </div>
          <div ref="seismicChartRef" class="mf-chart mf-chart-tall"></div>
          <div class="mf-predict-panel">
            <div class="mf-predict-head">
              <div>
                <div class="mf-chart-title">深度学习识别（Transformer1D）</div>
                <div class="mf-predict-hint">使用 {{ seismicDeviceName }} 最新完整 Z 通道波形，建议 30000 点</div>
              </div>
            </div>
            <el-alert
              v-if="seismicPredictError"
              :title="seismicPredictError"
              type="warning"
              :closable="false"
              show-icon
            />
            <div v-else-if="seismicPredictLoading" class="mf-predict-empty">
              正在自动调用 Transformer1D 进行识别...
            </div>
            <div v-else-if="seismicPredictResult" class="mf-predict-result">
              <div
                class="mf-result-badge"
                :class="seismicPredictResult.detected ? 'mf-result-danger' : 'mf-result-safe'"
              >
                {{ seismicPredictResult.label }}
              </div>
              <div class="mf-result-detail">
                <span>泥石流概率：{{ formatProbability(seismicPredictResult.probability) }}</span>
                <span>耗时：{{ seismicPredictResult.elapsedMs ?? '--' }} ms</span>
                <span
                  v-if="seismicPredictResult.enoughPoints === false"
                  class="mf-inline-error"
                >
                  当前波形仅 {{ seismicPredictResult.totalPoints }} 点，模型已自动补零，结果参考性较低
                </span>
              </div>
            </div>
            <div v-else class="mf-predict-empty">
              正在等待最新 Z 通道波形并自动识别...
            </div>
          </div>
        </template>
        <el-empty v-else description="暂无地震动设备数据" />
        </template>
        <div v-else class="mf-history-panel">
          <div class="mf-history-toolbar">
            <div class="mf-channel-tabs">
              <button
                type="button"
                class="mf-channel-btn"
                :class="{ active: seismicHistoryRange === '24h' }"
                @click="setSeismicHistoryRange('24h')"
              >
                近24小时
              </button>
              <button
                type="button"
                class="mf-channel-btn"
                :class="{ active: seismicHistoryRange === '7d' }"
                @click="setSeismicHistoryRange('7d')"
              >
                近7天
              </button>
              <button
                v-for="dir in ['', 'Z', 'X', 'Y']"
                :key="dir || 'all'"
                type="button"
                class="mf-channel-btn"
                :class="{ active: seismicHistoryDirection === dir }"
                @click="setSeismicHistoryDirection(dir)"
              >
                {{ dir || '全部方向' }}
              </button>
            </div>
            <el-button size="small" :loading="seismicHistoryLoading" @click="loadSeismicHistory">
              刷新
            </el-button>
          </div>
          <div v-if="seismicHistoryLoading" class="mf-loading">正在读取地震动历史数据...</div>
          <el-alert
            v-else-if="seismicHistoryError"
            :title="seismicHistoryError"
            type="warning"
            :closable="false"
            show-icon
          />
          <template v-else>
            <div class="mf-chart-title">
              历史波形（{{ seismicHistoryRange === '7d' ? '近7天' : '近24小时' }}，抽稀）
            </div>
            <div class="mf-wave-meta">
              <span v-if="seismicHistoryOverview">
                文件 {{ seismicHistoryOverview.fileCount }} 个，原始约 {{ seismicHistoryOverview.totalPoints }} 点，展示 {{ seismicHistoryOverview.points }} 点
              </span>
              <span v-if="seismicHistoryOverview?.series?.length">
                方向： {{ seismicHistoryOverview.series.map(item => item.direction).join(' / ') }}
              </span>
              <span v-if="!seismicHistoryOverview?.points">暂无历史波形数据</span>
            </div>
            <div ref="seismicHistoryChartRef" class="mf-chart mf-chart-tall"></div>
            <div class="mf-predict-panel">
              <div class="mf-predict-head">
                <div>
                  <div class="mf-chart-title">历史波形深度学习识别</div>
                  <div class="mf-predict-hint">选择历史 Z 通道波形，调用 Transformer1D 进行识别</div>
                </div>
                <el-button
                  type="primary"
                  size="small"
                  :loading="seismicHistoryPredictLoading"
                  :disabled="!seismicHistorySelected || seismicHistorySelected.direction !== 'Z'"
                  @click="predictSeismicHistory"
                >
                  开始识别
                </el-button>
              </div>
              <el-alert
                v-if="seismicHistoryPredictError"
                :title="seismicHistoryPredictError"
                type="warning"
                :closable="false"
                show-icon
              />
              <div v-else-if="seismicHistoryPredictResult" class="mf-predict-result">
                <div
                  class="mf-result-badge"
                  :class="seismicHistoryPredictResult.detected ? 'mf-result-danger' : 'mf-result-safe'"
                >
                  {{ seismicHistoryPredictResult.label }}
                </div>
                <div class="mf-result-detail">
                  <span>泥石流概率：{{ formatProbability(seismicHistoryPredictResult.probability) }}</span>
                  <span>识别文件：{{ seismicHistoryPredictResult.file }}</span>
                  <span>耗时：{{ seismicHistoryPredictResult.elapsedMs ?? '--' }} ms</span>
                  <span
                    v-if="seismicHistoryPredictResult.enoughPoints === false"
                    class="mf-inline-error"
                  >
                    当前波形仅 {{ seismicHistoryPredictResult.totalPoints }} 点，模型已自动补零
                  </span>
                </div>
              </div>
              <div v-else class="mf-predict-empty">请选择一条 Z 通道历史波形后点击“开始识别”</div>
            </div>
            <div class="mf-chart-title">遥测历史</div>
            <div class="mf-table-wrap">
              <el-table
                :data="seismicTelemetryHistory"
                size="small"
                max-height="180"
                stripe
                empty-text="暂无遥测历史"
              >
                <el-table-column label="时间" min-width="145">
                  <template #default="{ row }">{{ formatCstTime(row.time) }}</template>
                </el-table-column>
                <el-table-column label="电压(V)" width="90">
                  <template #default="{ row }">{{ formatNum(row.battery_v, 3) }}</template>
                </el-table-column>
                <el-table-column label="倾角(°)" width="85">
                  <template #default="{ row }">{{ formatNum(row.tilt_deg, 2) }}</template>
                </el-table-column>
                <el-table-column label="4G(dBm)" width="90">
                  <template #default="{ row }">{{ formatNum(row.signal_intensity_dbm, 1) }}</template>
                </el-table-column>
                <el-table-column label="SINR(dB)" width="90">
                  <template #default="{ row }">{{ formatNum(row.sinr_db, 1) }}</template>
                </el-table-column>
                <el-table-column label="经度" min-width="105">
                  <template #default="{ row }">{{ formatNum(row.longitude, 6) }}</template>
                </el-table-column>
                <el-table-column label="纬度" min-width="105">
                  <template #default="{ row }">{{ formatNum(row.latitude, 6) }}</template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </div>
      </div>
    </el-dialog>

    <!-- 新增：GNSS 四站弹窗 -->
    <el-dialog
      v-model="gnssVisible"
      width="980px"
      top="6vh"
      append-to-body
      draggable
      :close-on-click-modal="true"
      class="monitoring-feed-dialog"
      @opened="onGnssOpened"
      @closed="disposeGnssCharts"
    >
      <template #header>
        <div class="mf-header">
          <span class="mf-title">GNSS 位移监测 · {{ gnssStationId || '四站' }}</span>
          <span class="mf-subtitle">{{ gnssMetaLine }}</span>
        </div>
      </template>
      <div class="mf-body">
        <div class="mf-mode-tabs">
          <button
            type="button"
            class="mf-mode-btn"
            :class="{ active: gnssMode === 'live' }"
            @click="switchGnssMode('live')"
          >
            实时数据
          </button>
          <button
            type="button"
            class="mf-mode-btn"
            :class="{ active: gnssMode === 'history' }"
            @click="switchGnssMode('history')"
          >
            历史记录（7天）
          </button>
        </div>
        <template v-if="gnssMode === 'live'">
        <div v-if="gnssLoading" class="mf-loading">正在读取 GNSS 四站数据...</div>
        <el-alert
          v-else-if="gnssError"
          :title="gnssError"
          type="warning"
          :closable="false"
          show-icon
        />
        <template v-else-if="gnssData">
          <div class="mf-station-tabs">
            <button
              v-for="sid in gnssStationIds"
              :key="sid"
              type="button"
              class="mf-channel-btn"
              :class="{ active: gnssStationId === sid }"
              @click="switchGnssStation(sid)"
            >
              {{ sid }}
            </button>
          </div>
          <div class="mf-meta">{{ gnssMetaLine }}</div>
          <div class="mf-grid mf-grid-4">
            <div v-for="item in gnssCards" :key="item.label" class="mf-card">
              <span class="mf-card-label">{{ item.label }}</span>
              <strong class="mf-card-value">{{ item.value }}</strong>
            </div>
          </div>
          <div class="mf-chart-title">本次采集位移曲线（ENU，单位 mm）</div>
          <div ref="gnssChartRef" class="mf-chart"></div>
          <div class="mf-predict-panel">
            <div class="mf-predict-head">
              <div>
                <div class="mf-chart-title">坡体位移灾害识别</div>
                <div class="mf-predict-hint">使用 {{ gnssStationId }} 最新位移监测数据自动识别</div>
              </div>
            </div>
            <div v-if="gnssRecognitionState === 'running'" class="mf-predict-empty">
              正在识别...
            </div>
            <div v-else-if="gnssRecognitionState === 'done'" class="mf-predict-result">
              <div class="mf-result-badge mf-result-safe">未检测到坡体位移</div>
              <div class="mf-result-detail">
                <span>识别完成</span>
                <span>监测站：{{ gnssStationId }}</span>
              </div>
            </div>
            <div v-else class="mf-predict-empty">
              等待识别...
            </div>
          </div>
        </template>
        <el-empty v-else description="暂无 GNSS 四站数据" />
        </template>
        <div v-else class="mf-history-panel">
          <div class="mf-history-toolbar">
            <div class="mf-station-tabs">
              <button
                v-for="sid in gnssStationIds"
                :key="sid"
                type="button"
                class="mf-channel-btn"
                :class="{ active: gnssStationId === sid }"
                @click="switchGnssStation(sid)"
              >
                {{ sid }}
              </button>
            </div>
            <div class="mf-channel-tabs">
              <button
                v-for="range in ['1h', '24h', '7d']"
                :key="range"
                type="button"
                class="mf-channel-btn"
                :class="{ active: gnssHistoryRange === range }"
                @click="setGnssHistoryRange(range)"
              >
                {{ range === '1h' ? '近1小时' : range === '24h' ? '近24小时' : '近7天' }}
              </button>
            </div>
            <el-button size="small" :loading="gnssHistoryLoading" @click="loadGnssHistory">
              刷新
            </el-button>
          </div>
          <div v-if="gnssHistoryLoading" class="mf-loading">正在读取 GNSS 历史数据...</div>
          <el-alert
            v-else-if="gnssHistoryError"
            :title="gnssHistoryError"
            type="warning"
            :closable="false"
            show-icon
          />
          <template v-else>
            <div class="mf-chart-title">历史位移曲线（ENU，单位 mm）</div>
            <div ref="gnssHistoryChartRef" class="mf-chart"></div>
            <div class="mf-table-wrap">
              <el-table
                :data="gnssHistoryRows"
                size="small"
                max-height="240"
                stripe
                empty-text="暂无历史 GNSS 数据"
              >
                <el-table-column label="时间" min-width="145">
                  <template #default="{ row }">{{ formatCstTime(row.time) }}</template>
                </el-table-column>
                <el-table-column label="DE(mm)" width="90">
                  <template #default="{ row }">{{ formatNum(row.de_mm, 1) }}</template>
                </el-table-column>
                <el-table-column label="DN(mm)" width="90">
                  <template #default="{ row }">{{ formatNum(row.dn_mm, 1) }}</template>
                </el-table-column>
                <el-table-column label="DU(mm)" width="90">
                  <template #default="{ row }">{{ formatNum(row.du_mm, 1) }}</template>
                </el-table-column>
                <el-table-column label="水平(mm)" width="95">
                  <template #default="{ row }">{{ formatNum(row.horizontal_displacement_mm, 1) }}</template>
                </el-table-column>
                <el-table-column prop="q_label" label="质量" width="80" />
                <el-table-column label="样本" width="75">
                  <template #default="{ row }">{{ row.sample_count ?? '--' }}</template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import * as echarts from 'echarts'
import {
  fetchMonitoringGnss,
  fetchMonitoringGnssHistory,
  fetchMonitoringSeismic,
  fetchMonitoringSeismicHistoryOverview,
  fetchMonitoringSeismicTelemetryHistory,
  fetchMonitoringSeismicWave,
  fetchMonitoringSeismicWaveformHistory,
  fetchMonitoringWeather,
  fetchMonitoringWeatherHistory,
  predictMonitoringSeismic,
} from '../services/monitoringFeedService.js'

const weatherVisible = ref(false)
const weatherLoading = ref(false)
const weatherError = ref('')
const weatherData = ref(null)
const weatherChartRef = ref(null)
const weatherMode = ref('live')
const weatherHistoryLoading = ref(false)
const weatherHistoryError = ref('')
const weatherHistoryRows = ref([])
const weatherHistoryRange = ref('24h')
const weatherHistoryChartRef = ref(null)

const seismicVisible = ref(false)
const seismicLoading = ref(false)
const seismicError = ref('')
const seismicData = ref(null)
const seismicActiveDeviceId = ref('')
const seismicChannel = ref('Z')
const seismicWave = ref(null)
const seismicWaveError = ref('')
const seismicChartRef = ref(null)
const seismicChannels = ['Z', 'X', 'Y']
const SEISMIC_DEVICE_LABELS = Object.freeze({
  '5200369': '地震动5200369',
  '5200374': '地震动5200374',
  '5200375': '地震动5200375',
  '5200376': '地震动5200376',
})
const SYNTHETIC_SEISMIC_IDS = new Set(['5200374', '5200375', '5200376'])
const isSyntheticSeismicId = value =>
  SYNTHETIC_SEISMIC_IDS.has(String(value || '').trim())
const seismicPredictLoading = ref(false)
const seismicPredictError = ref('')
const seismicPredictResult = ref(null)
const seismicMode = ref('live')
const seismicHistoryLoading = ref(false)
const seismicHistoryError = ref('')
const seismicHistoryDirection = ref('')
const seismicHistoryRange = ref('24h')
const seismicHistorySelected = ref(null)
const seismicHistoryOverview = ref(null)
const seismicHistoryChartRef = ref(null)
const seismicTelemetryHistory = ref([])
const seismicHistoryPredictLoading = ref(false)
const seismicHistoryPredictError = ref('')
const seismicHistoryPredictResult = ref(null)

const gnssVisible = ref(false)
const gnssLoading = ref(false)
const gnssError = ref('')
const gnssData = ref(null)
const gnssStationId = ref('')
const gnssChartRef = ref(null)
const gnssMode = ref('live')
const gnssHistoryLoading = ref(false)
const gnssHistoryError = ref('')
const gnssHistoryRows = ref([])
const gnssHistoryRange = ref('24h')
const gnssHistoryChartRef = ref(null)
const gnssRecognitionState = ref('idle')

let weatherChart = null
let seismicChart = null
let gnssChart = null
let gnssRecognitionTimer = null
let gnssRecognitionToken = 0
let weatherHistoryChart = null
let seismicHistoryChart = null
let gnssHistoryChart = null
let weatherRequestId = 0
let seismicRequestId = 0
let waveRequestId = 0
let predictRequestId = 0
let gnssRequestId = 0
let weatherHistoryRequestId = 0
let seismicHistoryRequestId = 0
let seismicHistoryPredictRequestId = 0
let autoSeismicPredictKey = ''
let gnssHistoryRequestId = 0

const formatNum = (value, digits = 2, unit = '') => {
  if (value === null || value === undefined || value === '') return '--'
  const num = Number(value)
  if (!Number.isFinite(num)) return '--'
  return `${num.toFixed(digits)}${unit}`
}

const formatCstTime = value => {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

const formatProbability = value => {
  if (value === null || value === undefined || value === '') return '--'
  const num = Number(value)
  return Number.isFinite(num) ? `${(num * 100).toFixed(2)}%` : '--'
}

const toChartTimestamp = value => {
  if (value === null || value === undefined || value === '') return null
  const timestamp = new Date(value).getTime()
  return Number.isFinite(timestamp) ? timestamp : null
}

const formatChartTime = (value, spanMs = 0) => {
  if (value === null || value === undefined || value === '') return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const options = spanMs >= 20 * 60 * 60 * 1000
    ? { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }
    : spanMs >= 10 * 60 * 1000
      ? { hour: '2-digit', minute: '2-digit' }
      : { hour: '2-digit', minute: '2-digit', second: '2-digit' }
  return date.toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour12: false,
    ...options,
  })
}

const getChartTimeSpan = (items, getter) => {
  const values = (Array.isArray(items) ? items : [])
    .map(item => toChartTimestamp(getter(item)))
    .filter(value => Number.isFinite(value))
  if (values.length < 2) return 0
  return Math.max(...values) - Math.min(...values)
}

const buildChartTimeSeries = (items, getTime, getValue) => {
  const result = []
  for (const item of Array.isArray(items) ? items : []) {
    const time = toChartTimestamp(getTime(item))
    const rawValue = getValue(item)
    const value = rawValue === null || rawValue === undefined || rawValue === ''
      ? NaN
      : Number(rawValue)
    if (Number.isFinite(time) && Number.isFinite(value)) result.push([time, value])
  }
  return result
}

const weatherMetaLine = computed(() => {
  const station = weatherData.value?.station || {}
  const latest = weatherData.value?.latest || {}
  const realtime = weatherData.value?.realtime || {}
  const stationId = station.ID || latest.deviceName || realtime.station_id || 'CHGS01'
  const lon = Number(station.LON ?? latest.longitude)
  const lat = Number(station.LAT ?? latest.latitude)
  const location =
    Number.isFinite(lon) && Number.isFinite(lat)
      ? `${lon.toFixed(6)}°E, ${lat.toFixed(6)}°N`
      : '坐标未知'
  return `${stationId} · S700 七合一 · ${formatCstTime(latest.observedAt || realtime.collected_at)} · ${location}`
})

const weatherCards = computed(() => {
  const metrics = weatherData.value?.latest?.metrics || {}
  return [
    { label: '温度', value: formatNum(metrics.temperature_c, 1, ' ℃') },
    { label: '相对湿度', value: formatNum(metrics.humidity_pct, 1, ' %') },
    { label: '大气压', value: formatNum(metrics.pressure_hpa, 1, ' hPa') },
    { label: '风速', value: formatNum(metrics.wind_speed_ms, 1, ' m/s') },
    { label: '风向', value: formatNum(metrics.wind_direction_deg, 1, ' °') },
    { label: '小时降雨', value: formatNum(metrics.rain_hourly_mm, 2, ' mm') },
    { label: '累计降雨', value: formatNum(metrics.rain_total_mm, 2, ' mm') },
    { label: '光照', value: formatNum(metrics.light_lux, 0, ' Lux') },
  ]
})

const seismicDeviceId = computed(() => {
  return String(
    seismicActiveDeviceId.value ||
      seismicData.value?.device?.deviceId ||
      seismicData.value?.status?.primaryDeviceId ||
      5200369,
  )
})

const isSyntheticSeismic = computed(() => {
  return Boolean(
    seismicData.value?.synthetic ||
      seismicData.value?.device?.synthetic ||
      seismicData.value?.status?.synthetic ||
      isSyntheticSeismicId(seismicDeviceId.value),
  )
})

const seismicDeviceName = computed(() => {
  const id = seismicDeviceId.value
  const device = seismicData.value?.device || {}
  return (
    SEISMIC_DEVICE_LABELS[id] ||
    device.displayName ||
    device.name ||
    `地震动${id}`
  )
})

const seismicDeviceTitle = computed(() => {
  return `地震动监测 · ${seismicDeviceName.value}`
})

const seismicLoadingLabel = computed(() => {
  if (isSyntheticSeismic.value) {
    return `正在读取 ${seismicDeviceName.value} 模拟历史数据...`
  }
  return `正在读取 ${seismicDeviceName.value} 数据...`
})

const seismicTelemetry = computed(() => {
  const id = String(seismicDeviceId.value)
  return seismicData.value?.status?.telemetry?.[id] || {}
})

const seismicMetaLine = computed(() => {
  const status = seismicData.value?.status || {}
  const telemetry = seismicTelemetry.value
  const sampleRate = Number(status.sampleRate) || 250
  const coords =
    Number.isFinite(Number(telemetry.longitude)) && Number.isFinite(Number(telemetry.latitude))
      ? `${Number(telemetry.longitude).toFixed(6)}°E, ${Number(telemetry.latitude).toFixed(6)}°N`
      : '坐标未知'
  const prefix = isSyntheticSeismic.value ? '模拟历史（无实时数据流） · ' : ''
  return `${prefix}${seismicDeviceName.value} · 采样率 ${sampleRate} Hz · ${formatCstTime(status.generatedAt)} · ${coords}`
})

const seismicCards = computed(() => {
  const t = seismicTelemetry.value
  const device = seismicData.value?.device || {}
  return [
    { label: '设备编号', value: String(seismicDeviceId.value) },
    { label: '电池电压', value: formatNum(t.battery, 3, ' V') },
    { label: '倾角', value: formatNum(t.tilt, 2, ' °') },
    { label: '4G 信号', value: formatNum(t.signalIntensity, 1, ' dBm') },
    { label: 'SINR', value: formatNum(t.sinr, 1, ' dB') },
    { label: '经度', value: formatNum(t.longitude ?? device.lng, 6, '°') },
    { label: '纬度', value: formatNum(t.latitude ?? device.lat, 6, '°') },
    { label: '高程', value: formatNum(t.height ?? device.height, 1, ' m') },
  ]
})

const getSeismicFile = channel => {
  const preferred = seismicData.value?.preferredFiles?.[channel]
  if (preferred) return preferred
  const files = (seismicData.value?.files || [])
    .filter(file => file.direction === channel)
    .sort((a, b) => {
      const pointsDiff = Number(b.points || 0) - Number(a.points || 0)
      if (pointsDiff !== 0) return pointsDiff
      return Number(b.mtime || 0) - Number(a.mtime || 0)
    })
  return files[0]?.name || ''
}

const getSeismicFileRecord = channel => {
  const name = getSeismicFile(channel)
  if (!name) return null
  return (seismicData.value?.files || []).find(file => file.name === name) || null
}

const seismicActiveFile = computed(() => getSeismicFile(seismicChannel.value))

const gnssStationIds = computed(() => {
  return Object.keys(gnssData.value?.stations || {}).filter(sid => sid !== 'ZMN00')
})

const gnssStationMeta = computed(() => {
  return gnssData.value?.stations?.[gnssStationId.value] || {}
})

const gnssLatest = computed(() => {
  return gnssData.value?.latest?.[gnssStationId.value] || {}
})

const gnssHistory = computed(() => {
  return gnssData.value?.history?.[gnssStationId.value] || []
})

const gnssMetaLine = computed(() => {
  const meta = gnssStationMeta.value
  const latest = gnssLatest.value
  const name = meta.name || gnssStationId.value || '--'
  const lon = Number(meta.lng ?? latest.lon)
  const lat = Number(meta.lat ?? latest.lat)
  const height = Number(meta.height ?? latest.height)
  const coords =
    Number.isFinite(lon) && Number.isFinite(lat)
      ? `${lon.toFixed(6)}°E, ${lat.toFixed(6)}°N`
      : '坐标未知'
  const h = Number.isFinite(height) ? ` · 高程 ${height.toFixed(1)} m` : ''
  return `${gnssStationId.value || '--'} ${name} · ${coords}${h} · ${formatCstTime(latest.timestamp_utc)}`
})

const gnssCards = computed(() => {
  const latest = gnssLatest.value
  return [
    { label: '解状态', value: latest.q_label || '--' },
    { label: '东向位移 DE', value: formatNum(latest.de_mm, 2, ' mm') },
    { label: '北向位移 DN', value: formatNum(latest.dn_mm, 2, ' mm') },
    { label: '天向位移 DU', value: formatNum(latest.du_mm, 2, ' mm') },
    { label: '水平位移', value: formatNum(latest.horizontal_displacement_mm, 2, ' mm') },
    { label: '2D 精度', value: formatNum(latest.sigma_2d_mm, 2, ' mm') },
    { label: '高程精度', value: formatNum(latest.sigma_u_mm, 2, ' mm') },
    { label: '数据时间', value: formatCstTime(latest.timestamp_utc) },
  ]
})

const chartTextStyle = { color: '#cfe9ff' }
const chartAxisLine = { lineStyle: { color: 'rgba(126,190,255,0.35)' } }
const chartSplitLine = { lineStyle: { color: 'rgba(126,190,255,0.12)' } }

const disposeChart = chart => {
  if (chart) {
    try {
      chart.dispose()
    } catch (error) {
      console.warn('[monitoring-feed] 销毁图表失败:', error)
    }
  }
  return null
}

const disposeWeatherChart = () => {
  weatherChart = disposeChart(weatherChart)
}
const disposeSeismicChart = () => {
  seismicChart = disposeChart(seismicChart)
}
const disposeGnssChart = () => {
  gnssChart = disposeChart(gnssChart)
}

const renderWeatherChart = () => {
  const el = weatherChartRef.value
  const history = weatherData.value?.history || []
  if (!el || !history.length) {
    weatherChart?.clear?.()
    return
  }
  if (!weatherChart || weatherChart.getDom() !== el) {
    weatherChart = disposeChart(weatherChart)
    weatherChart = echarts.init(el)
  }
  const timeSpanMs = getChartTimeSpan(history, item => item.time)
  weatherChart.setOption(
    {
      backgroundColor: 'transparent',
      animation: false,
      tooltip: { trigger: 'axis' },
      legend: { top: 4, textStyle: chartTextStyle },
      grid: { left: 58, right: 72, top: 46, bottom: 34 },
      xAxis: {
        type: 'time',
        name: '时间',
        nameTextStyle: chartTextStyle,
        axisLabel: {
          color: '#9fc7ea',
          hideOverlap: true,
          formatter: value => formatChartTime(value, timeSpanMs),
        },
        axisLine: chartAxisLine,
      },
      yAxis: [
        {
          type: 'value',
          name: '温度(℃)',
          nameTextStyle: chartTextStyle,
          axisLabel: { color: '#9fc7ea' },
          splitLine: chartSplitLine,
        },
        {
          type: 'value',
          name: '相对湿度(%)',
          nameTextStyle: chartTextStyle,
          axisLabel: { color: '#9fc7ea' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: '温度',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(history, item => item.time, item => item.temperature_c),
          lineStyle: { width: 2, color: '#ffb703' },
          itemStyle: { color: '#ffb703' },
        },
        {
          name: '湿度',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(history, item => item.time, item => item.humidity_pct),
          lineStyle: { width: 2, color: '#38e1ff' },
          itemStyle: { color: '#38e1ff' },
        },
      ],
    },
    true,
  )
  weatherChart.resize()
}

const renderSeismicChart = () => {
  const el = seismicChartRef.value
  const wave = seismicWave.value
  if (!el || !wave || !Array.isArray(wave.time) || !wave.time.length) {
    seismicChart?.clear?.()
    return
  }
  if (!seismicChart || seismicChart.getDom() !== el) {
    seismicChart = disposeChart(seismicChart)
    seismicChart = echarts.init(el)
  }
  const start = Number(wave.startTime) || 0
  const x = wave.time.map(t => ((Number(t) - start) / 1000).toFixed(2))
  const color = { Z: '#38e1ff', X: '#ffb703', Y: '#7dff9b' }[seismicChannel.value] || '#38e1ff'
  seismicChart.setOption(
    {
      backgroundColor: 'transparent',
      animation: false,
      tooltip: { trigger: 'axis' },
      grid: { left: 58, right: 24, top: 30, bottom: 48 },
      xAxis: {
        type: 'category',
        data: x,
        name: '时间(s)',
        nameTextStyle: chartTextStyle,
        axisLabel: { color: '#9fc7ea', show: true, hideOverlap: true },
        axisLine: chartAxisLine,
      },
      yAxis: {
        type: 'value',
        name: '电压(mV)',
        nameTextStyle: chartTextStyle,
        axisLabel: { color: '#9fc7ea' },
        splitLine: chartSplitLine,
      },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 10 }],
      series: [
        {
          name: `${seismicChannel.value} 通道`,
          type: 'line',
          showSymbol: false,
          sampling: 'lttb',
          data: wave.value,
          lineStyle: { width: 1.2, color },
          itemStyle: { color },
        },
      ],
    },
    true,
  )
  seismicChart.resize()
}

const renderGnssChart = () => {
  const el = gnssChartRef.value
  const history = gnssHistory.value
  if (!el || !history.length) {
    gnssChart?.clear?.()
    return
  }
  if (!gnssChart || gnssChart.getDom() !== el) {
    gnssChart = disposeChart(gnssChart)
    gnssChart = echarts.init(el)
  }
  const timeSpanMs = getChartTimeSpan(history, item => item.timestamp_utc)
  gnssChart.setOption(
    {
      backgroundColor: 'transparent',
      animation: false,
      tooltip: { trigger: 'axis' },
      legend: { top: 4, textStyle: chartTextStyle },
      grid: { left: 58, right: 24, top: 46, bottom: 34 },
      xAxis: {
        type: 'time',
        name: '时间',
        nameTextStyle: chartTextStyle,
        axisLabel: {
          color: '#9fc7ea',
          hideOverlap: true,
          formatter: value => formatChartTime(value, timeSpanMs),
        },
        axisLine: chartAxisLine,
      },
      yAxis: {
        type: 'value',
        name: '位移(mm)',
        nameTextStyle: chartTextStyle,
        axisLabel: { color: '#9fc7ea' },
        splitLine: chartSplitLine,
      },
      series: [
        {
          name: 'DE',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(history, item => item.timestamp_utc, item => item.de_mm),
          lineStyle: { width: 2, color: '#38e1ff' },
          itemStyle: { color: '#38e1ff' },
        },
        {
          name: 'DN',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(history, item => item.timestamp_utc, item => item.dn_mm),
          lineStyle: { width: 2, color: '#ffb703' },
          itemStyle: { color: '#ffb703' },
        },
        {
          name: 'DU',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(history, item => item.timestamp_utc, item => item.du_mm),
          lineStyle: { width: 2, color: '#7dff9b' },
          itemStyle: { color: '#7dff9b' },
        },
      ],
    },
    true,
  )
  gnssChart.resize()
}

const onWeatherOpened = () => {
  nextTick(() => setTimeout(renderWeatherChart, 30))
}
const onSeismicOpened = () => {
  nextTick(() => setTimeout(renderSeismicChart, 30))
}
const onGnssOpened = () => {
  nextTick(() => setTimeout(renderGnssChart, 30))
}

const openWeather = async () => {
  weatherVisible.value = true
  weatherMode.value = 'live'
  weatherHistoryRequestId += 1
  weatherHistoryLoading.value = false
  weatherHistoryError.value = ''
  weatherHistoryRows.value = []
  weatherLoading.value = true
  weatherError.value = ''
  weatherData.value = null
  const token = ++weatherRequestId
  try {
    const data = await fetchMonitoringWeather()
    if (token !== weatherRequestId) return
    if (!data?.ok) throw new Error(data?.error || '气象数据不可用')
    weatherData.value = data
  } catch (error) {
    if (token === weatherRequestId) weatherError.value = `读取气象数据失败：${error?.message || error}`
  } finally {
    if (token === weatherRequestId) {
      weatherLoading.value = false
      await nextTick()
      setTimeout(renderWeatherChart, 60)
    }
  }
}

const loadSeismicWave = async channel => {
  seismicChannel.value = channel
  seismicWave.value = null
  seismicChart?.clear?.()
  seismicWaveError.value = ''
  const file = seismicActiveFile.value
  if (!file) {
    seismicWaveError.value = `暂无 ${channel} 通道波形文件`
    return
  }
  const fileRecord = getSeismicFileRecord(channel)
  if (isSyntheticSeismic.value && !fileRecord?.id) {
    seismicWaveError.value = `暂无 ${channel} 通道模拟波形记录`
    return
  }
  const token = ++waveRequestId
  try {
    const requestOptions = isSyntheticSeismic.value
      ? { deviceId: String(seismicDeviceId.value), fileId: fileRecord?.id }
      : {}
    const data = await fetchMonitoringSeismicWave(file, 4000, requestOptions)
    if (token !== waveRequestId) return
    if (!data?.ok) throw new Error(data?.error || '波形数据不可用')
    seismicWave.value = data
    await nextTick()
    renderSeismicChart()
    if (channel === 'Z' && seismicMode.value === 'live') {
      setTimeout(() => { void maybeAutoPredictSeismic() }, 0)
    }
  } catch (error) {
    if (token === waveRequestId) seismicWaveError.value = `读取波形失败：${error?.message || error}`
  }
}

const switchSeismicChannel = channel => {
  if (seismicChannel.value === channel) return
  loadSeismicWave(channel)
}

const openSeismic = async payload => {
  const requestedDeviceId = String(payload?.deviceId || '').trim()
  seismicVisible.value = true
  seismicMode.value = 'live'
  seismicActiveDeviceId.value = requestedDeviceId
  seismicHistoryRequestId += 1
  seismicHistoryPredictRequestId += 1
  seismicHistoryLoading.value = false
  seismicHistoryError.value = ''
  seismicHistoryOverview.value = null
  seismicHistorySelected.value = null
  seismicTelemetryHistory.value = []
  seismicHistoryPredictLoading.value = false
  seismicHistoryPredictError.value = ''
  seismicHistoryPredictResult.value = null
  autoSeismicPredictKey = ''
  seismicLoading.value = true
  seismicError.value = ''
  seismicData.value = null
  seismicWave.value = null
  seismicWaveError.value = ''
  seismicChannel.value = 'Z'
  predictRequestId += 1
  seismicPredictLoading.value = false
  seismicPredictError.value = ''
  seismicPredictResult.value = null
  const token = ++seismicRequestId
  try {
    const data = await fetchMonitoringSeismic(requestedDeviceId || undefined)
    if (token !== seismicRequestId) return
    if (!data?.ok) throw new Error(data?.error || '地震动数据不可用')
    seismicData.value = data
    if (!seismicActiveDeviceId.value) {
      seismicActiveDeviceId.value = String(
        data?.device?.deviceId || data?.status?.primaryDeviceId || '5200369',
      )
    }
    await loadSeismicWave('Z')
  } catch (error) {
    if (token === seismicRequestId) seismicError.value = `读取地震动数据失败：${error?.message || error}`
  } finally {
    if (token === seismicRequestId) {
      seismicLoading.value = false
      await nextTick()
      setTimeout(renderSeismicChart, 60)
    }
  }
}

const predictSeismic = async () => {
  const file = getSeismicFile('Z')
  if (!file) {
    seismicPredictError.value = '未找到可用的 Z 通道波形文件'
    return
  }
  const fileRecord = getSeismicFileRecord('Z')
  if (isSyntheticSeismic.value && !fileRecord?.id) {
    seismicPredictError.value = '未找到可用的 Z 通道模拟波形记录'
    return
  }
  const token = ++predictRequestId
  seismicPredictLoading.value = true
  seismicPredictError.value = ''
  seismicPredictResult.value = null
  try {
    const options = isSyntheticSeismic.value
      ? { deviceId: String(seismicDeviceId.value), fileId: fileRecord?.id }
      : {}
    const data = await predictMonitoringSeismic(file, options)
    if (token !== predictRequestId) return
    if (!data?.ok) throw new Error(data?.error || data?.details || '深度学习识别失败')
    seismicPredictResult.value = data
  } catch (error) {
    if (token === predictRequestId) {
      const message =
        error?.response?.data?.error ||
        error?.response?.data?.details ||
        error?.message ||
        error
      seismicPredictError.value = `深度学习识别失败：${message}`
    }
  } finally {
    if (token === predictRequestId) seismicPredictLoading.value = false
  }
}

const maybeAutoPredictSeismic = async () => {
  if (!seismicVisible.value || seismicMode.value !== 'live' || !seismicData.value) return
  const file = getSeismicFile('Z')
  if (!file) return
  const record = getSeismicFileRecord('Z')
  const key = `${seismicDeviceId.value}|${file}|${record?.id || ''}`
  if (key === autoSeismicPredictKey) return
  autoSeismicPredictKey = key
  await predictSeismic()
}

const switchGnssStation = async sid => {
  if (!sid || gnssStationId.value === sid) return
  gnssStationId.value = sid
  await nextTick()
  if (gnssMode.value === 'history') {
    await loadGnssHistory()
  } else {
    renderGnssChart()
    startGnssRecognition()
  }
}

const openGnss = async payload => {
  gnssVisible.value = true
  gnssMode.value = 'live'
  stopGnssRecognition()
  gnssHistoryRequestId += 1
  gnssHistoryLoading.value = false
  gnssHistoryError.value = ''
  gnssHistoryRows.value = []
  gnssLoading.value = true
  gnssError.value = ''
  gnssData.value = null
  const token = ++gnssRequestId
  try {
    const data = await fetchMonitoringGnss()
    if (token !== gnssRequestId) return
    if (!data?.ok) throw new Error(data?.error || 'GNSS 数据不可用')
    gnssData.value = data
    const ids = Object.keys(data.stations || {}).filter(id => id !== 'ZMN00')
    const requested = payload?.stationId
    gnssStationId.value = requested && ids.includes(requested) ? requested : ids[0] || ''
    startGnssRecognition()
  } catch (error) {
    if (token === gnssRequestId) gnssError.value = `读取 GNSS 数据失败：${error?.message || error}`
  } finally {
    if (token === gnssRequestId) {
      gnssLoading.value = false
      await nextTick()
      setTimeout(renderGnssChart, 60)
    }
  }
}

const rangeWindow = range => {
  const now = new Date()
  const span =
    range === '7d'
      ? 7 * 24 * 3600 * 1000
      : range === '24h'
        ? 24 * 3600 * 1000
        : 3600 * 1000
  return {
    from: new Date(now.getTime() - span).toISOString(),
    to: now.toISOString(),
  }
}

const disposeWeatherCharts = () => {
  disposeWeatherChart()
  weatherHistoryChart = disposeChart(weatherHistoryChart)
}

const disposeSeismicCharts = () => {
  disposeSeismicChart()
  seismicHistoryChart = disposeChart(seismicHistoryChart)
}

const disposeGnssCharts = () => {
  disposeGnssChart()
  gnssHistoryChart = disposeChart(gnssHistoryChart)
}

const stopGnssRecognition = () => {
  gnssRecognitionToken += 1
  if (gnssRecognitionTimer) {
    clearTimeout(gnssRecognitionTimer)
    gnssRecognitionTimer = null
  }
  gnssRecognitionState.value = 'idle'
}

const startGnssRecognition = (duration = 2500) => {
  stopGnssRecognition()
  const token = gnssRecognitionToken
  gnssRecognitionState.value = 'running'
  gnssRecognitionTimer = setTimeout(() => {
    gnssRecognitionTimer = null
    if (token !== gnssRecognitionToken || !gnssVisible.value) return
    gnssRecognitionState.value = 'done'
  }, duration)
}

const renderWeatherHistoryChart = () => {
  const el = weatherHistoryChartRef.value
  const rows = weatherHistoryRows.value
  if (!el || !rows.length) {
    weatherHistoryChart?.clear?.()
    return
  }
  if (!weatherHistoryChart || weatherHistoryChart.getDom() !== el) {
    weatherHistoryChart = disposeChart(weatherHistoryChart)
    weatherHistoryChart = echarts.init(el)
  }
  const timeSpanMs = getChartTimeSpan(rows, item => item.time)
  weatherHistoryChart.setOption(
    {
      backgroundColor: 'transparent',
      animation: false,
      tooltip: { trigger: 'axis' },
      legend: { top: 4, textStyle: chartTextStyle },
      grid: { left: 58, right: 72, top: 46, bottom: 34 },
      xAxis: {
        type: 'time',
        name: '时间',
        nameTextStyle: chartTextStyle,
        axisLabel: {
          color: '#9fc7ea',
          hideOverlap: true,
          formatter: value => formatChartTime(value, timeSpanMs),
        },
        axisLine: chartAxisLine,
      },
      yAxis: [
        {
          type: 'value',
          name: '温度(℃)',
          nameTextStyle: chartTextStyle,
          axisLabel: { color: '#9fc7ea' },
          splitLine: chartSplitLine,
        },
        {
          type: 'value',
          name: '相对湿度(%)',
          nameTextStyle: chartTextStyle,
          axisLabel: { color: '#9fc7ea' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: '温度',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(rows, item => item.time, item => item.temperature_c),
          lineStyle: { width: 2, color: '#ffb703' },
          itemStyle: { color: '#ffb703' },
        },
        {
          name: '湿度',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(rows, item => item.time, item => item.humidity_pct),
          lineStyle: { width: 2, color: '#38e1ff' },
          itemStyle: { color: '#38e1ff' },
        },
      ],
    },
    true,
  )
  weatherHistoryChart.resize()
}

const renderSeismicHistoryChart = () => {
  const el = seismicHistoryChartRef.value
  const seriesList = seismicHistoryOverview.value?.series || []
  if (!el || !seriesList.length) {
    seismicHistoryChart?.clear?.()
    return
  }
  if (!seismicHistoryChart || seismicHistoryChart.getDom() !== el) {
    seismicHistoryChart = disposeChart(seismicHistoryChart)
    seismicHistoryChart = echarts.init(el)
  }
  const colors = { Z: '#38e1ff', X: '#ffb703', Y: '#7dff9b' }
  const series = seriesList
    .map(item => {
      const direction = String(item.direction || 'Z').toUpperCase()
      const color = colors[direction] || '#38e1ff'
      const data = []
      const length = Math.min(item.time?.length || 0, item.value?.length || 0)
      for (let index = 0; index < length; index += 1) {
        const time = Number(item.time[index])
        const value = Number(item.value[index])
        if (Number.isFinite(time) && Number.isFinite(value)) data.push([time, value])
      }
      return {
        name: `${direction} 通道`,
        type: 'line',
        showSymbol: false,
        sampling: 'lttb',
        data,
        lineStyle: { width: 1.2, color },
        itemStyle: { color },
      }
    })
    .filter(item => item.data.length)
  if (!series.length) {
    seismicHistoryChart?.clear?.()
    return
  }
  seismicHistoryChart.setOption(
    {
      backgroundColor: 'transparent',
      animation: false,
      tooltip: { trigger: 'axis' },
      legend: { top: 4, textStyle: chartTextStyle, show: series.length > 1 },
      grid: { left: 58, right: 24, top: 38, bottom: 62 },
      xAxis: {
        type: 'time',
        name: '时间',
        nameTextStyle: chartTextStyle,
        axisLabel: {
          color: '#9fc7ea',
          hideOverlap: true,
          formatter: value => {
            const date = new Date(Number(value))
            if (Number.isNaN(date.getTime())) return ''
            return date.toLocaleString('zh-CN', {
              timeZone: 'Asia/Shanghai',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })
          },
        },
        axisLine: chartAxisLine,
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        name: '电压(mV)',
        nameTextStyle: chartTextStyle,
        axisLabel: { color: '#9fc7ea' },
        splitLine: chartSplitLine,
      },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 10 }],
      series,
    },
    true,
  )
  seismicHistoryChart.resize()
}

const renderGnssHistoryChart = () => {
  const el = gnssHistoryChartRef.value
  const rows = gnssHistoryRows.value
  if (!el || !rows.length) {
    gnssHistoryChart?.clear?.()
    return
  }
  if (!gnssHistoryChart || gnssHistoryChart.getDom() !== el) {
    gnssHistoryChart = disposeChart(gnssHistoryChart)
    gnssHistoryChart = echarts.init(el)
  }
  const timeSpanMs = getChartTimeSpan(rows, item => item.time)
  gnssHistoryChart.setOption(
    {
      backgroundColor: 'transparent',
      animation: false,
      tooltip: { trigger: 'axis' },
      legend: { top: 4, textStyle: chartTextStyle },
      grid: { left: 58, right: 24, top: 46, bottom: 34 },
      xAxis: {
        type: 'time',
        name: '时间',
        nameTextStyle: chartTextStyle,
        axisLabel: {
          color: '#9fc7ea',
          hideOverlap: true,
          formatter: value => formatChartTime(value, timeSpanMs),
        },
        axisLine: chartAxisLine,
      },
      yAxis: {
        type: 'value',
        name: '位移(mm)',
        nameTextStyle: chartTextStyle,
        axisLabel: { color: '#9fc7ea' },
        splitLine: chartSplitLine,
      },
      series: [
        {
          name: 'DE',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(rows, item => item.time, item => item.de_mm),
          lineStyle: { width: 2, color: '#38e1ff' },
          itemStyle: { color: '#38e1ff' },
        },
        {
          name: 'DN',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(rows, item => item.time, item => item.dn_mm),
          lineStyle: { width: 2, color: '#ffb703' },
          itemStyle: { color: '#ffb703' },
        },
        {
          name: 'DU',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: buildChartTimeSeries(rows, item => item.time, item => item.du_mm),
          lineStyle: { width: 2, color: '#7dff9b' },
          itemStyle: { color: '#7dff9b' },
        },
      ],
    },
    true,
  )
  gnssHistoryChart.resize()
}

const loadWeatherHistory = async () => {
  const token = ++weatherHistoryRequestId
  weatherHistoryLoading.value = true
  weatherHistoryError.value = ''
  try {
    const stationId =
      weatherData.value?.station?.ID || weatherData.value?.latest?.deviceName || 'CHGS01'
    const { from, to } = rangeWindow(weatherHistoryRange.value)
    const interval = weatherHistoryRange.value === '7d' ? '1h' : 'raw'
    const data = await fetchMonitoringWeatherHistory({ stationId, from, to, interval })
    if (token !== weatherHistoryRequestId) return
    if (!data?.ok) throw new Error(data?.error || '历史气象数据不可用')
    weatherHistoryRows.value = Array.isArray(data.rows) ? data.rows : []
  } catch (error) {
    if (token === weatherHistoryRequestId) {
      weatherHistoryError.value = `读取历史气象数据失败：${error?.response?.data?.error || error?.message || error}`
    }
  } finally {
    if (token === weatherHistoryRequestId) {
      weatherHistoryLoading.value = false
      await nextTick()
      setTimeout(renderWeatherHistoryChart, 50)
    }
  }
}

const setWeatherHistoryRange = range => {
  if (weatherHistoryRange.value === range) return
  weatherHistoryRange.value = range
  loadWeatherHistory()
}

const switchWeatherMode = async mode => {
  if (weatherMode.value === mode) return
  weatherMode.value = mode
  if (mode === 'history') {
    await loadWeatherHistory()
  } else {
    await nextTick()
    setTimeout(renderWeatherChart, 50)
  }
}

const loadGnssHistory = async () => {
  if (!gnssStationId.value) {
    gnssHistoryError.value = '请先选择 GNSS 测站'
    return
  }
  const token = ++gnssHistoryRequestId
  gnssHistoryLoading.value = true
  gnssHistoryError.value = ''
  try {
    const { from, to } = rangeWindow(gnssHistoryRange.value)
    const interval =
      gnssHistoryRange.value === '1h'
        ? '1m'
        : gnssHistoryRange.value === '24h'
          ? '5m'
          : '1h'
    const data = await fetchMonitoringGnssHistory({
      stationId: gnssStationId.value,
      from,
      to,
      interval,
    })
    if (token !== gnssHistoryRequestId) return
    if (!data?.ok) throw new Error(data?.error || 'GNSS 历史数据不可用')
    gnssHistoryRows.value = Array.isArray(data.rows) ? data.rows : []
  } catch (error) {
    if (token === gnssHistoryRequestId) {
      gnssHistoryError.value = `读取 GNSS 历史数据失败：${error?.response?.data?.error || error?.message || error}`
    }
  } finally {
    if (token === gnssHistoryRequestId) {
      gnssHistoryLoading.value = false
      await nextTick()
      setTimeout(renderGnssHistoryChart, 50)
    }
  }
}

const setGnssHistoryRange = range => {
  if (gnssHistoryRange.value === range) return
  gnssHistoryRange.value = range
  loadGnssHistory()
}

const switchGnssMode = async mode => {
  if (gnssMode.value === mode) return
  gnssMode.value = mode
  if (mode === 'history') {
    stopGnssRecognition()
    await loadGnssHistory()
  } else {
    await nextTick()
    setTimeout(renderGnssChart, 50)
    if (gnssData.value) startGnssRecognition()
  }
}

const loadSeismicHistory = async () => {
  const token = ++seismicHistoryRequestId
  seismicHistoryLoading.value = true
  seismicHistoryError.value = ''
  try {
    const { from, to } = rangeWindow(seismicHistoryRange.value)
    const deviceId = String(seismicDeviceId.value || 5200369)
    const telemetryInterval = seismicHistoryRange.value === '7d' ? '1h' : '5m'
    const requestedDirection = String(seismicHistoryDirection.value || '').toUpperCase()
    const directions = ['Z', 'X', 'Y'].includes(requestedDirection)
      ? [requestedDirection]
      : ['Z', 'X', 'Y']
    const [overviewResults, telemetryData, latestZData] = await Promise.all([
      Promise.all(directions.map(direction => fetchMonitoringSeismicHistoryOverview({
        deviceId,
        direction,
        from,
        to,
        points: 3500,
      }))),
      fetchMonitoringSeismicTelemetryHistory({
        deviceId,
        from,
        to,
        interval: telemetryInterval,
      }).catch(() => ({ ok: false, rows: [] })),
      fetchMonitoringSeismicWaveformHistory({
        deviceId,
        direction: 'Z',
        from,
        to,
        limit: 1,
        offset: 0,
      }).catch(() => ({ ok: false, rows: [] })),
    ])
    if (token !== seismicHistoryRequestId) return
    if (!overviewResults.some(item => item?.ok)) {
      throw new Error(overviewResults.find(item => item?.error)?.error || '历史波形数据不可用')
    }
    const series = overviewResults
      .map((data, index) => {
        if (!data?.ok || !Array.isArray(data.time) || !Array.isArray(data.value)) return null
        return {
          direction: String(data.direction || directions[index] || 'Z').toUpperCase(),
          time: data.time,
          value: data.value,
          fileCount: Number(data.fileCount) || 0,
          totalPoints: Number(data.totalPoints) || 0,
          points: Number(data.points) || data.time.length,
        }
      })
      .filter(item => item && item.time.length && item.value.length)
    seismicHistoryOverview.value = {
      series,
      fileCount: series.reduce((sum, item) => sum + item.fileCount, 0),
      totalPoints: series.reduce((sum, item) => sum + item.totalPoints, 0),
      points: series.reduce((sum, item) => sum + item.points, 0),
    }
    seismicTelemetryHistory.value =
      telemetryData?.ok && Array.isArray(telemetryData.rows) ? telemetryData.rows : []
    // 历史识别区域保持原样；剔除文件列表后，后台自动绑定当前范围内最新的 Z 通道文件。
    seismicHistorySelected.value =
      latestZData?.ok && Array.isArray(latestZData.rows) ? latestZData.rows[0] || null : null
    seismicHistoryPredictError.value = ''
    seismicHistoryPredictResult.value = null
  } catch (error) {
    if (token === seismicHistoryRequestId) {
      seismicHistoryError.value = `读取地震动历史数据失败：${error?.response?.data?.error || error?.message || error}`
    }
  } finally {
    if (token === seismicHistoryRequestId) {
      seismicHistoryLoading.value = false
      await nextTick()
      setTimeout(renderSeismicHistoryChart, 50)
    }
  }
}

const setSeismicHistoryRange = range => {
  if (seismicHistoryRange.value === range) return
  seismicHistoryRange.value = range
  loadSeismicHistory()
}

const setSeismicHistoryDirection = direction => {
  if (seismicHistoryDirection.value === direction) return
  seismicHistoryDirection.value = direction
  loadSeismicHistory()
}

const predictSeismicHistory = async () => {
  const selected = seismicHistorySelected.value
  if (!selected || selected.direction !== 'Z') {
    seismicHistoryPredictError.value = '请选择一条 Z 方向历史波形'
    return
  }
  const token = ++seismicHistoryPredictRequestId
  seismicHistoryPredictLoading.value = true
  seismicHistoryPredictError.value = ''
  seismicHistoryPredictResult.value = null
  try {
    const options = isSyntheticSeismic.value
      ? { deviceId: String(seismicDeviceId.value), fileId: selected.id }
      : {}
    const data = await predictMonitoringSeismic(selected.file_name, options)
    if (token !== seismicHistoryPredictRequestId) return
    if (!data?.ok) throw new Error(data?.error || data?.details || '深度学习识别失败')
    seismicHistoryPredictResult.value = data
  } catch (error) {
    if (token === seismicHistoryPredictRequestId) {
      seismicHistoryPredictError.value = `深度学习识别失败：${error?.response?.data?.error || error?.response?.data?.details || error?.message || error}`
    }
  } finally {
    if (token === seismicHistoryPredictRequestId) seismicHistoryPredictLoading.value = false
  }
}

const switchSeismicMode = async mode => {
  if (seismicMode.value === mode) return
  seismicMode.value = mode
  if (mode === 'history') {
    await loadSeismicHistory()
  } else {
    await nextTick()
    setTimeout(renderSeismicChart, 50)
    setTimeout(() => { void maybeAutoPredictSeismic() }, 0)
  }
}

const closeWeather = () => {
  weatherHistoryRequestId += 1
  weatherMode.value = 'live'
  weatherVisible.value = false
  disposeWeatherCharts()
}

const closeSeismic = () => {
  predictRequestId += 1
  seismicHistoryRequestId += 1
  seismicHistoryPredictRequestId += 1
  seismicPredictLoading.value = false
  seismicHistoryLoading.value = false
  seismicHistoryPredictLoading.value = false
  seismicMode.value = 'live'
  seismicActiveDeviceId.value = ''
  seismicVisible.value = false
  autoSeismicPredictKey = ''
  disposeSeismicCharts()
}

const closeGnss = () => {
  gnssHistoryRequestId += 1
  stopGnssRecognition()
  gnssMode.value = 'live'
  gnssVisible.value = false
  disposeGnssCharts()
}

const closeAll = () => {
  closeWeather()
  closeSeismic()
  closeGnss()
}

const resizeCharts = () => {
  weatherChart?.resize()
  seismicChart?.resize()
  gnssChart?.resize()
  weatherHistoryChart?.resize()
  seismicHistoryChart?.resize()
  gnssHistoryChart?.resize()
}

onMounted(() => window.addEventListener('resize', resizeCharts))
onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeCharts)
  closeAll()
})

defineExpose({ openWeather, openSeismic, openGnss, closeWeather, closeSeismic, closeGnss, closeAll })
</script>

<style scoped>
.monitoring-feed-popup-host {
  position: absolute;
  width: 0;
  height: 0;
  overflow: visible;
}

.mf-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.mf-title {
  color: #e9f7ff;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.mf-subtitle {
  color: #9fc7ea;
  font-size: 12px;
  font-weight: 400;
}

.mf-body {
  color: #e6f1ff;
}

.mf-loading {
  padding: 56px 0;
  color: #b8daf7;
  text-align: center;
  font-size: 14px;
}

.mf-meta {
  margin-bottom: 12px;
  padding: 9px 12px;
  border: 1px solid rgba(56, 225, 255, 0.18);
  border-radius: 6px;
  background: rgba(8, 30, 55, 0.65);
  color: #a9d4f3;
  font-size: 12px;
  line-height: 1.5;
}

.mf-grid {
  display: grid;
  gap: 10px;
  margin-bottom: 14px;
}

.mf-grid-4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.mf-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 66px;
  padding: 10px 12px;
  border: 1px solid rgba(56, 225, 255, 0.22);
  border-radius: 6px;
  background: linear-gradient(180deg, rgba(13, 47, 82, 0.88), rgba(7, 27, 48, 0.88));
}

.mf-card-label {
  color: #8eb9dd;
  font-size: 12px;
}

.mf-card-value {
  color: #f1fbff;
  font-size: 17px;
  font-weight: 700;
  white-space: nowrap;
}

.mf-chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 4px;
}

.mf-chart-title {
  color: #cfe9ff;
  font-size: 14px;
  font-weight: 600;
}

.mf-channel-tabs,
.mf-station-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.mf-channel-btn {
  min-width: 72px;
  padding: 6px 12px;
  border: 1px solid rgba(56, 225, 255, 0.35);
  border-radius: 5px;
  background: rgba(9, 31, 57, 0.8);
  color: #a9d4f3;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.mf-channel-btn:hover,
.mf-channel-btn.active {
  border-color: #38e1ff;
  background: rgba(40, 155, 205, 0.35);
  color: #ffffff;
}

.mf-wave-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin: 8px 0 2px;
  color: #93bddc;
  font-size: 12px;
}

.mf-inline-error {
  color: #ff9b83;
}

.mf-predict-panel {
  margin-top: 14px;
  padding: 14px;
  border: 1px solid rgba(56, 225, 255, 0.22);
  border-radius: 8px;
  background: rgba(7, 27, 48, 0.55);
}

.mf-predict-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.mf-predict-hint {
  margin-top: 4px;
  color: #8eb9dd;
  font-size: 12px;
}

.mf-predict-empty {
  margin-top: 10px;
  color: #8eb9dd;
  font-size: 12px;
}

.mf-predict-result {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.mf-result-badge {
  width: fit-content;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
}

.mf-result-safe {
  border: 1px solid rgba(125, 255, 155, 0.55);
  background: rgba(49, 182, 107, 0.18);
  color: #8dffad;
}

.mf-result-danger {
  border: 1px solid rgba(255, 120, 120, 0.65);
  background: rgba(255, 86, 86, 0.16);
  color: #ff9b9b;
}

.mf-result-detail {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  color: #a9d4f3;
  font-size: 12px;
}

.mf-chart {
  width: 100%;
  height: 285px;
}

.mf-chart-tall {
  height: 330px;
}

@media (max-width: 900px) {
  .mf-grid-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

:global(.monitoring-feed-dialog) {
  background: linear-gradient(160deg, #071b32 0%, #0b2b4b 100%);
  border: 1px solid rgba(56, 225, 255, 0.36);
  border-radius: 10px;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.5);
}

:global(.monitoring-feed-dialog .el-dialog__header) {
  margin-right: 0;
  padding: 16px 22px 10px;
  border-bottom: 1px solid rgba(56, 225, 255, 0.18);
}

:global(.monitoring-feed-dialog .el-dialog__body) {
  padding: 14px 22px 20px;
}

:global(.monitoring-feed-dialog .el-dialog__headerbtn .el-dialog__close) {
  color: #dcefff;
}

.mf-mode-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(56, 225, 255, 0.16);
}

.mf-mode-btn {
  padding: 6px 14px;
  border: 1px solid rgba(56, 225, 255, 0.25);
  border-radius: 5px;
  background: rgba(7, 27, 48, 0.6);
  color: #9fc7ea;
  font-size: 13px;
  cursor: pointer;
}

.mf-mode-btn.active,
.mf-mode-btn:hover {
  border-color: #38e1ff;
  background: rgba(40, 155, 205, 0.35);
  color: #ffffff;
}
.mf-synthetic-alert {
  margin-bottom: 12px;
}


.mf-history-panel {
  min-height: 220px;
}

.mf-history-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.mf-history-toolbar .mf-channel-tabs,
.mf-history-toolbar .mf-station-tabs {
  margin-bottom: 0;
}

.mf-table-wrap {
  margin: 8px 0 12px;
}

.mf-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin: 8px 0 14px;
  color: #a9d4f3;
  font-size: 12px;
}</style>