import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  resolveMonitoringFeedOptions,
  startMonitoringFeedSupervisor,
} from './monitoringFeedSupervisor.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const demoRoot = path.resolve(__dirname, '../..')

const defaults = resolveMonitoringFeedOptions({})
assert.equal(defaults.enabled, true)
assert.equal(defaults.platformDir, demoRoot)
assert.ok(defaults.pythonExe.endsWith(path.join('scripts', 'python', 'python.exe')))
assert.ok(defaults.daemonScript.endsWith(path.join('scripts', 'monitoring_feed', 'collect_daemon.py')))
assert.ok(defaults.outputDir.endsWith(path.join('data', 'monitoring_feed')))
assert.ok(defaults.stopFile.endsWith(path.join('data', 'monitoring_feed', 'collect_daemon.stop')))

const disabled = resolveMonitoringFeedOptions({ MONITORING_FEED_AUTOSTART: '0' })
assert.equal(disabled.enabled, false)

const messages = []
const logger = { log: message => messages.push(message), error: message => messages.push(message) }
const supervisor = startMonitoringFeedSupervisor({
  env: { MONITORING_FEED_AUTOSTART: '0' },
  logger,
})
assert.equal(supervisor.getStatus().enabled, false)
assert.equal(supervisor.getStatus().running, false)
assert.equal(messages.length, 1)

console.log('PASS: monitoring feed supervisor resolves paths and respects autostart switch')