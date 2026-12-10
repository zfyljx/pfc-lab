<script setup>
import { computed } from 'vue'
import PetSvg from './PetSvg.vue'

/**
 * 一只站在垫子上的角色：垫子 + 影子 + 会跳的角色。
 * 首页预览、训练卡片插画、「谁没跳起来」方格都用它，只是外层标签和是否可点不同。
 *
 * 动画节奏通过 CSS 变量传入：--delay 起跳延迟、--period 跳跃周期、--blink 眨眼相位、--blink-period 眨眼周期。
 * odd = “没跳起来”的那只（身体使劲但脚不离地）；found = 已经被找出来；
 * wrong = 点错了的反馈。
 */
const props = defineProps({
  kind: { type: String, required: true },
  tone: { type: Number, default: 0 },
  delay: { type: Number, default: 0 },
  period: { type: Number, default: 1.5 },
  blink: { type: Number, default: 0 },
  blinkPeriod: { type: Number, default: 3.2 },
  odd: { type: Boolean, default: false },
  found: { type: Boolean, default: false },
  wrong: { type: Boolean, default: false },
  /** 外层标签：方格里是 button，插画里是 div */
  tag: { type: String, default: 'div' }
})

defineEmits(['pick'])

const cellStyle = computed(() => ({
  '--delay': `${props.delay.toFixed(2)}s`,
  '--period': `${props.period.toFixed(2)}s`,
  '--blink': `${props.blink.toFixed(2)}s`,
  '--blink-period': `${props.blinkPeriod.toFixed(2)}s`
}))
</script>

<template>
  <component
    :is="tag"
    :type="tag === 'button' ? 'button' : undefined"
    class="pet-cell"
    :class="{ odd, found, wrong }"
    :style="cellStyle"
    @click="$emit('pick', $event)"
  >
    <span class="plate"></span>
    <span class="shadow"></span>
    <span class="pet-wrap">
      <PetSvg :kind="kind" :tone="tone" />
    </span>
  </component>
</template>
