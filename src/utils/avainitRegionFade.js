export const AVAINIT_REGION_FADE_MS = 3000
export const AVAINIT_REGION_FADE_START_ALPHA = 0.16
export const AVAINIT_REGION_FADE_MID_ALPHA = 0.3
export const AVAINIT_REGION_FADE_END_ALPHA = 0.42
export const AVAINIT_REGION_FADE_MID_PROGRESS = 0.45
export const AVAINIT_REGION_OUTLINE_START_ALPHA = 0.85
export const AVAINIT_REGION_OUTLINE_END_ALPHA = 1
export const AVAINIT_REGION_DYNAMICS_ALPHA = 0.08
export const AVAINIT_REGION_ORANGE_YELLOW_COLOR = '#ffb703'
export const AVAINIT_REGION_ORANGE_COLOR = '#ff7a18'
export const AVAINIT_REGION_RED_COLOR = '#e03131'

const clampUnit = value => {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return 0
  if (num >= 1) return 1
  return num
}

/** 3 秒橘黄→红动画的平滑进度（smoothstep）。 */
export function avainitRegionFadeProgress(
  elapsedMs,
  durationMs = AVAINIT_REGION_FADE_MS,
) {
  const duration = Math.max(1, Number(durationMs) || AVAINIT_REGION_FADE_MS)
  const elapsed = Number(elapsedMs)
  if (!Number.isFinite(elapsed) || elapsed <= 0) return 0
  if (elapsed >= duration) return 1
  const progress = elapsed / duration
  return progress * progress * (3 - 2 * progress)
}

/** 根据动画进度计算源区填充透明度：橘黄 0.16 → 橙 0.30 → 红 0.42。 */
export function avainitRegionFadeAlpha(progress) {
  const t = clampUnit(progress)
  if (t <= AVAINIT_REGION_FADE_MID_PROGRESS) {
    const segment = t / AVAINIT_REGION_FADE_MID_PROGRESS
    return (
      AVAINIT_REGION_FADE_START_ALPHA +
      (AVAINIT_REGION_FADE_MID_ALPHA - AVAINIT_REGION_FADE_START_ALPHA) * segment
    )
  }
  const segment =
    (t - AVAINIT_REGION_FADE_MID_PROGRESS) / (1 - AVAINIT_REGION_FADE_MID_PROGRESS)
  return (
    AVAINIT_REGION_FADE_MID_ALPHA +
    (AVAINIT_REGION_FADE_END_ALPHA - AVAINIT_REGION_FADE_MID_ALPHA) * segment
  )
}

/** 边框透明度：0.85 → 1.0。 */
export function avainitRegionFadeOutlineAlpha(progress) {
  const t = clampUnit(progress)
  return (
    AVAINIT_REGION_OUTLINE_START_ALPHA +
    (AVAINIT_REGION_OUTLINE_END_ALPHA - AVAINIT_REGION_OUTLINE_START_ALPHA) * t
  )
}