import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AVAINIT_REGION_DYNAMICS_ALPHA,
  AVAINIT_REGION_FADE_END_ALPHA,
  AVAINIT_REGION_FADE_MS,
  AVAINIT_REGION_FADE_START_ALPHA,
  avainitRegionFadeAlpha,
  avainitRegionFadeProgress,
} from './avainitRegionFade.js'

test('avainit region fade reaches final color state in three seconds', () => {
  assert.equal(AVAINIT_REGION_FADE_MS, 3000)
  assert.equal(avainitRegionFadeProgress(-100), 0)
  assert.equal(avainitRegionFadeProgress(0), 0)
  assert.equal(avainitRegionFadeProgress(1500), 0.5)
  assert.equal(avainitRegionFadeProgress(3000), 1)
  assert.equal(avainitRegionFadeProgress(4500), 1)
  assert.ok(Math.abs(avainitRegionFadeAlpha(0) - AVAINIT_REGION_FADE_START_ALPHA) < 1e-12)
  assert.ok(Math.abs(avainitRegionFadeAlpha(0.5) - 0.235) < 1e-12)
  assert.ok(Math.abs(avainitRegionFadeAlpha(1) - AVAINIT_REGION_FADE_END_ALPHA) < 1e-12)
  assert.ok(AVAINIT_REGION_DYNAMICS_ALPHA < AVAINIT_REGION_FADE_END_ALPHA)
})