import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AVAINIT_REGION_DYNAMICS_ALPHA,
  AVAINIT_REGION_FADE_END_ALPHA,
  AVAINIT_REGION_FADE_MID_ALPHA,
  AVAINIT_REGION_FADE_MID_PROGRESS,
  AVAINIT_REGION_FADE_MS,
  AVAINIT_REGION_FADE_START_ALPHA,
  AVAINIT_REGION_ORANGE_COLOR,
  AVAINIT_REGION_ORANGE_YELLOW_COLOR,
  AVAINIT_REGION_OUTLINE_END_ALPHA,
  AVAINIT_REGION_OUTLINE_START_ALPHA,
  AVAINIT_REGION_RED_COLOR,
  avainitRegionFadeAlpha,
  avainitRegionFadeOutlineAlpha,
  avainitRegionFadeProgress,
} from './avainitRegionFade.js'

test('avainit region fade moves from orange-yellow to red in three seconds', () => {
  assert.equal(AVAINIT_REGION_FADE_MS, 3000)
  assert.equal(AVAINIT_REGION_ORANGE_YELLOW_COLOR, '#ffb703')
  assert.equal(AVAINIT_REGION_ORANGE_COLOR, '#ff7a18')
  assert.equal(AVAINIT_REGION_RED_COLOR, '#e03131')
  assert.equal(avainitRegionFadeProgress(-100), 0)
  assert.equal(avainitRegionFadeProgress(0), 0)
  assert.equal(avainitRegionFadeProgress(1500), 0.5)
  assert.equal(avainitRegionFadeProgress(3000), 1)
  assert.equal(avainitRegionFadeProgress(4500), 1)
  assert.ok(Math.abs(avainitRegionFadeAlpha(0) - AVAINIT_REGION_FADE_START_ALPHA) < 1e-12)
  assert.ok(
    Math.abs(avainitRegionFadeAlpha(AVAINIT_REGION_FADE_MID_PROGRESS) - AVAINIT_REGION_FADE_MID_ALPHA) <
      1e-12,
  )
  assert.ok(Math.abs(avainitRegionFadeAlpha(1) - AVAINIT_REGION_FADE_END_ALPHA) < 1e-12)
  assert.ok(Math.abs(avainitRegionFadeOutlineAlpha(0) - AVAINIT_REGION_OUTLINE_START_ALPHA) < 1e-12)
  assert.ok(Math.abs(avainitRegionFadeOutlineAlpha(1) - AVAINIT_REGION_OUTLINE_END_ALPHA) < 1e-12)
  assert.ok(AVAINIT_REGION_DYNAMICS_ALPHA < AVAINIT_REGION_FADE_END_ALPHA)
})