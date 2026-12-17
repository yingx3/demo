<template>
  <div
    v-if="visible"
    class="dynamics-playback-bar"
    @pointerdown.stop
    @mousedown.stop
    @wheel.stop
  >
    <button
      type="button"
      class="dynamics-playback-toggle"
      :disabled="frameCountSafe < 2"
      :title="playing ? '暂停播放' : '开始播放'"
      :aria-label="playing ? '暂停播放' : '开始播放'"
      @click="$emit('toggle')"
    >
      <span class="playback-icon" :class="playing ? 'pause-icon' : 'play-icon'"></span>
      <span>{{ playing ? '暂停' : '播放' }}</span>
    </button>

    <div class="dynamics-playback-main">
      <div class="dynamics-playback-meta">
        <span class="dynamics-playback-label" :title="label">{{ label }}</span>
        <span class="dynamics-playback-count">第 {{ displayIndex }} / {{ displayCount }} 帧</span>
      </div>
      <input
        class="dynamics-playback-slider"
        type="range"
        min="0"
        :max="sliderMax"
        step="1"
        :value="currentIndexSafe"
        :disabled="frameCountSafe < 2"
        :style="{ '--playback-progress': progressPercent + '%' }"
        aria-label="模拟帧进度"
        @input="handleInput"
        @pointerup="finishPointerScrub"
        @pointercancel="finishPointerScrub"
        @change="finishPointerScrub"
        @keydown.left.prevent="stepBy(-1)"
        @keydown.right.prevent="stepBy(1)"
        @keydown.home.prevent="seekBy(0)"
        @keydown.end.prevent="seekBy(sliderMax)"
        @keydown.space.prevent="$emit('toggle')"
      />
      <div class="dynamics-playback-ticks" aria-hidden="true">
        <span>第 1 帧</span>
        <span>第 {{ displayCount }} 帧</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  label: { type: String, default: '动力学模拟' },
  frameCount: { type: Number, default: 0 },
  currentIndex: { type: Number, default: 0 },
  playing: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle', 'scrub-start', 'seek', 'scrub-end'])

const frameCountSafe = computed(() => Math.max(0, Math.floor(Number(props.frameCount) || 0)))
const displayCount = computed(() => Math.max(1, frameCountSafe.value))
const sliderMax = computed(() => Math.max(0, frameCountSafe.value - 1))
const currentIndexSafe = computed(() =>
  Math.max(0, Math.min(sliderMax.value, Math.floor(Number(props.currentIndex) || 0))),
)
const displayIndex = computed(() => currentIndexSafe.value + 1)
const progressPercent = computed(() =>
  sliderMax.value > 0 ? (currentIndexSafe.value / sliderMax.value) * 100 : 100,
)

const seekBy = value => {
  if (frameCountSafe.value < 2) return
  const next = Math.max(0, Math.min(sliderMax.value, Math.floor(Number(value) || 0)))
  emit('scrub-start')
  emit('seek', next)
  emit('scrub-end')
}

const stepBy = delta => seekBy(currentIndexSafe.value + delta)

let pointerScrubbing = false

const finishPointerScrub = () => {
  if (!pointerScrubbing) return
  pointerScrubbing = false
  emit('scrub-end')
}

const handleInput = event => {
  if (!pointerScrubbing) {
    pointerScrubbing = true
    emit('scrub-start')
  }
  const next = Math.max(0, Math.min(sliderMax.value, Math.floor(Number(event.target.value) || 0)))
  emit('seek', next)
}
</script>

<style scoped>
.dynamics-playback-bar {
  position: absolute;
  left: 50%;
  bottom: 22px;
  z-index: 76;
  display: flex;
  align-items: center;
  gap: 12px;
  width: min(640px, 48vw);
  min-width: 390px;
  padding: 10px 14px;
  color: #e8f1fb;
  background: linear-gradient(180deg, rgba(7, 28, 56, 0.95), rgba(4, 16, 34, 0.97));
  border: 1px solid rgba(56, 225, 255, 0.55);
  border-radius: 10px;
  box-shadow: 0 8px 26px rgba(0, 0, 0, 0.42), 0 0 18px rgba(56, 225, 255, 0.14);
  backdrop-filter: blur(8px);
  transform: translateX(-50%);
  user-select: none;
}

.dynamics-playback-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 76px;
  height: 34px;
  padding: 0 12px;
  color: #06263f;
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  background: linear-gradient(180deg, #67ecff, #29c6e8);
  border: 0;
  border-radius: 7px;
  box-shadow: 0 0 12px rgba(56, 225, 255, 0.22);
}

.dynamics-playback-toggle:hover:not(:disabled) {
  filter: brightness(1.08);
}

.dynamics-playback-toggle:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.playback-icon {
  display: inline-block;
  flex: 0 0 auto;
}

.play-icon {
  width: 0;
  height: 0;
  border-top: 6px solid transparent;
  border-bottom: 6px solid transparent;
  border-left: 9px solid currentColor;
}

.pause-icon {
  width: 9px;
  height: 12px;
  border-right: 3px solid currentColor;
  border-left: 3px solid currentColor;
  box-sizing: border-box;
}

.dynamics-playback-main {
  flex: 1 1 auto;
  min-width: 0;
}

.dynamics-playback-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}

.dynamics-playback-label {
  overflow: hidden;
  color: #c7d9ea;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dynamics-playback-count {
  flex: 0 0 auto;
  color: #67ecff;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.dynamics-playback-slider {
  display: block;
  width: 100%;
  height: 18px;
  margin: 0;
  cursor: pointer;
  background: transparent;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
}

.dynamics-playback-slider:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.dynamics-playback-slider::-webkit-slider-runnable-track {
  height: 6px;
  background: linear-gradient(
    to right,
    #38e1ff 0%,
    #38e1ff var(--playback-progress),
    rgba(126, 172, 214, 0.32) var(--playback-progress),
    rgba(126, 172, 214, 0.32) 100%
  );
  border-radius: 999px;
}

.dynamics-playback-slider::-moz-range-track {
  height: 6px;
  background: rgba(126, 172, 214, 0.32);
  border-radius: 999px;
}

.dynamics-playback-slider::-moz-range-progress {
  height: 6px;
  background: #38e1ff;
  border-radius: 999px;
}

.dynamics-playback-slider::-webkit-slider-thumb {
  width: 16px;
  height: 16px;
  margin-top: -5px;
  cursor: pointer;
  background: #f4feff;
  border: 2px solid #38e1ff;
  border-radius: 50%;
  box-shadow: 0 0 8px rgba(56, 225, 255, 0.8);
  -webkit-appearance: none;
  appearance: none;
}

.dynamics-playback-slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  cursor: pointer;
  background: #f4feff;
  border: 2px solid #38e1ff;
  border-radius: 50%;
  box-shadow: 0 0 8px rgba(56, 225, 255, 0.8);
}

.dynamics-playback-ticks {
  display: flex;
  justify-content: space-between;
  margin-top: -1px;
  color: #88a8c6;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1500px) {
  .dynamics-playback-bar {
    width: min(560px, 46vw);
    min-width: 360px;
  }
}
</style>