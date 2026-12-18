import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
import readline from 'readline'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_PLATFORM_DIR = path.resolve(__dirname, '../..')
const DEFAULT_BACKEND_DIR = path.resolve(DEFAULT_PLATFORM_DIR, '..', 'backend', 'hd-mao_0322')

const isEnabledValue = value => {
  const text = String(value ?? '1').trim().toLowerCase()
  return !['0', 'false', 'off', 'no'].includes(text)
}

function positiveInteger(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback
}

export function resolveMonitoringFeedOptions(env = process.env) {
  const backendDir = path.resolve(env.MONITORING_FEED_BACKEND_DIR || DEFAULT_BACKEND_DIR)
  const platformDir = path.resolve(
    env.ZHLXT_PLATFORM_DIR || env.MONITORING_FEED_PLATFORM_DIR || DEFAULT_PLATFORM_DIR,
  )
  const outputDir = path.resolve(
    env.MONITORING_FEED_OUTPUT_DIR ||
      env.MONITORING_FEED_DIR ||
      env.MONITOR_OUTPUT_DIR ||
      path.join(backendDir, 'data', 'monitoring_feed'),
  )
  const pythonExe = path.resolve(
    env.MONITORING_FEED_PYTHON ||
      path.join(backendDir, 'scripts', 'python', 'python.exe'),
  )
  const daemonScript = path.resolve(
    env.MONITORING_FEED_DAEMON_SCRIPT ||
      path.join(backendDir, 'scripts', 'monitoring_feed', 'collect_daemon.py'),
  )
  const sourceDir = env.MONITOR_SOURCE_DIR ? path.resolve(env.MONITOR_SOURCE_DIR) : ''
  const restartDelayMs = positiveInteger(env.MONITORING_FEED_RESTART_MS, 5000)
  const maxRestartDelayMs = Math.max(
    restartDelayMs,
    positiveInteger(env.MONITORING_FEED_MAX_RESTART_MS, 60000),
  )
  const stopGraceMs = Math.max(
    1000,
    positiveInteger(env.MONITORING_FEED_STOP_GRACE_MS, 15000),
  )

  return {
    enabled: isEnabledValue(env.MONITORING_FEED_AUTOSTART),
    backendDir,
    platformDir,
    outputDir,
    pythonExe,
    daemonScript,
    sourceDir,
    restartDelayMs,
    maxRestartDelayMs,
    stopGraceMs,
    stopFile: path.join(outputDir, 'collect_daemon.stop'),
  }
}

function removeFileQuietly(filePath) {
  try {
    fs.unlinkSync(filePath)
  } catch (error) {}
}

