<script setup>
import { computed } from 'vue'
import { clamp } from '@/utils/random'

/**
 * 训练页顶栏：返回 + 能力标签 + 标题 + 进度 / 时间条 / 剩余时间。
 * 每一款训练都用同一个 HUD，训练组件通过 emit('hud', …) 往里喂数据。
 */
const props = defineProps({
  title: { type: String, required: true },
  tag: { type: String, default: '' },
  round: { type: String, default: '—' },
  time: { type: String, default: '—' },
  /** 0~1；null 表示这款训练不显示时间条 */
  ratio: { type: Number, default: null },
  backLabel: { type: String, default: '← 训练清单' }
})

defineEmits(['back'])

const fillWidth = computed(() => `${clamp(props.ratio ?? 0) * 100}%`)
</script>

<template>
  <div class="game-top">
    <button type="button" class="text-btn" @click="$emit('back')">{{ backLabel }}</button>

    <div class="game-heading">
      <span v-if="tag" class="ability-tag">{{ tag }}</span>
      <h2>{{ title }}</h2>
    </div>

    <div class="hud">
      <div class="hud-pill">{{ round }}</div>
      <div v-if="ratio !== null" class="timer-track" aria-hidden="true">
        <div class="timer-fill" :style="{ width: fillWidth }"></div>
      </div>
      <div class="hud-pill mono">{{ time }}</div>
    </div>
  </div>
</template>
