import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

// 加载环境变量
dotenv.config()

// 创建Express应用
const app = express()

// 中间件配置
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// 导入路由
import displacementRouter from './routes/displacement.js'
import spatialRouter from './routes/spatial.js'
import uploadRouter from './routes/upload.js'
import crackRouter from './routes/crack.js'
import weatherRouter, { startWeatherScheduler, stopWeatherScheduler } from './routes/weather.js'
// 地震动波形路由（新增；数据源为 TCPClient.java 输出的 wave_*.csv）
import dzdRouter from './routes/dzd.js'
// 地震动设备数据路由（迁移自 E:\Project_GS\解析\api.js；数据源为 PGSQL 表 dzd_device_data）
import deviceRouter from './routes/device.js'
// 新增监测设备只读路由（读取 data/monitoring_feed 与模拟地震独立历史表）
import monitoringFeedRouter from './routes/monitoringFeed.js'
// 新增监测设备历史查询只读路由（从 monitoring_feed_* 表查询 7 天历史）
import monitoringFeedHistoryRouter from './routes/monitoringFeedHistory.js'
import { startMonitoringFeedSupervisor } from './monitoringFeedSupervisor.js'

// 使用路由
app.use('/', displacementRouter)
app.use('/', spatialRouter)
app.use('/', uploadRouter)
app.use('/', crackRouter)
// 气象数据采集与实时查询路由（新增；旧 /weatherstation 直读链路保持不变）
app.use('/', weatherRouter)
// 地震动波形路由（新增；与 TCPClient.java 的 CSV 输出保持一致）
app.use('/', dzdRouter)
// 地震动设备数据路由（PGSQL dzd_device_data；替代原 3001 独立服务）
app.use('/', deviceRouter)
// 新增监测设备图层只读路由（气象 CHGS01 / 地震 5200369 / GNSS 四站）
app.use('/', monitoringFeedRouter)
// 新增监测设备历史查询路由（只读）
app.use('/', monitoringFeedHistoryRouter)

// 启动服务器
const PORT = process.env.PORT || 3000
const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})

// 启动气象数据采集调度器（原 open-meteo 天气站链路；默认开启，设 WEATHER_COLLECT_ENABLED=0 可关闭）
startWeatherScheduler()

// 随平台服务自动启动 CHGS01 / 地震动 5200369 / GNSS 四站常驻采集进程。
// 默认开启；如需手工管理采集进程，可设置 MONITORING_FEED_AUTOSTART=0。
const monitoringFeedSupervisor = startMonitoringFeedSupervisor()

let shuttingDown = false
async function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log(`[server] 收到 ${signal}，正在停止采集服务和 HTTP 服务 ...`)
  const feedStopGraceMs = Math.max(1000, Number(process.env.MONITORING_FEED_STOP_GRACE_MS) || 15000)
  const forceExitTimer = setTimeout(() => process.exit(0), feedStopGraceMs + 7000)
  forceExitTimer.unref?.()
  stopWeatherScheduler()
  await monitoringFeedSupervisor.stop(signal)
  server.close(() => process.exit(0))
}

process.once('SIGINT', () => {
  shutdown('SIGINT').catch(error => {
    console.error('[server] 退出失败:', error.message || error)
    process.exit(1)
  })
})
process.once('SIGTERM', () => {
  shutdown('SIGTERM').catch(error => {
    console.error('[server] 退出失败:', error.message || error)
    process.exit(1)
  })
})
