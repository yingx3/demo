<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    width="780px"
    top="10vh"
    append-to-body
    draggable
    :close-on-click-modal="true"
    class="monitoring-device-list-dialog"
    @update:model-value="handleVisibleChange"
  >
    <div class="mdl-toolbar">
      <span>{{ kind === 'gnss' ? 'GNSS 位移监测站列表' : '地震动监测设备列表' }}</span>
      <el-button size="small" :loading="loading" @click="loadDevices">刷新</el-button>
    </div>
    <el-alert
      v-if="error"
      :title="error"
      type="warning"
      :closable="false"
      show-icon
    />
    <el-table
      v-else
      v-loading="loading"
      :data="rows"
      size="small"
      max-height="420"
      empty-text="暂无对应监测设备"
      class="mdl-table"
      @row-click="selectDevice"
    >
      <el-table-column prop="id" :label="kind === 'gnss' ? '站号' : '设备编号'" width="135" />
      <el-table-column prop="name" label="设备名称" min-width="170" />
      <el-table-column label="经度" width="118">
        <template #default="{ row }">{{ formatCoordinate(row.longitude) }}</template>
      </el-table-column>
      <el-table-column label="纬度" width="118">
        <template #default="{ row }">{{ formatCoordinate(row.latitude) }}</template>
      </el-table-column>
      <el-table-column label="高程(m)" width="96">
        <template #default="{ row }">{{ formatHeight(row.height) }}</template>
      </el-table-column>
    </el-table>
    <div class="mdl-hint">
      点击设备行后，地图会自动定位到该设备点并打开对应的设备数据弹窗。
    </div>
  </el-dialog>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import {
  fetchMonitoringGnss,
  fetchMonitoringSeismic,
} from '../services/monitoringFeedService.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  kind: { type: String, default: 'gnss' },
  title: { type: String, default: '监测设备列表' },
})
const emit = defineEmits(['update:modelValue', 'select'])

const loading = ref(false)
const error = ref('')
const rows = ref([])
let requestId = 0

const SEISMIC_DEVICE_LABELS = {
  '5200369': '地震动5200369',
  '5200374': '地震动5200374',
  '5200375': '地震动5200375',
  '5200376': '地震动5200376',
}

const formatCoordinate = value => {
  const number = Number(value)
  return Number.isFinite(number) ? number.toFixed(6) : '--'
}

const formatHeight = value => {
  const number = Number(value)
  return Number.isFinite(number) ? number.toFixed(1) : '--'
}

const loadGnss = async () => {
  const data = await fetchMonitoringGnss()
  if (!data?.ok) throw new Error(data?.error || 'GNSS 数据不可用')
  const stations = data.stations || {}
  const latest = data.latest || {}
  return Object.entries(stations)
    .filter(([id]) => id !== 'ZMN00')
    .map(([id, meta]) => ({
      id,
      name: meta?.name || id,
      longitude: meta?.lng ?? latest[id]?.lon,
      latitude: meta?.lat ?? latest[id]?.lat,
      height: meta?.height ?? latest[id]?.height,
    }))
    .sort((a, b) => String(a.id).localeCompare(String(b.id), 'zh-CN', { numeric: true }))
}

const loadSeismic = async () => {
  const data = await fetchMonitoringSeismic()
  if (!data?.ok) throw new Error(data?.error || '地震动数据不可用')
  const devices = Array.isArray(data.devices) && data.devices.length
    ? data.devices
    : data.device
      ? [data.device]
      : []
  const telemetryMap = data.status?.telemetry || {}
  return devices
    .map(device => {
      const id = String(device?.deviceId || '').trim()
      if (!id) return null
      const telemetry = telemetryMap[id] || {}
      const longitude = Number(device?.lng ?? device?.longitude ?? telemetry.longitude)
      const latitude = Number(device?.lat ?? device?.latitude ?? telemetry.latitude)
      if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null
      return {
        id,
        name: SEISMIC_DEVICE_LABELS[id] || device?.displayName || device?.name || `地震动${id}`,
        longitude,
        latitude,
        height: device?.height ?? device?.height_m ?? telemetry.height ?? 0,
      }
    })
    .filter(Boolean)
    .sort((a, b) => String(a.id).localeCompare(String(b.id), 'zh-CN', { numeric: true }))
}

const loadDevices = async () => {
  const token = ++requestId
  loading.value = true
  error.value = ''
  try {
    const result = props.kind === 'seismic' ? await loadSeismic() : await loadGnss()
    if (token !== requestId) return
    rows.value = result
  } catch (err) {
    if (token !== requestId) return
    rows.value = []
    error.value = `读取设备列表失败：${err?.response?.data?.error || err?.message || err}`
  } finally {
    if (token === requestId) loading.value = false
  }
}

const handleVisibleChange = visible => {
  if (!visible) requestId += 1
  emit('update:modelValue', visible)
}

const selectDevice = row => {
  if (!row?.id) return
  emit('select', { kind: props.kind === 'seismic' ? 'seismic' : 'gnss', id: String(row.id) })
  emit('update:modelValue', false)
}

watch(
  () => [props.modelValue, props.kind],
  ([visible]) => {
    if (visible) loadDevices()
  },
)

onBeforeUnmount(() => {
  requestId += 1
})
</script>

<style scoped>
.mdl-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  color: #cfe9ff;
  font-size: 13px;
}

.mdl-hint {
  margin-top: 10px;
  color: #8fb6d7;
  font-size: 12px;
  line-height: 18px;
}

:global(.monitoring-device-list-dialog) {
  --el-dialog-bg-color: transparent;
  background: linear-gradient(180deg, rgba(7, 28, 56, 0.98), rgba(4, 16, 34, 0.98));
  border: 1px solid rgba(56, 225, 255, 0.5);
  border-radius: 8px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
}

:global(.monitoring-device-list-dialog .el-dialog__header) {
  border-bottom: 1px solid rgba(103, 177, 225, 0.22);
  margin-right: 0;
  padding-bottom: 14px;
}

:global(.monitoring-device-list-dialog .el-dialog__title) {
  color: #7fe7ff;
  font-size: 17px;
  font-weight: 700;
}

:global(.monitoring-device-list-dialog .el-dialog__body) {
  color: #dceefc;
  padding-top: 14px;
}

:global(.monitoring-device-list-dialog .el-table) {
  --el-table-bg-color: transparent;
  --el-table-tr-bg-color: transparent;
  --el-table-header-bg-color: rgba(10, 45, 78, 0.72);
  --el-table-row-hover-bg-color: rgba(56, 225, 255, 0.14);
  --el-table-border-color: rgba(103, 177, 225, 0.18);
  --el-table-text-color: #dceefc;
  --el-table-header-text-color: #9fd4f4;
  background: transparent;
}

:global(.monitoring-device-list-dialog .el-table__body tr td.el-table__cell) {
  background: rgba(7, 31, 56, 0.72) !important;
  color: #dceefc !important;
}

:global(.monitoring-device-list-dialog .el-table__body tr:hover td.el-table__cell) {
  background: rgba(30, 77, 112, 0.88) !important;
}

:global(.monitoring-device-list-dialog .el-table__row) {
  cursor: pointer;
}

:global(.monitoring-device-list-dialog .el-table__empty-text) {
  color: #8fb6d7;
}
</style>
