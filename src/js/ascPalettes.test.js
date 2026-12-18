import assert from 'node:assert/strict'

import {
  DEBRIS_PALETTE,
  FLOOD_PALETTE,
  LAKE_PALETTE,
  interpolatePalette,
  interpolatePaletteInfo,
  kuijueNotchedPaletteForTime,
  kuijuePaletteForScenario,
  kuijuePaletteForTime,
  normalizePaletteInfo,
  normalizePalette,
  resolveFrameTime,
} from './ascPalettes.js'

assert.equal(DEBRIS_PALETTE.length, 5)
assert.equal(LAKE_PALETTE.length, 5)
assert.equal(FLOOD_PALETTE.length, 5)

assert.deepEqual(normalizePalette(['#000000', '#ffffff']), [
  [0, 0, 0],
  [1, 1, 1],
])

assert.deepEqual(interpolatePalette(
  [[0, 0, 0], [1, 0, 0]],
  [[1, 1, 1], [1, 1, 0]],
  0.5,
), [
  [0.5, 0.5, 0.5],
  [1, 0.5, 0],
])

const blackWhite = normalizePaletteInfo({ title: 'test', colors: ['#000000', '#ffffff'] }, 7)
assert.equal(blackWhite.frameTime, 7)
assert.deepEqual(blackWhite.rgb, [[0, 0, 0], [1, 1, 1]])
const paletteMidpoint = interpolatePaletteInfo(blackWhite, normalizePaletteInfo(['#ffffff', '#000000'], 9), 0.5)
assert.deepEqual(paletteMidpoint.rgb, [[0.5, 0.5, 0.5], [0.5, 0.5, 0.5]])
assert.deepEqual(paletteMidpoint.colors, ['#808080', '#808080'])
assert.equal(paletteMidpoint.frameTime, 8)

assert.equal(kuijuePaletteForTime(1).phase, 'debris')
assert.equal(kuijuePaletteForTime(10).phase, 'debris')
assert.equal(kuijuePaletteForTime(17).phase, 'transition')
assert.equal(kuijuePaletteForTime(25).phase, 'lake')
assert.equal(kuijuePaletteForTime(255).phase, 'lake')
assert.equal(kuijuePaletteForTime(256).phase, 'transition-flood')
assert.equal(kuijuePaletteForTime(260).phase, 'transition-flood')
assert.equal(kuijuePaletteForTime(266).phase, 'flood')
assert.equal(kuijuePaletteForTime(290).phase, 'flood')
assert.deepEqual(kuijuePaletteForTime(17).colors.length, 5)
assert.equal(kuijuePaletteForTime(17).title, '泥石流—堰塞湖过渡水深')
assert.deepEqual(kuijuePaletteForTime(25).colors, ['#5B9C84', '#41836B', '#286249', '#1C4B3A', '#10352A'])
assert.deepEqual(kuijuePaletteForTime(290).colors, ['#4F9A82', '#347D66', '#24624C', '#174A38', '#0D3126'])
assert.equal(kuijueNotchedPaletteForTime(1).phase, 'debris')
assert.equal(kuijueNotchedPaletteForTime(17).phase, 'transition')
assert.equal(kuijueNotchedPaletteForTime(25).phase, 'lake')
assert.equal(kuijueNotchedPaletteForTime(100).phase, 'lake')
assert.equal(kuijueNotchedPaletteForTime(100).title, '堰塞湖水深')
assert.deepEqual(kuijueNotchedPaletteForTime(90).colors, kuijuePaletteForTime(90).colors)
assert.equal(kuijueNotchedPaletteForTime(110).phase, 'notch-transition')
assert.equal(kuijueNotchedPaletteForTime(110).title, '开槽泄流过渡水深')
assert.equal(kuijueNotchedPaletteForTime(120).phase, 'notch-transition')
assert.equal(kuijueNotchedPaletteForTime(130).phase, 'channel')
assert.equal(kuijueNotchedPaletteForTime(130).title, '沿河道下泄水深')
assert.equal(kuijueNotchedPaletteForTime(260).phase, 'downstream')
assert.equal(kuijuePaletteForScenario('notched_open_channel', 100).phase, 'lake')
assert.equal(kuijuePaletteForScenario('notched_open_channel', 110).phase, 'notch-transition')
assert.equal(kuijuePaletteForScenario('kuijue_static', 90).phase, 'lake')
assert.equal(resolveFrameTime([1, 3, 10, 25], 2, 'ignored.asc'), 10)
assert.equal(resolveFrameTime([], 0, 'Depth12.txt'), 12)

console.log('PASS: ASC phase palettes preserve legacy colors and interpolate safely')
