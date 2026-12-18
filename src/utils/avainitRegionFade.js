export const AVAINIT_REGION_FADE_MS = 3000
export const AVAINIT_REGION_FADE_START_ALPHA = 0.05
export const AVAINIT_REGION_FADE_END_ALPHA = 0.42
export const AVAINIT_REGION_DYNAMICS_ALPHA = 0.08
export const AVAINIT_REGION_LIGHT_COLOR = '#ffb3b3'
export const AVAINIT_REGION_DEEP_COLOR = '#d00000'

const clampUnit = value => {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return 0
  if (num >= 1) return 1
  return num
}

/** 3 秒浅→深动画的平滑进度（smoothstep）。 */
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

/** 根据动画进度计算源区填充透明度。 */
export function avainitRegionFadeAlpha(progress) {
  const t = clampUnit(progress)
  return (
    AVAINIT_REGION_FADE_START_ALPHA +
    (AVAINIT_REGION_FADE_END_ALPHA - AVAINIT_REGION_FADE_START_ALPHA) * t
  )
}