function forceKillProcessTree(processHandle) {
  if (!processHandle?.pid) return
  if (process.platform === 'win32') {
    try {
      const killer = spawn('taskkill', ['/PID', String(processHandle.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      })
      killer.on('error', () => {
        try {
          processHandle.kill('SIGKILL')
        } catch (error) {}
      })
      return
    } catch (error) {}
  }
  try {
    processHandle.kill('SIGKILL')
  } catch (error) {}
}

function forwardLines(stream, logger, level) {
  if (!stream) return
  const reader = readline.createInterface({ input: stream, crlfDelay: Infinity })
  reader.on('line', line => {
    if (!String(line).trim()) return
    const text = `[monitoring-feed-supervisor] ${line}`
    if (level === 'error') logger.error(text)
    else logger.log(text)
  })
}

export function startMonitoringFeedSupervisor(options = {}) {
  const env = options.env || process.env
  const logger = options.logger || console
  const config = resolveMonitoringFeedOptions(env)
  let child = null
  let stopping = false
  let restartTimer = null
  let restartDelayMs = config.restartDelayMs
  let spawnedAt = 0

  const getStatus = () => ({
    enabled: config.enabled,
    running: !!child && child.exitCode === null,
    pid: child?.pid || null,
    daemonScript: config.daemonScript,
    outputDir: config.outputDir,
  })

  const stop = () => {
    stopping = true
    if (restartTimer) {
      clearTimeout(restartTimer)
      restartTimer = null
    }
    const processHandle = child
    if (!processHandle || processHandle.exitCode !== null) {
      removeFileQuietly(config.stopFile)
      return Promise.resolve()
    }

    try {
      fs.mkdirSync(config.outputDir, { recursive: true })
      fs.writeFileSync(config.stopFile, 'stop\n', 'utf8')
    } catch (error) {
      logger.error(`[monitoring-feed-supervisor] 写入停止请求失败: ${error.message || error}`)
    }

    return new Promise(resolve => {
      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        clearTimeout(forceTimer)
        clearTimeout(overallTimer)
        removeFileQuietly(config.stopFile)
        resolve()
      }
      if (child === processHandle) child = null
      processHandle.once('exit', finish)
      processHandle.once('close', finish)

      const forceTimer = setTimeout(() => {
        logger.error('[monitoring-feed-supervisor] 采集进程未在宽限期内退出，强制结束进程树')
        forceKillProcessTree(processHandle)
      }, config.stopGraceMs)
      forceTimer.unref?.()
      const overallTimer = setTimeout(() => {
        forceKillProcessTree(processHandle)
        finish()
      }, config.stopGraceMs + 3000)
      overallTimer.unref?.()

      if (processHandle.exitCode !== null) finish()
    })
  }

  if (!config.enabled) {
    logger.log('[monitoring-feed-supervisor] 自动启动已关闭 (MONITORING_FEED_AUTOSTART=0)')
    return { start: () => false, stop: () => Promise.resolve(), getStatus }
  }

  const scheduleRestart = reason => {
    if (stopping || restartTimer) return
    const delay = restartDelayMs
    restartDelayMs = Math.min(config.maxRestartDelayMs, restartDelayMs * 2)
    logger.error(
      `[monitoring-feed-supervisor] ${reason}，${Math.round(delay / 1000)} 秒后重启采集进程`,
    )
    restartTimer = setTimeout(() => {
      restartTimer = null
      startChild()
    }, delay)
    restartTimer.unref?.()
  }

  const startChild = () => {
    if (stopping || child) return false
    if (!fs.existsSync(config.pythonExe)) {
      logger.error(`[monitoring-feed-supervisor] 未找到 Python: ${config.pythonExe}`)
      return false
    }
    if (!fs.existsSync(config.daemonScript)) {
      logger.error(`[monitoring-feed-supervisor] 未找到采集脚本: ${config.daemonScript}`)
      return false
    }

    removeFileQuietly(config.stopFile)

    const args = [
      '-X',
      'utf8',
      config.daemonScript,
      '--output-dir',
      config.outputDir,
      '--platform-dir',
      config.platformDir,
    ]
    if (config.sourceDir) args.push('--source-dir', config.sourceDir)

    const childEnv = {
      ...process.env,
      ...env,
      PYTHONIOENCODING: 'utf-8',
      MONITOR_OUTPUT_DIR: config.outputDir,
      MONITORING_FEED_DIR: config.outputDir,
      ZHLXT_PLATFORM_DIR: config.platformDir,
    }
    if (config.sourceDir) childEnv.MONITOR_SOURCE_DIR = config.sourceDir

    let proc
    try {
      proc = spawn(config.pythonExe, args, {
        cwd: config.backendDir,
        env: childEnv,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })
    } catch (error) {
      logger.error(`[monitoring-feed-supervisor] 启动采集进程失败: ${error.message || error}`)
      scheduleRestart('采集进程启动失败')
      return false
    }

    child = proc
    spawnedAt = 0
    let finalized = false
    forwardLines(proc.stdout, logger, 'log')
    forwardLines(proc.stderr, logger, 'error')

    proc.once('spawn', () => {
      spawnedAt = Date.now()
      restartDelayMs = config.restartDelayMs
      logger.log(
        `[monitoring-feed-supervisor] 采集进程已启动 PID=${proc.pid}，输出目录=${config.outputDir}`,
      )
    })

    const handleFinished = (code, signal, spawnError = null) => {
      if (finalized) return
      finalized = true
      if (child === proc) child = null
      if (stopping) return
      if (spawnError) {
        logger.error(`[monitoring-feed-supervisor] 采集进程启动错误: ${spawnError.message || spawnError}`)
        scheduleRestart('采集进程启动错误')
        return
      }
      if (code === 0) {
        logger.log('[monitoring-feed-supervisor] 采集进程已正常退出，不自动重启')
        return
      }
      const ranMs = spawnedAt ? Date.now() - spawnedAt : 0
      if (ranMs >= 60000) restartDelayMs = config.restartDelayMs
      scheduleRestart(`采集进程退出 code=${code} signal=${signal || 'none'}`)
    }

    proc.once('error', error => {
      if (proc.pid == null) handleFinished(null, null, error)
      else logger.error(`[monitoring-feed-supervisor] 采集进程错误: ${error.message || error}`)
    })
    proc.once('exit', (code, signal) => handleFinished(code, signal))
    return true
  }

  startChild()

  return {
    start: startChild,
    stop,
    getStatus,
  }
}

export default startMonitoringFeedSupervisor