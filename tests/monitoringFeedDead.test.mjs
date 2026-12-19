import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEAD_TABLES,
  DEFAULT_SOURCE_MODES,
  anchorRangeToMax,
  getDeadGnssTable,
} from '../src/node/monitoringFeedDead.js'

test('six monitoring devices have independent dead source defaults', () => {
  assert.equal(DEFAULT_SOURCE_MODES.weather.CHGS01, 'dead')
  assert.equal(DEFAULT_SOURCE_MODES.seismic['5200369'], 'dead')
  for (const stationId of ['ZMN01', 'ZMN03', 'ZMN31', 'ZMN32']) {
    assert.equal(DEFAULT_SOURCE_MODES.gnss[stationId], 'dead')
  }
})

test('dead GNSS stations map to independent tables', () => {
  const tables = ['ZMN01', 'ZMN03', 'ZMN31', 'ZMN32'].map(getDeadGnssTable)
  assert.equal(new Set(tables).size, 4)
  assert.equal(DEAD_TABLES.gnss.ZMN01, 'monitoring_feed_dead_gnss_zmn01')
  assert.equal(getDeadGnssTable('ZMN00'), '')
})

test('dead history range keeps duration and anchors to latest dead record', () => {
  const from = new Date('2026-12-19T00:00:00.000Z')
  const to = new Date('2026-12-19T01:00:00.000Z')
  const maxTime = new Date('2026-12-18T15:59:59.000Z')
  const range = anchorRangeToMax({ from, to }, maxTime)
  assert.equal(range.to.getTime(), maxTime.getTime())
  assert.equal(range.to.getTime() - range.from.getTime(), to.getTime() - from.getTime())
})